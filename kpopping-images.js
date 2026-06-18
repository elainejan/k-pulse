import imageMap from "./kpopping-images.json" with { type: "json" };

const CDN = "https://cdn.kpopping.com";

const GROUP_PAGE_SLUGS = {
  "(G)I-DLE": "GI-DLE",
  "Red Velvet": "Red-Velvet",
  "LE SSERAFIM": "LE-SSERAFIM",
  "Stray Kids": "Stray-Kids",
  "NCT DREAM": "NCT-Dream",
  "NCT 127": "NCT-127",
  "MONSTA X": "MONSTA-X",
  "THE BOYZ": "THE-BOYZ",
  "N.Flying": "N-Flying",
  "fromis_9": "fromis_9",
  "Trouble Maker": "Trouble-Maker",
};

const GROUP_CDN_SLUGS = {
  "(G)I-DLE": "i-dle",
  "Red Velvet": "Red-Velvet",
  "LE SSERAFIM": "LE-SSERAFIM",
  "Stray Kids": "Stray-Kids",
  "NCT DREAM": "NCT-Dream",
  "NCT 127": "NCT-127",
  "MONSTA X": "MONSTA-X",
  "THE BOYZ": "THE-BOYZ",
  "N.Flying": "N-Flying",
  "fromis_9": "fromis_9",
  "Trouble Maker": "Trouble-Maker",
};

function slugKey(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function groupCdnSlug(name) {
  return GROUP_CDN_SLUGS[name] || name.replace(/\s+/g, "-");
}

function groupVariants(name) {
  const variants = new Set([
    groupCdnSlug(name),
    name,
    name.replace(/\s+/g, "-"),
    name.replace(/\s+/g, ""),
    name.replace(/[._]/g, "-"),
  ]);
  return [...variants].filter(Boolean);
}

function buildGroupCandidates(name) {
  const exts = ["jpg", "webp", "png"];
  const urls = [];

  const verified = imageMap.groups?.[slugKey(name)]?.image;
  if (verified) return [verified];

  for (const slug of groupVariants(name)) {
    for (const ext of exts) {
      urls.push(`${CDN}/groups/${slug}/profile.${ext}`);
    }
  }

  return [...new Set(urls)];
}

function buildIdolCandidates(stageName, groupName) {
  const groupKey = slugKey(groupName);
  const memberKey = slugKey(stageName);
  const verified = imageMap.groups?.[groupKey]?.members?.[memberKey];
  if (verified) return [verified];

  const idolSlug = imageMap.idolSlugs?.[`${groupKey}:${memberKey}`] || stageName;
  const exts = ["jpg", "webp", "png"];
  const urls = [];

  for (const slug of [idolSlug, stageName, stageName.replace(/\s+/g, "-")]) {
    for (const ext of exts) {
      urls.push(`${CDN}/idols/${slug}/profile.${ext}`);
    }
  }

  return [...new Set(urls)];
}

export function kpoppingGroupImage(name) {
  return buildGroupCandidates(name)[0];
}

export function kpoppingMemberImage(stageName, groupName) {
  return buildIdolCandidates(stageName, groupName)[0];
}

export function kpoppingMemberPhoto(stageName, groupName) {
  return buildIdolCandidates(stageName, groupName)[0];
}

export function kpoppingGroupPageSlug(name) {
  return GROUP_PAGE_SLUGS[name] || name.replace(/\s+/g, "-");
}

export { imageMap, slugKey };
