import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { entries as seedEntries, type Entry } from "./content.js";

const currentDir = dirname(fileURLToPath(import.meta.url));
const dataFile = join(currentDir, "..", "data", "entries.json");

async function ensureStore() {
  await mkdir(dirname(dataFile), { recursive: true });

  try {
    await readFile(dataFile, "utf8");
  } catch {
    await writeEntries(seedEntries);
  }
}

export async function readEntries() {
  await ensureStore();
  const raw = await readFile(dataFile, "utf8");
  return JSON.parse(raw) as Entry[];
}

export async function writeEntries(entries: Entry[]) {
  await mkdir(dirname(dataFile), { recursive: true });
  await writeFile(dataFile, `${JSON.stringify(entries, null, 2)}\n`, "utf8");
}

export function publicEntries(entries: Entry[]) {
  return entries.filter((entry) => entry.status === "published");
}

export function sortEntries(entries: Entry[]) {
  return [...entries].sort((a, b) => Number(new Date(b.date)) - Number(new Date(a.date)));
}
