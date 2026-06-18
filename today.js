import { debutDates } from "./data-debut-dates.js";
import { releases } from "./data-releases.js";
import { memberLabel, memberPageUrl } from "./utils.js";

function pad(n) {
  return String(n).padStart(2, "0");
}

function toMonthDay(date) {
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toDateString(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseMonthDay(value) {
  if (!value) return null;
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return `${iso[2]}-${iso[3]}`;
  const parts = value.match(/(\d{1,2})[/-](\d{1,2})/);
  if (parts) return `${pad(parts[1])}-${pad(parts[2])}`;
  return null;
}

function formatDisplayDate(dateStr) {
  const d = new Date(`${dateStr}T12:00:00`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function yearsSince(dateStr, today) {
  return today.getFullYear() - new Date(`${dateStr}T12:00:00`).getFullYear();
}

export function getTodayKey(date = new Date()) {
  return toMonthDay(date);
}

export function getTodayString(date = new Date()) {
  return toDateString(date);
}

export function getBirthdaysToday(groups, date = new Date()) {
  const today = getTodayKey(date);
  const items = [];

  for (const group of groups) {
    for (const member of group.members || []) {
      const md = parseMonthDay(member.birthday);
      if (md !== today) continue;
      const age = member.birthday?.startsWith("19") || member.birthday?.startsWith("20")
        ? date.getFullYear() - parseInt(member.birthday.slice(0, 4), 10)
        : null;
      items.push({ group, member, age });
    }
  }

  return items.sort((a, b) => memberLabel(a.member).localeCompare(memberLabel(b.member)));
}

export function getAnniversariesToday(groups, date = new Date()) {
  const today = getTodayKey(date);
  const items = [];

  for (const group of groups) {
    const debutDate = group.debutDate || debutDates[group.name];
    if (!debutDate) continue;
    const md = parseMonthDay(debutDate);
    if (md !== today) continue;
    items.push({
      group,
      debutDate,
      years: yearsSince(debutDate, date),
    });
  }

  return items.sort((a, b) => b.years - a.years);
}

export function getReleasesToday(date = new Date()) {
  const today = getTodayString(date);
  return releases
    .filter((r) => r.date === today)
    .sort((a, b) => a.artist.localeCompare(b.artist));
}

export function getUpcomingReleases(date = new Date(), days = 14) {
  const today = getTodayString(date);
  const end = new Date(date);
  end.setDate(end.getDate() + days);
  const endStr = toDateString(end);

  return releases
    .filter((r) => r.date > today && r.date <= endStr)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function getRecentReleases(date = new Date(), days = 7) {
  const today = getTodayString(date);
  const start = new Date(date);
  start.setDate(start.getDate() - days);
  const startStr = toDateString(start);

  return releases
    .filter((r) => r.date < today && r.date >= startStr)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function formatTodayHeading(date = new Date()) {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export { formatDisplayDate, memberPageUrl, memberLabel };
