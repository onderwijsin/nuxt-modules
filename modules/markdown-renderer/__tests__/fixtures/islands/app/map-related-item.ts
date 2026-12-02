import type { MapRelatedItem } from "../../../../src/runtime/shared/types";

const gallery = new Map([[42, { directus_files_id: "8f8c2196-f16b-4ee3-a73d-7febe356c28b" }]]);

const mapRelatedItem: MapRelatedItem = async ({ data }) => {
  const junctionId: unknown = Array.isArray(data?.images) ? data.images[0] : undefined;
  if (typeof junctionId !== "number") return {};

  const junction = await Promise.resolve(gallery.get(junctionId));
  return { image: junction ? `/assets/${junction.directus_files_id}` : undefined };
};

export default mapRelatedItem;
