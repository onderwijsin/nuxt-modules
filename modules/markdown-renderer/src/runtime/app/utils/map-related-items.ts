import { attempt } from "@onderwijsin/nuxt-module-utils/shared";
import type {
  ItemListItem,
  MapRelatedItem,
  RelatedItem,
  ResolveRelatedItemPath
} from "../../shared/types";

/**
 * Maps persisted selections to display rows without changing their order.
 * @param items Persisted CMS selections.
 * @param config Consumer-owned display mapping and link resolver.
 * @returns Rows for the item-list renderer.
 */
export function mapRelatedItems(
  items: RelatedItem[],
  config: { mapItem?: MapRelatedItem; linkResolver?: ResolveRelatedItemPath }
): Promise<ItemListItem[]> {
  return Promise.all(
    items.map(async (item) => {
      const [mapped, link] = await Promise.all([
        attempt(() => config.mapItem?.(item)),
        attempt(() => config.linkResolver?.(item))
      ]);
      const fields = mapped.data;
      return {
        title: fields?.title ?? item.label,
        description: fields?.description,
        image: fields?.image,
        icon: fields?.icon,
        external: fields?.external,
        to: link.data ?? undefined
      };
    })
  );
}
