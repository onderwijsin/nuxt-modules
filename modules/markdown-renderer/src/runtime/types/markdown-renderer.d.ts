declare module "#markdown-renderer/manifest" {
  import type { Component } from "vue";

  export const componentSets: Record<string, string[]>;
  export const rendererComponentNames: string[];
  export const resolveRendererComponent: (
    name: string,
    componentSet?: string
  ) => Promise<{ default: Component }> | null;
}

declare module "nuxt/schema" {
  interface AppConfig {
    markdownRenderer: {
      videoBaseUrl?: string;
      selectiveHydration?: boolean;
    };
  }
}

export {};
