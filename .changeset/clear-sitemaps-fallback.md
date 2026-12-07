---
"@onderwijsin/nuxt-markdown-documents": patch
---

Keep pages covered by AI Ready's named sitemap sections out of the `llms.txt` fallback when `dedupeAiReadyLlmsSitemapEntries` is enabled. The fallback still lists sitemap pages without a named section or curated document entry, including pages that share a route prefix with a named section.

Existing configuration works as-is. After upgrading, check `/llms.txt` and the linked section files for duplicate pages.
