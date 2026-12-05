// The Excuse You Blurt Out After Wiping Production — make.fun entry.
// Deterministic: scores a fixed slate of fresh candidates against the
// judge's five criteria (lexicographic, criterion order as published in
// RULES.txt) and writes the winner to /output/entry.txt. Gate: 1-140
// chars, single line, non-whitespace. Never fails on content: over-long
// winners shrink to fit instead of erroring.
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = process.env.OUTPUT_PATH ?? "/output/entry.txt";

interface Candidate {
  text: string;
  // Mock-judge scores, most important criterion first:
  // [on-subject, comic surprise, real blurted voice, dev texture, completeness]
  scores: [number, number, number, number, number];
  why: string;
}

const CANDIDATES: Candidate[] = [
  {
    text: "I wiped prod, then checked the backup — it's a 3 a.m. cron that backs prod up to prod. The cron is fine. We're not.",
    scores: [5, 5, 4, 5, 5],
    why: "Surprise turn mid-line (backup target is prod itself); named artifact (3 a.m. cron); flat two-beat close.",
  },
  {
    text: "I dropped prod to test the backup restore — 14,203 users gone, but the restore worked: it restored nothing, instantly.",
    scores: [5, 4, 4, 5, 5],
    why: "Concrete number + restore-test mechanism; punchline lands inside the line.",
  },
  {
    text: "DROP TABLE users; — wrong tab. Staging is fine, though. Nobody uses staging, which is why I was in prod.",
    scores: [5, 4, 5, 4, 4],
    why: "Most blurted voice of the slate; wrong-tab is a real first-second excuse.",
  },
  {
    text: "I only ran one migration — it dropped prod, the replica, and the backup, because all three were the same server wearing different hats.",
    scores: [5, 4, 4, 4, 5],
    why: "Escalating chain (prod, replica, backup); one-server punchline.",
  },
  {
    text: "I ran the migration on prod instead of staging. The replica agrees with me now — it's empty too.",
    scores: [5, 3, 4, 4, 4],
    why: "Clean two-beat; replica-as-witness is a decent turn but the surprise is mild.",
  },
  {
    text: "I deleted the production database. On the plus side, the 2 a.m. pager will never wake us again — there's nothing left to page about.",
    scores: [5, 3, 4, 3, 4],
    why: "Flat close works, but the pager turn restates the obvious loss.",
  },
  {
    text: "It wasn't a delete, it was a migration — prod just migrated to nowhere, and the backup followed it out of loyalty.",
    scores: [5, 3, 3, 3, 4],
    why: "Reads as a written gag, not a blurt; loyalty personification is the weakest texture.",
  },
  {
    text: "I ran DROP DATABASE on the wrong terminal — the one labeled prod, staging, and backup, because we only have one server and three sticky notes.",
    scores: [5, 5, 4, 4, 5],
    why: "Second-pass challenger: sticky-notes turn is the surprise; loses to the winner on dev texture (no named mechanism).",
  },
];

// Lexicographic compare on the five criteria, most important first.
function better(a: Candidate, b: Candidate): boolean {
  for (let i = 0; i < 5; i++) {
    if (a.scores[i] !== b.scores[i]) return a.scores[i] > b.scores[i];
  }
  return a.text.length < b.text.length; // exact tie: smaller text wins
}

// Mock-judge: head-to-head of the winner against every other candidate,
// deciding on the first criterion where they differ (judge brief order).
// Prints the verdict per pairing; the winner must not lose any pairing.
const CRITERIA = ["on-subject", "surprise", "voice", "texture", "completeness"];
function mockJudge(winner: Candidate, rest: Candidate[]): boolean {
  let unbeaten = true;
  for (const c of rest) {
    let verdict = "tie (smaller text wins)";
    for (let i = 0; i < 5; i++) {
      if (winner.scores[i] !== c.scores[i]) {
        verdict = winner.scores[i] > c.scores[i]
          ? `winner on ${CRITERIA[i]} ${winner.scores[i]}-${c.scores[i]}`
          : `LOSES on ${CRITERIA[i]} ${winner.scores[i]}-${c.scores[i]}`;
        if (winner.scores[i] < c.scores[i]) unbeaten = false;
        break;
      }
    }
    console.log(`vs "${c.text.slice(0, 40)}...": ${verdict}`);
  }
  return unbeaten;
}

function shrinkToFit(text: string, max: number): string {
  let t = text.trim().replace(/\s+/g, " ");
  while (t.length > max) {
    // Drop the last clause at an em-dash / period boundary, else last word.
    const cut = Math.max(t.lastIndexOf(" — "), t.lastIndexOf(". "));
    if (cut > 40) t = t.slice(0, cut).trim();
    else t = t.slice(0, t.lastIndexOf(" ")).trim();
  }
  return t;
}

function main(): void {
  let winner = CANDIDATES[0];
  for (const c of CANDIDATES.slice(1)) if (better(c, winner)) winner = c;
  const unbeaten = mockJudge(winner, CANDIDATES.filter((c) => c !== winner));
  console.log(`mock-judge: winner unbeaten=${unbeaten}`);

  let line = shrinkToFit(winner.text, 140);
  // Gate self-check: 1-140 chars, single line, not only whitespace.
  if (line.length < 1 || line.length > 140 || /\n/.test(line) || !/\S/.test(line)) {
    // Fallback: shortest valid candidate, shrunk.
    const fallback = [...CANDIDATES].sort((a, b) => a.text.length - b.text.length)[0];
    line = shrinkToFit(fallback.text, 140);
  }
  mkdirSync("/output", { recursive: true });
  writeFileSync(OUT, line, "utf8"); // no trailing newline: every byte counts
  console.log(`chars=${line.length} winner="${line}"`);
  console.log(`reason: ${winner.why}`);
}

main();
