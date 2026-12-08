import { NextRequest, NextResponse } from 'next/server'
import { CountryCode, Products } from 'plaid'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { plaid, plaidErrorMessage } from '@/lib/plaid'

export async function POST(req: NextRequest) {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { kind, itemId } = await req.json().catch(() => ({}))

  // Reconnecting an existing connection (Plaid's update mode): the user logs in again and the same
  // item, accounts, and holdings keep syncing, instead of unlinking and starting over
  let accessToken: string | undefined
  if (typeof itemId === 'string') {
    const { data: item } = await createAdminClient()
      .from('plaid_items')
      .select('access_token')
      .eq('id', itemId)
      .eq('user_id', user.id)
      .maybeSingle()
    if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    accessToken = item.access_token
  }

  // Plaid can only deliver webhooks to a public https URL, so local dev relies on manual/cron syncs
  const webhook = new URL('/api/plaid/webhook', req.url)

  try {
    const { data } = await plaid.linkTokenCreate({
      user: { client_user_id: user.id },
      client_name: 'but-jet',
      ...(accessToken
        ? { access_token: accessToken }
        : { products: [kind === 'investments' ? Products.Investments : Products.Transactions] }),
      country_codes: [CountryCode.Us],
      language: 'en',
      ...(webhook.protocol === 'https:' && { webhook: webhook.toString() }),
    })
    return NextResponse.json({ link_token: data.link_token })
  } catch (e) {
    return NextResponse.json({ error: plaidErrorMessage(e) }, { status: 500 })
  }
}
