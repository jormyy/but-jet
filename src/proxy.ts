import { NextResponse, type NextRequest } from 'next/server'

// The Supabase session cookie (sb-<project>-auth-token, split into .0, .1, ... when large)
const SESSION_COOKIE = /^sb-.+-auth-token(\.\d+)?$/

// Sends signed-in visitors from /login to the app. The app's pages aren't gated here: they're empty
// shells precached by the service worker (so opening the app never waits on the network or on this
// running), every data request is checked by Supabase (RLS) or the API routes, and the app sends you
// to /login itself when there's no session (see (app)/layout.tsx).
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.getAll().some(c => SESSION_COOKIE.test(c.name))
  if (!hasSession) return NextResponse.next()

  const url = request.nextUrl.clone()
  url.pathname = '/'
  return NextResponse.redirect(url)
}

export const config = {
  matcher: '/login',
}
