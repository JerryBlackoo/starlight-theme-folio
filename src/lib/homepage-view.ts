/** Server/build-only current archive observation for the learning homepage. */
import { readCurrentHomepageData } from "./learning-home-data.ts";

export async function loadHomepageView(
  environment: Readonly<Record<string, string | undefined>> = process.env
) {
  const directory = environment.FOLIO_HOME_STORE_DIRECTORY;
  if (directory === undefined) {
    return Object.freeze({ status: "not-configured" as const });
  }
  // A configured but invalid store must fail the build. It is not an empty
  // library, and a failed read must never publish fabricated zero totals.
  return readCurrentHomepageData({ storeDirectory: directory });
}

export type HomepageView = Awaited<ReturnType<typeof loadHomepageView>>;
