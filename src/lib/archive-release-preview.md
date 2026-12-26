# Offline archive release preview

The read-only release preview uses the existing public-package importer. It
observes two strictly revalidated exact stores (current and target); the
operator supplies the independently expected manifest SHA-256 and dataset
version for each. It reports exact pins, added/removed/changed document-sidecar
and associated rights rows, previous body/index availability losses, and
target availability counts. It never emits source text, source URLs or
credentials, never switches a pointer and never deploys.

~~~sh
node --experimental-strip-types scripts/preview-archive-release.mjs \
  --active-store /absolute/current-store \
  --active-manifest CURRENT_MANIFEST_SHA256 \
  --active-version CURRENT_VERSION \
  --target-store /absolute/reviewed-target-store \
  --target-manifest TARGET_MANIFEST_SHA256 \
  --target-version TARGET_VERSION
~~~

The preview only describes the exact observed stores, not a durable
authority or current grant after a future change. Rebuild from the validated
target if its pin differs. A rejected pre-commit target leaves the validated
current pointer intact. After a successful forward update, keep the former
immutable version for review rather than automatically reactivating potentially
withdrawn content. Historical activation remains explicitly refused by the
existing importer until fresh rights review/authorization; this preview is
not that authorization, an automatic historical rollback, or production
deployment. If commit outcome is unknown, retain the existing importer's
recovery/write barrier instead of guessing a rollback.

The focused original-fixture test uses actual temporary private Linux stores:
A and a separately staged B, an explicit withdrawal/removal/new original, a
bad expected pin and failed activation retaining A, a successful B forward
activation, idempotent repeated B and a refused historical A activation.
Both versions remain retained, and the preview writes neither pointer. The
self-authored fixture then supplies a distinct freshly authorized C manifest
with new original-content evidence, restoring the earlier authored A body
bytes through normal forward staging/activation and retaining A, B and C.
That is an actual safe synthetic restoration path, not permission to restore
any real withdrawn historical content. Only a separate reviewed current
original package can serve as such a target.

~~~sh
bun install --frozen-lockfile
node --experimental-strip-types --test tests/archive-release-preview.test.mjs
~~~

No private archive, external source request or user deployment was used.
