import { sampleGroups } from "./data.js";
import { fetchGroupBySlug, getFirebaseDb } from "./firebase-service.js";
import {
  chipClassMap,
  imageFallback,
  labelMap,
  memberImageSrc,
  memberLabel,
  memberPageUrl,
  normalizeGroup,
  PLACEHOLDER_MEMBER,
  slugify,
} from "./utils.js";

const memberPage = document.querySelector("#memberPage");
const params = new URLSearchParams(window.location.search);
const groupParam = params.get("group");
const memberParam = params.get("member");

function findMemberInGroup(group) {
  return (group.members || []).find(
    (m) => m.slug === memberParam || slugify(memberLabel(m)) === memberParam
  );
}

function findLocalProfile() {
  const allGroups = sampleGroups.map(normalizeGroup);
  const group = allGroups.find((g) => g.slug === groupParam || slugify(g.name) === groupParam);
  if (!group) return null;

  const member = findMemberInGroup(group);
  if (!member) return null;

  return { group, member };
}

async function findProfile() {
  const db = await getFirebaseDb();

  if (db && groupParam) {
    try {
      const remote = await fetchGroupBySlug(db, groupParam);
      if (remote) {
        const group = normalizeGroup(remote);
        const member = findMemberInGroup(group);
        if (member) return { group, member };
      }
    } catch (_error) {
      // Fall back to local data
    }
  }

  return findLocalProfile();
}

function renderNotFound() {
  memberPage.innerHTML = `
    <section class="empty-page">
      <h1>Profile not found</h1>
      <p>We couldn't find that member. Try searching from the <a href="index.html">directory</a>.</p>
    </section>
  `;
  document.title = "Not Found | K-Pulse";
}

function formatDebutDate(group) {
  if (group.debutDate) {
    const date = new Date(`${group.debutDate}T12:00:00`);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }
  }
  return group.debutYear || null;
}

function renderProfile({ group, member }) {
  document.title = `${memberLabel(member)} | ${group.name} | K-Pulse`;

  const others = (group.members || []).filter((m) => m.slug !== member.slug);

  memberPage.innerHTML = `
    <article class="member-page__layout">
      <section class="member-page__photo">
        <img src="${memberImageSrc(member, true)}" alt="${memberLabel(member)}" onerror="${imageFallback(PLACEHOLDER_MEMBER)}" />
      </section>

      <section class="member-page__info">
        <a class="member-page__group-link" href="index.html">${group.name}</a>
        <span class="chip ${chipClassMap[group.category] || ""}">${group.typeLabel || labelMap[group.category]}</span>
        <h1>${memberLabel(member)}</h1>
        ${member.name && member.name !== memberLabel(member) ? `<p class="member-page__legal-name">${member.name}</p>` : ""}

        <div class="member-page__facts">
          <div class="fact"><span>Position</span><strong>${member.position || "N/A"}</strong></div>
          <div class="fact"><span>Birthday</span><strong>${member.birthday || "N/A"}</strong></div>
          <div class="fact"><span>Nationality</span><strong>${member.nationality || "N/A"}</strong></div>
          <div class="fact"><span>Agency</span><strong>${group.agency || "N/A"}</strong></div>
          <div class="fact"><span>Fandom</span><strong>${group.fandom || "N/A"}</strong></div>
          <div class="fact"><span>Debut</span><strong>${formatDebutDate(group) || "N/A"}</strong></div>
        </div>

        ${group.description ? `<p class="member-page__bio">${group.description}</p>` : ""}

        ${
          others.length
            ? `
          <section class="member-page__others">
            <h2>Other members</h2>
            <div class="member-grid">
              ${others
                .map(
                  (m) => `
                <a class="member-card member-card--link" href="${memberPageUrl(group, m)}">
                  <img src="${memberImageSrc(m)}" alt="${memberLabel(m)}" loading="lazy" onerror="${imageFallback(PLACEHOLDER_MEMBER)}" />
                  <h4>${memberLabel(m)}</h4>
                  <p>${m.position || "Member"}</p>
                </a>
              `
                )
                .join("")}
            </div>
          </section>
        `
            : ""
        }
      </section>
    </article>
  `;
}

const profile = await findProfile();
if (!profile) {
  renderNotFound();
} else {
  renderProfile(profile);
}
