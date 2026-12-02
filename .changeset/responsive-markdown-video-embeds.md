---
"@onderwijsin/nuxt-markdown-renderer": patch
---

YouTube and Vimeo player iframes in Markdown now fill the content width at 16:9 and use the
Nuxt UI theme radius. This includes YouTube's privacy-enhanced player.

Applications that already import the module stylesheet get the update automatically. Verify an
embedded video at both narrow and wide viewport widths after upgrading.
