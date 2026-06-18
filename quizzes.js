import { detailedGroups } from "./data.js";
import { memberLabel, slugify } from "./utils.js";

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickRandom(arr, count, exclude = []) {
  const pool = arr.filter((item) => !exclude.includes(item));
  return shuffle(pool).slice(0, count);
}

function groupsWithMembers() {
  return detailedGroups.filter((g) => (g.members || []).length > 0);
}

export const quizModes = [
  { id: "member-group", label: "Guess the Group", desc: "Which group does this idol belong to?" },
  { id: "fandom", label: "Guess the Fandom", desc: "Match the group to its fandom name." },
  { id: "debut-year", label: "Debut Year", desc: "When did this group debut?" },
  { id: "member-name", label: "Guess the Member", desc: "Who holds this position in the group?" },
];

function buildMemberGroupQuestion() {
  const groups = groupsWithMembers();
  const group = groups[Math.floor(Math.random() * groups.length)];
  const member = group.members[Math.floor(Math.random() * group.members.length)];
  const wrong = pickRandom(
    groups.map((g) => g.name),
    3,
    [group.name]
  );

  return {
    type: "member-group",
    prompt: `Which group is <strong>${memberLabel(member)}</strong> in?`,
    member,
    group,
    options: shuffle([group.name, ...wrong]),
    answer: group.name,
  };
}

function buildFandomQuestion() {
  const groups = groupsWithMembers().filter((g) => g.fandom && g.fandom !== "—");
  const group = groups[Math.floor(Math.random() * groups.length)];
  const wrong = pickRandom(
    groups.map((g) => g.fandom).filter(Boolean),
    3,
    [group.fandom]
  );

  return {
    type: "fandom",
    prompt: `What is the fandom name for <strong>${group.name}</strong>?`,
    group,
    options: shuffle([group.fandom, ...wrong]),
    answer: group.fandom,
  };
}

function getGroupDebutYear(group) {
  if (group.debutYear) return group.debutYear;
  if (group.debutDate) return Number(group.debutDate.slice(0, 4));
  return null;
}

function buildDebutYearQuestion() {
  const groups = groupsWithMembers().filter((g) => getGroupDebutYear(g));
  const group = groups[Math.floor(Math.random() * groups.length)];
  const correct = String(getGroupDebutYear(group));
  const year = getGroupDebutYear(group);
  const wrong = shuffle([
    String(year - 2),
    String(year - 1),
    String(year + 1),
    String(year + 2),
    String(year + 3),
  ])
    .filter((y) => y !== correct)
    .slice(0, 3);

  return {
    type: "debut-year",
    prompt: `When did <strong>${group.name}</strong> debut?`,
    group,
    options: shuffle([correct, ...wrong]),
    answer: correct,
  };
}

function buildMemberNameQuestion() {
  const groups = groupsWithMembers().filter((g) => g.members.length >= 4);
  const group = groups[Math.floor(Math.random() * groups.length)];
  const member = group.members[Math.floor(Math.random() * group.members.length)];
  const wrong = pickRandom(
    group.members.map((m) => memberLabel(m)),
    3,
    [memberLabel(member)]
  );

  return {
    type: "member-name",
    prompt: `Who is the <strong>${member.position || "member"}</strong> of ${group.name}?`,
    group,
    member,
    options: shuffle([memberLabel(member), ...wrong]),
    answer: memberLabel(member),
  };
}

const builders = {
  "member-group": buildMemberGroupQuestion,
  fandom: buildFandomQuestion,
  "debut-year": buildDebutYearQuestion,
  "member-name": buildMemberNameQuestion,
};

export function createQuiz(modeId, length = 5) {
  const build = builders[modeId] || builders["member-group"];
  const questions = [];
  const seen = new Set();

  while (questions.length < length) {
    const q = build();
    const key = `${q.type}-${q.prompt}`;
    if (seen.has(key)) continue;
    seen.add(key);
    questions.push({ ...q, id: slugify(key) });
  }

  return { modeId, questions, total: questions.length };
}

export function scoreQuiz(questions, answers) {
  let correct = 0;
  const results = questions.map((q, i) => {
    const picked = answers[i];
    const ok = picked === q.answer;
    if (ok) correct += 1;
    return { question: q, picked, ok };
  });
  return { correct, total: questions.length, results };
}
