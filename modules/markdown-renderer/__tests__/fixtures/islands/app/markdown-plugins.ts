import type { ComarkPlugin } from "comark";
import shiki from "@comark/nuxt/plugins/shiki";
import githubLight from "@shikijs/themes/github-light";
import githubDark from "@shikijs/themes/github-dark";

export default [
  {
    name: "server-proof",
    pre(state) {
      state.markdown = state.markdown.replace("PLUGIN_PROOF", "Server plugin proof");
    }
  },
  shiki({ themes: { light: githubLight, dark: githubDark } })
] satisfies ComarkPlugin[];
