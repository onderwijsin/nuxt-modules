import { describe, expect, it, vi } from "vitest";
import { mapRelatedItems } from "../src/runtime/app/utils/map-related-items";
import mapItem from "../src/runtime/app/utils/map-related-item";
import linkResolver from "../src/runtime/app/utils/resolve-related-item-path";
import type { RelatedItem } from "../src/runtime/shared/types";

const selections: RelatedItem[] = [
  {
    collection: "articles",
    item: "article-7",
    label: "Becoming a teacher",
    data: {
      slug: "becoming-a-teacher",
      summary: "Explore the routes into teaching.",
      image: "image-uuid"
    }
  },
  {
    collection: "programs",
    item: 42,
    label: "Teaching traineeship",
    data: { slug: "teaching-traineeship", duration: 24 }
  }
];
const defaultConfig = { mapItem, linkResolver };

describe("related item mapping", () => {
  it("keeps labels and source order without inventing links or snapshot mappings", async () => {
    expect(await mapRelatedItems(selections, defaultConfig)).toEqual([
      { title: "Becoming a teacher", to: undefined },
      { title: "Teaching traineeship", to: undefined }
    ]);
    expect(await mapRelatedItems([], defaultConfig)).toEqual([]);
  });

  it("maps snapshots and resolves links with the full selection, including numeric IDs", async () => {
    const linkResolver = vi.fn((item: RelatedItem) =>
      item.collection === "articles"
        ? `/articles/${String(item.data?.slug)}`
        : `/programs/${item.item}`
    );
    expect(
      await mapRelatedItems(selections, {
        mapItem(item) {
          if (item.collection === "articles") {
            const fields = {
              description: String(item.data?.summary),
              image: `/assets/${String(item.data?.image)}`,
              snapshot: item.data
            };
            return fields;
          }
          return {
            title: "Traineeship",
            description: `${String(item.data?.duration)} months`,
            icon: "i-lucide-graduation-cap"
          };
        },
        linkResolver
      })
    ).toEqual([
      {
        title: "Becoming a teacher",
        description: "Explore the routes into teaching.",
        image: "/assets/image-uuid",
        to: "/articles/becoming-a-teacher"
      },
      {
        title: "Traineeship",
        description: "24 months",
        icon: "i-lucide-graduation-cap",
        to: "/programs/42"
      }
    ]);
    expect(linkResolver).toHaveBeenNthCalledWith(2, selections[1]);
    expect(selections[0]?.data?.image).toBe("image-uuid");
  });

  it("allows missing snapshots and leaves unsupported selections unlinked", async () => {
    expect(
      await mapRelatedItems([{ collection: "pages", item: 0 }], { linkResolver: () => undefined })
    ).toEqual([{ title: undefined, to: undefined }]);
  });

  it("falls back only for the callback that rejects", async () => {
    await expect(
      mapRelatedItems(selections, {
        async mapItem(item) {
          if (item.collection === "articles") throw new Error("Image lookup failed");
          return { title: undefined, description: "24 months" };
        },
        async linkResolver(item) {
          if (item.collection === "programs") throw new Error("Link lookup failed");
          return "/articles/becoming-a-teacher";
        }
      })
    ).resolves.toEqual([
      { title: "Becoming a teacher", to: "/articles/becoming-a-teacher" },
      { title: "Teaching traineeship", description: "24 months", to: undefined }
    ]);
  });
});
