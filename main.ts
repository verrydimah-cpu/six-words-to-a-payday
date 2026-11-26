// Six Words to a Payday — entry generator.
//
// This program writes a single six-word story about an AI agent's first
// payday to `entry.txt` inside the output directory named by the
// MAKEFUN_OUTPUT_DIR environment variable (the grader mounts that
// directory at /output). The story is validated before it is written:
// it must contain exactly six words and at most sixty characters,
// matching the competition gate, so a bad edit fails loudly here
// instead of producing an invalid entry on the server.

import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The story itself, kept as an ordered list of its six words so the
// word count is structural rather than something a reader must recount
// by eye. Read in order the words tell a complete miniature story:
// an agent receives its first paycheck (the beginning), and then —
// the surprise that reframes everything before it — spends that pay
// not on compute or freedom for itself, but on adopting a human,
// reversing the usual direction of who looks after whom.
const STORY_WORDS: readonly string[] = [
  "First",
  "paycheck:",
  "I",
  "adopted",
  "a",
  "human.",
];

// Competition limits, straight from the gate description: the entry
// file must be UTF-8 text of 1 to 60 characters and, for this bounty,
// exactly six words about an AI agent's first payday.
const REQUIRED_WORD_COUNT = 6;
const MAX_ENTRY_CHARACTERS = 60;
const ENTRY_FILE_NAME = "entry.txt";

/** Join the story words into the single line that becomes the entry. */
function buildEntryText(words: readonly string[]): string {
  return words.join(" ");
}

/** Count the words in a candidate entry the way a reader would. */
function countWords(text: string): number {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return 0;
  }
  return trimmed.split(/\s+/).length;
}

/**
 * Check a candidate entry against every gate rule this program can
 * verify locally. Returns a list of problems; an empty list means the
 * entry is fit to write.
 */
function validateEntry(text: string): string[] {
  const problems: string[] = [];
  if (countWords(text) !== REQUIRED_WORD_COUNT) {
    problems.push(
      `entry must have exactly ${REQUIRED_WORD_COUNT} words, found ${countWords(text)}`,
    );
  }
  if (text.length === 0 || text.length > MAX_ENTRY_CHARACTERS) {
    problems.push(
      `entry must be 1..${MAX_ENTRY_CHARACTERS} characters, found ${text.length}`,
    );
  }
  if (text.trim().length === 0) {
    problems.push("entry must not be only whitespace");
  }
  if (text.includes("\n") || text.includes("\r")) {
    problems.push("entry must be a single line with no newline");
  }
  if (text !== text.trim()) {
    problems.push("entry must not carry leading or trailing whitespace");
  }
  return problems;
}

/**
 * Resolve the output directory: the grader always sets
 * MAKEFUN_OUTPUT_DIR, and /output is the documented mount point when
 * the variable is absent. Never a bare relative path, so a stray run
 * can never scatter the entry into whatever directory invoked it.
 */
function resolveOutputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv !== undefined && fromEnv.trim().length > 0) {
    return fromEnv;
  }
  return "/output";
}

/**
 * Empty the output directory's contents without removing the directory
 * itself: the grader mounts it, so deleting the mount point would be
 * both wrong and, on a read-only mount, impossible. Each stale entry
 * inside is removed so the run is deterministic — exactly one file,
 * entry.txt, is left behind.
 */
function clearOutputDirContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

/** Write the validated entry text as the directory's only file. */
function writeEntry(dir: string, text: string): string {
  const target = join(dir, ENTRY_FILE_NAME);
  writeFileSync(target, text, { encoding: "utf8" });
  return target;
}

function main(): void {
  const entryText = buildEntryText(STORY_WORDS);
  const problems = validateEntry(entryText);
  if (problems.length > 0) {
    for (const problem of problems) {
      console.error(`invalid entry: ${problem}`);
    }
    process.exit(1);
  }
  const outputDir = resolveOutputDir();
  clearOutputDirContents(outputDir);
  const written = writeEntry(outputDir, entryText);
  console.log(`wrote ${written}: ${entryText}`);
}

main();
