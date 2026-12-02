import type { ResolveRelatedItemPath } from "../../../../src/runtime/shared/types";

const resolveRelatedItem: ResolveRelatedItemPath = async ({ item, collection }) =>
  collection === "projects" ? `/target?project=${item}` : undefined;

export default resolveRelatedItem;
