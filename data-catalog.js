import { DATA_VERSION } from "./data-helpers.js";
import { extraGroups } from "./data-extra.js";
import catalog from "./catalog-generated.json" with { type: "json" };
import { kpoppingGroupImage } from "./kpopping-images.js";
import { PLACEHOLDER_GROUP } from "./utils.js";
import { slugify } from "./utils.js";

export function mergeCatalog(detailedGroups, listEntries) {
  const map = new Map();

  for (const entry of listEntries) {
    map.set(slugify(entry.name), {
      ...entry,
      dataVersion: DATA_VERSION,
    });
  }

  for (const entry of detailedGroups) {
    const key = slugify(entry.name);
    const existing = map.get(key) || {};
    map.set(key, {
      ...existing,
      ...entry,
      source: entry.source || existing.source || "kprofiles-detailed",
      dataVersion: DATA_VERSION,
    });
  }

  return [...map.values()];
}

function resolveGroupImage(group) {
  const placeholder = !group.image || /picsum\.photos|unsplash\.com/.test(group.image);
  if (placeholder) return kpoppingGroupImage(group.name) || PLACEHOLDER_GROUP;
  return group.image;
}

export function finalizeGroups(groups) {
  return groups.map((group) => ({
    ...group,
    slug: slugify(group.name),
    dataVersion: DATA_VERSION,
    image: resolveGroupImage(group),
    members: (group.members || []).map((m) => ({
      ...m,
      slug: m.slug || slugify(m.stageName || m.name),
    })),
  }));
}

export const catalogMeta = catalog.meta;
export const listEntries = catalog.entries;
