import { initializeApp, getApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
  writeBatch,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

export const GROUPS_COLLECTION = "groups";
export const META_COLLECTION = "catalog_meta";

let firebaseConfig = null;
let configLoaded = false;

async function loadConfig() {
  if (configLoaded) return firebaseConfig;
  configLoaded = true;

  try {
    ({ firebaseConfig } = await import("./firebase-config.js"));
  } catch (_error) {
    firebaseConfig = null;
  }

  return firebaseConfig;
}

export function isConfigured(config) {
  return (
    config &&
    Object.values(config).every(
      (value) =>
        typeof value === "string" &&
        value.trim() !== "" &&
        !value.startsWith("REPLACE_WITH_") &&
        !value.startsWith("YOUR_")
    )
  );
}

export async function getFirebaseDb() {
  const config = await loadConfig();
  if (!isConfigured(config)) return null;

  const app = getApps().length ? getApp() : initializeApp(config);
  return getFirestore(app);
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Firebase request timed out")), ms)
    ),
  ]);
}

export async function fetchMeta(db) {
  const snap = await withTimeout(getDoc(doc(db, META_COLLECTION, "app")), 8000);
  return snap.exists() ? snap.data() : null;
}

export async function fetchAllGroups(db) {
  const snap = await withTimeout(getDocs(collection(db, GROUPS_COLLECTION)), 12000);
  return snap.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
}

export async function fetchGroupBySlug(db, slug) {
  const snap = await withTimeout(getDoc(doc(db, GROUPS_COLLECTION, slug)), 8000);
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function saveGroup(db, group) {
  const slug = group.slug || group.name?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "new-group";
  return setDoc(doc(db, GROUPS_COLLECTION, slug), { ...group, slug });
}

export async function seedGroups(db, groups, meta) {
  const batchSize = 400;

  for (let i = 0; i < groups.length; i += batchSize) {
    const batch = writeBatch(db);
    const chunk = groups.slice(i, i + batchSize);

    for (const group of chunk) {
      batch.set(doc(db, GROUPS_COLLECTION, group.slug), group);
    }

    await batch.commit();
  }

  await setDoc(doc(db, META_COLLECTION, "app"), meta);
}
