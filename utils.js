import { kpoppingGroupImage, kpoppingMemberImage, kpoppingMemberPhoto } from "./kpopping-images.js";

export const PLACEHOLDER_GROUP = "./assets/placeholder-group.svg";
export const PLACEHOLDER_MEMBER = "./assets/placeholder-member.svg";

export function groupImageSrc(group) {
  return group?.image || PLACEHOLDER_GROUP;
}

export function memberImageSrc(member, large = false) {
  if (large) return member?.photo || member?.image || PLACEHOLDER_MEMBER;
  return member?.image || member?.photo || PLACEHOLDER_MEMBER;
}

export function imageFallback(fallback) {
  return `this.onerror=null;this.src='${fallback}'`;
}

export function slugify(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function memberLabel(member) {
  return member?.stageName || member?.name || "Unknown";
}

export function memberSlug(member) {
  return member?.slug || slugify(memberLabel(member));
}

export function groupSlug(group) {
  return group?.slug || slugify(group?.name);
}

export function memberPageUrl(group, member) {
  return `member.html?group=${encodeURIComponent(groupSlug(group))}&member=${encodeURIComponent(memberSlug(member))}`;
}

export const labelMap = {
  "girl-group": "Girl Group",
  "boy-group": "Boy Group",
  "co-ed": "Co-ed Group",
  band: "Band",
  duo: "Duo",
  soloist: "Soloist",
  "soloist-female": "Female Soloist",
  "soloist-male": "Male Soloist",
  "kpop-group": "K-pop Group",
};

export const chipClassMap = {
  "girl-group": "chip--girl",
  "boy-group": "chip--boy",
  "co-ed": "chip--coed",
  band: "chip--band",
  duo: "chip--duo",
  soloist: "chip--solo",
  "soloist-female": "chip--solo",
  "soloist-male": "chip--solo",
};

export function normalizeMember(member, groupName = "") {
  if (typeof member === "string") {
    return {
      stageName: member,
      name: member,
      position: "",
      birthday: "",
      nationality: "",
      slug: slugify(member),
      image: kpoppingMemberImage(member, groupName) || PLACEHOLDER_MEMBER,
      photo: kpoppingMemberPhoto(member, groupName) || PLACEHOLDER_MEMBER,
    };
  }

  return {
    ...member,
    slug: member.slug || slugify(member.stageName || member.name),
    image:
      member.image ||
      kpoppingMemberImage(member.stageName || member.name, groupName) ||
      PLACEHOLDER_MEMBER,
    photo:
      member.photo ||
      kpoppingMemberPhoto(member.stageName || member.name, groupName) ||
      PLACEHOLDER_MEMBER,
  };
}

export function normalizeGroup(group) {
  const name = group.name || "";
  return {
    ...group,
    slug: group.slug || slugify(name),
    image:
      group.image?.includes("unsplash.com") ||
      group.image?.includes("picsum.photos")
        ? kpoppingGroupImage(name) || PLACEHOLDER_GROUP
        : group.image || kpoppingGroupImage(name) || PLACEHOLDER_GROUP,
    members: (group.members || []).map((m) => normalizeMember(m, name)),
  };
}

export function getSearchBag(group) {
  const memberFields = (group.members || []).flatMap((m) => [
    m.stageName,
    m.name,
    m.position,
    m.nationality,
    m.birthday,
  ]);

  return [
    group.name,
    group.agency,
    group.fandom,
    group.typeLabel,
    group.description,
    group.origin,
    ...memberFields,
  ]
    .join(" ")
    .toLowerCase();
}
