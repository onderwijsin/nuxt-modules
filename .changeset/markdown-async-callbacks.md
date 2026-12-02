---
"@onderwijsin/nuxt-markdown-renderer": minor
---

Reference and related-item link resolvers and related-item mappers can now return promises. Use
an async mapper to resolve gallery junction IDs to file UUIDs before building thumbnail URLs.
Existing callback paths and synchronous callbacks require no migration.

SSR and Markdown server islands wait for the lookups. Client previews show source labels or text
while lookups are pending. Rejected mappers keep the source label, and rejected link lookups leave
the content unlinked. Typecheck and build your application, then verify the affected Markdown in
server rendering and the client preview.
