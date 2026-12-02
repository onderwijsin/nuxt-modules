export default async (_collection: string, item: string) => {
  if (item === "unavailable") throw new Error("Reference lookup failed");
  return `/target?ref=${item}`;
};
