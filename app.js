import { DATA_VERSION, detailedGroups, sampleGroups } from "./data.js";
import { catalogMeta } from "./data-catalog.js";
import {
  fetchAllGroups,
  fetchMeta,
  getFirebaseDb,
  seedGroups,
} from "./firebase-service.js";
import { createQuiz, quizModes, scoreQuiz } from "./quizzes.js";
import {
  formatDisplayDate,
  formatTodayHeading,
  getAnniversariesToday,
  getBirthdaysToday,
  getReleasesToday,
  getUpcomingReleases,
  memberPageUrl as todayMemberPageUrl,
} from "./today.js";
import {
  chipClassMap,
  getSearchBag,
  groupImageSrc,
  imageFallback,
  labelMap,
  memberImageSrc,
  memberLabel,
  memberPageUrl,
  normalizeGroup,
  PLACEHOLDER_GROUP,
  PLACEHOLDER_MEMBER,
  slugify,
} from "./utils.js";

const searchInput = document.querySelector("#searchInput");
const sortFilter = document.querySelector("#sortFilter");
const groupsGrid = document.querySelector("#groupsGrid");
const dataStatus = document.querySelector("#dataStatus");
const resultCount = document.querySelector("#resultCount");
const seedBtn = document.querySelector("#seedBtn");
const detailDialog = document.querySelector("#detailDialog");
const dialogContent = document.querySelector("#dialogContent");
const categoryTabs = document.querySelector("#categoryTabs");
const statGroups = document.querySelector("#statGroups");
const statMembers = document.querySelector("#statMembers");
const statAgencies = document.querySelector("#statAgencies");
const navStats = document.querySelector("#navStats");
const pagination = document.querySelector("#pagination");

const viewTabs = document.querySelector("#viewTabs");
const todayPanel = document.querySelector("#todayPanel");
const browsePanel = document.querySelector("#browsePanel");
const quizPanel = document.querySelector("#quizPanel");
const todayHeading = document.querySelector("#todayHeading");
const birthdaysToday = document.querySelector("#birthdaysToday");
const anniversariesToday = document.querySelector("#anniversariesToday");
const releasesToday = document.querySelector("#releasesToday");
const releasesUpcoming = document.querySelector("#releasesUpcoming");
const quizPicker = document.querySelector("#quizPicker");
const quizPlay = document.querySelector("#quizPlay");

const PAGE_SIZE = 48;
let allGroups = sampleGroups.map(normalizeGroup);
let featuredGroups = detailedGroups.map(normalizeGroup);
let activeCategory = "all";
let activeView = "today";
let currentPage = 1;
let filteredItems = [];
let db = null;
let activeQuiz = null;
let quizAnswers = [];
let quizIndex = 0;

function setStatus(text, isError = false) {
  if (!dataStatus) return;
  dataStatus.textContent = text;
  dataStatus.classList.toggle("error", isError);
}

function renderTodayPanel() {
  const now = new Date();
  todayHeading.textContent = formatTodayHeading(now);

  const birthdays = getBirthdaysToday(featuredGroups, now);
  birthdaysToday.innerHTML = birthdays.length
    ? birthdays
        .map(
          ({ group, member, age }) => `
        <a class="today-item today-item--link" href="${todayMemberPageUrl(group, member)}">
          <img src="${memberImageSrc(member)}" alt="" loading="lazy" onerror="${imageFallback(PLACEHOLDER_MEMBER)}" />
          <div>
            <strong>${memberLabel(member)}</strong>
            <span>${group.name}${age ? ` · turning ${age}` : ""}</span>
          </div>
        </a>`
        )
        .join("")
    : `<p class="today-empty">No idol birthdays in featured profiles today.</p>`;

  const anniversaries = getAnniversariesToday(featuredGroups, now);
  anniversariesToday.innerHTML = anniversaries.length
    ? anniversaries
        .map(
          ({ group, years }) => `
        <div class="today-item">
          <img src="${groupImageSrc(group)}" alt="" loading="lazy" onerror="${imageFallback(PLACEHOLDER_GROUP)}" />
          <div>
            <strong>${group.name}</strong>
            <span>${years} year${years !== 1 ? "s" : ""} since debut 🎉</span>
          </div>
        </div>`
        )
        .join("")
    : `<p class="today-empty">No group debut anniversaries today.</p>`;

  const released = getReleasesToday(now);
  releasesToday.innerHTML = released.length
    ? released
        .map(
          (r) => `
        <div class="today-item today-item--release">
          <div class="today-item__badge today-item__badge--new">${r.type}</div>
          <div>
            <strong>${r.title}</strong>
            <span>${r.artist} · ${r.label}</span>
          </div>
        </div>`
        )
        .join("")
    : `<p class="today-empty">No releases today.</p>`;

  const upcoming = getUpcomingReleases(now, 14);
  releasesUpcoming.innerHTML = upcoming.length
    ? upcoming
        .map(
          (r) => `
        <div class="today-item today-item--release">
          <div class="today-item__badge">${r.type}</div>
          <div>
            <strong>${r.title}</strong>
            <span>${r.artist} · ${formatDisplayDate(r.date)}</span>
          </div>
        </div>`
        )
        .join("")
    : `<p class="today-empty">No upcoming releases in the next 2 weeks.</p>`;
}

function renderQuizPicker() {
  quizPicker.innerHTML = quizModes
    .map(
      (mode) => `
    <button class="quiz-mode-card" type="button" data-quiz="${mode.id}">
      <h3>${mode.label}</h3>
      <p>${mode.desc}</p>
      <span class="quiz-mode-card__cta">Start quiz →</span>
    </button>`
    )
    .join("");

  quizPicker.querySelectorAll(".quiz-mode-card").forEach((btn) => {
    btn.addEventListener("click", () => startQuiz(btn.dataset.quiz));
  });
}

function startQuiz(modeId) {
  activeQuiz = createQuiz(modeId, 5);
  quizAnswers = [];
  quizIndex = 0;
  quizPicker.classList.add("hidden");
  quizPlay.classList.remove("hidden");
  renderQuizQuestion();
}

function renderQuizQuestion() {
  if (!activeQuiz) return;

  if (quizIndex >= activeQuiz.questions.length) {
    renderQuizResults();
    return;
  }

  const q = activeQuiz.questions[quizIndex];

  quizPlay.innerHTML = `
    <div class="quiz-progress">Question ${quizIndex + 1} of ${activeQuiz.total}</div>
    <h3 class="quiz-question">${q.prompt}</h3>
    <div class="quiz-options">
      ${q.options
        .map(
          (opt) => `
        <button type="button" class="quiz-option" data-answer="${opt.replace(/"/g, "&quot;")}">${opt}</button>`
        )
        .join("")}
    </div>
    <button type="button" class="quiz-back" id="quizBackBtn">← Choose another quiz</button>
  `;

  quizPlay.querySelectorAll(".quiz-option").forEach((btn) => {
    btn.addEventListener("click", () => {
      quizAnswers[quizIndex] = btn.dataset.answer;
      quizIndex += 1;
      renderQuizQuestion();
    });
  });

  quizPlay.querySelector("#quizBackBtn").addEventListener("click", resetQuiz);
}

function renderQuizResults() {
  const { correct, total, results } = scoreQuiz(activeQuiz.questions, quizAnswers);
  const pct = Math.round((correct / total) * 100);

  quizPlay.innerHTML = `
    <div class="quiz-results">
      <h3>Quiz complete!</h3>
      <p class="quiz-score">${correct} / ${total} correct (${pct}%)</p>
      <ul class="quiz-review">
        ${results
          .map(
            (r, i) => `
          <li class="${r.ok ? "quiz-review--ok" : "quiz-review--miss"}">
            <span>Q${i + 1}.</span> ${r.question.prompt.replace(/<\/?strong>/g, "")}
            ${r.ok ? "✓" : `✗ <small>Answer: ${r.question.answer}</small>`}
          </li>`
          )
          .join("")}
      </ul>
      <div class="quiz-actions">
        <button type="button" class="page-btn" id="quizRetryBtn">Try again</button>
        <button type="button" class="page-btn" id="quizMenuBtn">More quizzes</button>
      </div>
    </div>
  `;

  quizPlay.querySelector("#quizRetryBtn").addEventListener("click", () => {
    startQuiz(activeQuiz.modeId);
  });
  quizPlay.querySelector("#quizMenuBtn").addEventListener("click", resetQuiz);
}

function resetQuiz() {
  activeQuiz = null;
  quizAnswers = [];
  quizIndex = 0;
  quizPlay.classList.add("hidden");
  quizPicker.classList.remove("hidden");
}

function switchView(view) {
  activeView = view;

  viewTabs.querySelectorAll(".view-tab").forEach((tab) => {
    const isActive = tab.dataset.view === view;
    tab.classList.toggle("active", isActive);
    tab.setAttribute("aria-selected", isActive ? "true" : "false");
  });

  todayPanel.classList.toggle("hidden", view !== "today");
  browsePanel.classList.toggle("hidden", view !== "browse");
  quizPanel.classList.toggle("hidden", view !== "quizzes");

  if (view === "today") renderTodayPanel();
  if (view === "browse") applyFilters();
}

function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .trim();
}

function mergeFirebaseGroups(localGroups, remoteGroups) {
  const map = new Map(localGroups.map((group) => [group.slug || slugify(group.name), group]));

  for (const remote of remoteGroups.map(normalizeGroup)) {
    const key = remote.slug || slugify(remote.name);
    map.set(key, { ...map.get(key), ...remote, source: "firebase" });
  }

  return [...map.values()];
}

function updateStats(groups) {
  const memberCount = groups.reduce((sum, g) => sum + (g.members?.length || 0), 0);
  const agencyCount = new Set(groups.map((g) => g.agency).filter(Boolean)).size;

  statGroups.textContent = groups.length.toLocaleString();
  statMembers.textContent = memberCount.toLocaleString();
  statAgencies.textContent = agencyCount.toLocaleString();
  navStats.textContent = `${groups.length.toLocaleString()} profiles`;
}

function getDebutYear(group) {
  if (group.debutYear) return group.debutYear;
  if (group.debutDate) return Number(group.debutDate.slice(0, 4));
  return 0;
}

function getDebutDisplay(group) {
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
  return group.debutYear || "—";
}

function sortGroups(groups) {
  const sorted = [...groups];
  const mode = sortFilter.value;

  sorted.sort((a, b) => {
    if (mode === "name-asc") return a.name.localeCompare(b.name);
    if (mode === "debut-desc") return getDebutYear(b) - getDebutYear(a);
    if (mode === "debut-asc") return getDebutYear(a) - getDebutYear(b);
    if (mode === "members-desc") {
      return (b.members?.length || 0) - (a.members?.length || 0);
    }
    return 0;
  });

  return sorted;
}

function renderPagination(totalItems) {
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;

  if (totalPages <= 1) {
    pagination.innerHTML = "";
    return;
  }

  pagination.innerHTML = `
    <button type="button" class="page-btn" data-page="prev" ${currentPage === 1 ? "disabled" : ""}>Previous</button>
    <span class="page-info">Page ${currentPage} of ${totalPages}</span>
    <button type="button" class="page-btn" data-page="next" ${currentPage === totalPages ? "disabled" : ""}>Next</button>
  `;

  pagination.querySelectorAll(".page-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.page === "prev" && currentPage > 1) currentPage -= 1;
      if (btn.dataset.page === "next" && currentPage < totalPages) currentPage += 1;
      renderGrid(filteredItems);
    });
  });
}

function renderGrid(items) {
  filteredItems = items;

  if (!items.length) {
    groupsGrid.innerHTML =
      '<article class="empty">No profiles found. Try another keyword or category.</article>';
    resultCount.textContent = "0 results";
    pagination.innerHTML = "";
    return;
  }

  const totalPages = Math.ceil(items.length / PAGE_SIZE);
  if (currentPage > totalPages) currentPage = totalPages;

  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = items.slice(start, start + PAGE_SIZE);

  groupsGrid.innerHTML = pageItems
    .map(
      (group, index) => `
      <article class="card" data-index="${index}">
        <div class="card__img-wrap">
          <img src="${groupImageSrc(group)}" alt="${group.name}" loading="lazy" onerror="${imageFallback(PLACEHOLDER_GROUP)}" />
          <span class="chip ${chipClassMap[group.category] || ""}">${group.typeLabel || labelMap[group.category] || "Group"}</span>
        </div>
        <div class="card__content">
          <h3>${group.name}</h3>
          <p class="card__meta">
            <span>${getDebutDisplay(group)}</span>
            <span class="card__dot">·</span>
            <span>${group.members?.length || 0} members</span>
          </p>
          <p class="card__agency">${group.agency || "Independent"}</p>
          ${
            (group.members || []).length
              ? `<div class="members">
                  ${(group.members || [])
                    .slice(0, 4)
                    .map(
                      (m) =>
                        `<a class="member-tag member-tag--link" href="${memberPageUrl(group, m)}" onclick="event.stopPropagation()">${memberLabel(m)}</a>`
                    )
                    .join("")}
                  ${(group.members || []).length > 4 ? `<span class="member-tag member-tag--more">+${group.members.length - 4}</span>` : ""}
                </div>`
              : ""
          }
        </div>
      </article>
    `
    )
    .join("");

  resultCount.textContent = `${items.length.toLocaleString()} result${items.length !== 1 ? "s" : ""}`;
  renderPagination(items.length);

  groupsGrid.querySelectorAll(".card").forEach((card, idx) => {
    card.addEventListener("click", () => openDetails(pageItems[idx]));
  });
}

function openDetails(group) {
  dialogContent.innerHTML = `
    <section class="detail-hero">
      <img src="${groupImageSrc(group)}" alt="${group.name}" onerror="${imageFallback(PLACEHOLDER_GROUP)}" />
      <div class="detail-hero__body">
        <span class="chip ${chipClassMap[group.category] || ""}">${group.typeLabel || labelMap[group.category] || "Group"}</span>
        <h2>${group.name}</h2>
        <p>${group.description || "No description available."}</p>
      </div>
    </section>
    <section class="detail-facts">
      <div class="fact"><span>Debut</span><strong>${getDebutDisplay(group) || "N/A"}</strong></div>
      <div class="fact"><span>Agency</span><strong>${group.agency || "N/A"}</strong></div>
      <div class="fact"><span>Fandom</span><strong>${group.fandom || "N/A"}</strong></div>
      <div class="fact"><span>Origin</span><strong>${group.origin || "South Korea"}</strong></div>
      <div class="fact"><span>Members</span><strong>${group.members?.length || 0}</strong></div>
    </section>
    <section class="detail-section">
      <h3>Members${(group.members || []).length ? " — click for full profile" : ""}</h3>
      <div class="member-grid" id="memberGrid"></div>
    </section>
  `;

  const memberGrid = dialogContent.querySelector("#memberGrid");

  if (!(group.members || []).length) {
    memberGrid.innerHTML =
      '<p class="empty">Member lineup not loaded yet.</p>';
  } else {
    memberGrid.innerHTML = (group.members || [])
      .map(
        (m) => `
      <a class="member-card member-card--link" href="${memberPageUrl(group, m)}">
        <img src="${memberImageSrc(m)}" alt="${memberLabel(m)}" loading="lazy" onerror="${imageFallback(PLACEHOLDER_MEMBER)}" />
        <h4>${memberLabel(m)}</h4>
        <p>${m.position || "Member"}</p>
      </a>
    `
      )
      .join("");
  }

  detailDialog.showModal();
}

function applyFilters() {
  const keyword = normalize(searchInput.value);
  currentPage = 1;

  let filtered = allGroups.filter((group) => {
    const matchesCategory =
      activeCategory === "all" || group.category === activeCategory;
    if (!matchesCategory) return false;
    if (!keyword) return true;
    return getSearchBag(group).includes(keyword);
  });

  filtered = sortGroups(filtered);
  renderGrid(filtered);
}

async function loadFirestoreData() {
  allGroups = sampleGroups.map(normalizeGroup);
  featuredGroups = detailedGroups.map(normalizeGroup);
  updateStats(allGroups);
  renderTodayPanel();

  db = await getFirebaseDb();
  if (!db) {
    setStatus(`Browsing ${allGroups.length.toLocaleString()} local profiles. Add firebase-config.js to connect.`);
    seedBtn.disabled = true;
    seedBtn.title = "Configure firebase-config.js first.";
    return;
  }

  setStatus("Connecting to Firebase…");

  try {
    const [meta, remoteGroups] = await Promise.all([fetchMeta(db), fetchAllGroups(db)]);

    if (remoteGroups.length) {
      allGroups = mergeFirebaseGroups(allGroups, remoteGroups);
      updateStats(allGroups);
      renderTodayPanel();
      if (activeView === "browse") applyFilters();
    }

    if (meta) {
      setStatus(
        `Connected · ${remoteGroups.length} featured in Firebase · ${allGroups.length.toLocaleString()} profiles available`
      );
    } else if (remoteGroups.length) {
      setStatus(`Connected · ${remoteGroups.length} groups loaded from Firebase`);
    } else {
      setStatus(`Connected · Click Sync to upload featured profiles to Firebase`);
    }
  } catch (error) {
    setStatus(
      `Browsing ${allGroups.length.toLocaleString()} local profiles. Firebase unavailable (${error.message}).`,
      true
    );
  }
}

async function seedFirestore() {
  if (!db) {
    setStatus("Cannot sync: Firebase is not configured.", true);
    return;
  }

  seedBtn.disabled = true;
  seedBtn.textContent = "Syncing…";

  try {
    const featured = detailedGroups.map(normalizeGroup);

    await seedGroups(db, featured, {
      dataVersion: DATA_VERSION,
      featuredCount: featured.length,
      localCatalogCount: sampleGroups.length,
      sources: catalogMeta.sources,
      updatedAt: new Date().toISOString(),
    });

    allGroups = mergeFirebaseGroups(sampleGroups.map(normalizeGroup), featured);
    updateStats(allGroups);
    applyFilters();

    setStatus(`Synced ${featured.length} featured profiles to Firebase · ${allGroups.length.toLocaleString()} total`);
  } catch (error) {
    setStatus(`Failed to sync Firestore: ${error.message}`, true);
  } finally {
    seedBtn.disabled = false;
    seedBtn.textContent = "Sync to Firebase";
  }
}

categoryTabs.addEventListener("click", (event) => {
  const tab = event.target.closest(".tab");
  if (!tab) return;

  categoryTabs.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
  tab.classList.add("active");
  activeCategory = tab.dataset.category;
  currentPage = 1;
  applyFilters();
});

viewTabs.addEventListener("click", (event) => {
  const tab = event.target.closest(".view-tab");
  if (!tab) return;
  switchView(tab.dataset.view);
});

searchInput.addEventListener("input", applyFilters);
sortFilter.addEventListener("change", applyFilters);
seedBtn.addEventListener("click", seedFirestore);

detailDialog.querySelector(".detail-dialog__close").addEventListener("click", () => {
  detailDialog.close();
});

updateStats(allGroups);
renderTodayPanel();
renderQuizPicker();
loadFirestoreData();