import { createSerwistRoute } from "@serwist/turbopack";
import { spawnSync } from "node:child_process";

const revision =
  spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" }).stdout.trim() || crypto.randomUUID();

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  // The app's pages are static, empty shells (all data loads client-side), so they're precached with
  // the build's JS. Opening the app then never waits on the network, and the HTML always matches the
  // chunks it references.
  additionalPrecacheEntries: ["/", "/transactions", "/review", "/net-worth", "/goals", "/investments", "/~offline"].map(
    (url) => ({ url, revision })
  ),
  swSrc: "src/app/sw.ts",
  useNativeEsbuild: true,
});
