import { getFirebaseDb, isConfigured, saveGroup } from "./firebase-service.js";
import { slugify } from "./utils.js";

const groupForm = document.querySelector("#groupForm");
const membersList = document.querySelector("#membersList");
const addMemberBtn = document.querySelector("#addMemberBtn");
const statusMessage = document.querySelector("#statusMessage");
const jsonOutput = document.querySelector("#jsonOutput");
const copyJsonBtn = document.querySelector("#copyJsonBtn");
const downloadJsonBtn = document.querySelector("#downloadJsonBtn");

let db = null;

function setStatus(text, isError = false) {
  statusMessage.textContent = text;
  statusMessage.classList.toggle("error", isError);
}

function createMemberRow(member = {}) {
  const row = document.createElement("div");
  row.className = "member-row";
  row.innerHTML = `
    <div class="member-row__fields">
      <label>
        Stage name
        <input name="stageName" value="${member.stageName || ""}" required placeholder="Jungkook" />
      </label>
      <label>
        Full name
        <input name="name" value="${member.name || ""}" placeholder="Jeon Jung-kook" />
      </label>
      <label>
        Position
        <input name="position" value="${member.position || ""}" placeholder="Main Vocalist" />
      </label>
      <label>
        Birthday
        <input name="birthday" value="${member.birthday || ""}" placeholder="1997-09-01" />
      </label>
      <label>
        Nationality
        <input name="nationality" value="${member.nationality || ""}" placeholder="South Korean" />
      </label>
      <label class="full-width">
        Image URL
        <input name="image" value="${member.image || ""}" placeholder="https://cdn.kpopping.com/idols/Jungkook/profile.jpg" />
      </label>
    </div>
    <button type="button" class="remove-member-btn">Remove</button>
  `;

  const remove = row.querySelector(".remove-member-btn");
  remove.addEventListener("click", () => row.remove());
  membersList.appendChild(row);
}

function getMembers() {
  return Array.from(membersList.querySelectorAll(".member-row")).map((row) => {
    const stageName = row.querySelector("input[name=stageName]").value.trim();
    const name = row.querySelector("input[name=name]").value.trim();
    const position = row.querySelector("input[name=position]").value.trim();
    const birthday = row.querySelector("input[name=birthday]").value.trim();
    const nationality = row.querySelector("input[name=nationality]").value.trim();
    const image = row.querySelector("input[name=image]").value.trim();

    return {
      stageName,
      name: name || stageName,
      position,
      birthday,
      nationality,
      image: image || undefined,
    };
  }).filter((member) => member.stageName);
}

function buildGroupObject() {
  const name = document.querySelector("#groupName").value.trim();
  if (!name) return null;

  const debutDate = document.querySelector("#groupDebutDate").value.trim() || undefined;
  const debutYear = debutDate ? Number(debutDate.slice(0, 4)) : undefined;

  const group = {
    name,
    slug: slugify(name),
    category: document.querySelector("#groupCategory").value,
    typeLabel: document.querySelector("#groupTypeLabel").value.trim() || undefined,
    debutDate,
    debutYear,
    agency: document.querySelector("#groupAgency").value.trim() || undefined,
    fandom: document.querySelector("#groupFandom").value.trim() || undefined,
    origin: document.querySelector("#groupOrigin").value.trim() || undefined,
    description: document.querySelector("#groupDescription").value.trim() || undefined,
    image: document.querySelector("#groupImage").value.trim() || undefined,
    members: getMembers(),
  };

  return group;
}

function updateJsonPreview(group) {
  const json = JSON.stringify(group, null, 2);
  jsonOutput.textContent = json;
  jsonOutput.classList.remove("hidden");
  return json;
}

async function saveGroupLocally(group) {
  try {
    const response = await fetch("/api/admin-groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(group),
    });

    if (!response.ok) {
      throw new Error(`Local save failed: ${response.statusText}`);
    }

    return true;
  } catch (error) {
    return false;
  }
}

async function handleSaveGroup(event) {
  event.preventDefault();

  const group = buildGroupObject();
  if (!group) {
    setStatus("Group name is required.", true);
    return;
  }

  updateJsonPreview(group);

  const savedLocally = await saveGroupLocally(group);
  if (savedLocally) {
    setStatus(`Saved ${group.name} to local backend. Reload the app to see it.`);
    return;
  }

  if (!db) {
    setStatus("Unable to save locally and Firebase is not configured. Copy or download JSON instead.", true);
    return;
  }

  try {
    setStatus("Saving group to Firebase…");
    await saveGroup(db, group);
    setStatus(`Saved ${group.name} to Firebase. Reload the app to see it.`);
  } catch (error) {
    setStatus(`Failed to save group: ${error.message}`, true);
    console.error(error);
  }
}

async function handleCopyJson() {
  const group = buildGroupObject();
  if (!group) {
    setStatus("Group name is required before copying.", true);
    return;
  }

  const json = updateJsonPreview(group);
  try {
    await navigator.clipboard.writeText(json);
    setStatus("JSON copied to clipboard. Paste it into data-extra.js or kpopping-images.json if needed.");
  } catch (error) {
    setStatus("Unable to copy to clipboard. Use the download button instead.", true);
    console.error(error);
  }
}

function handleDownloadJson() {
  const group = buildGroupObject();
  if (!group) {
    setStatus("Group name is required before downloading.", true);
    return;
  }

  const json = updateJsonPreview(group);
  const blob = new Blob([json], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${slugify(group.name)}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  setStatus("JSON file generated for manual import.");
}

async function init() {
  addMemberBtn.addEventListener("click", () => createMemberRow());
  groupForm.addEventListener("submit", handleSaveGroup);
  copyJsonBtn.addEventListener("click", handleCopyJson);
  downloadJsonBtn.addEventListener("click", handleDownloadJson);

  createMemberRow();

  db = await getFirebaseDb();
  if (!db) {
    const configured = await isConfigured(await import("./firebase-config.js").then((m) => m.firebaseConfig).catch(() => null));
    if (!configured) {
      setStatus("Firebase is not configured. You can still copy or download JSON.");
    }
  }
}

init();
