
import { readFile, writeFile } from "node:fs/promises";

const DEFAULT_PATH = new URL("../saved.json", import.meta.url);

export async function loadSavedIds(path = DEFAULT_PATH) {
  try {
    const data = await readFile(path, "utf8");
    const ids = JSON.parse(data);

    if (!Array.isArray(ids)) {
      throw new Error("Saved jobs data must be an array");
    }

    return ids;
  } catch (err) {
    if (err.code === "ENOENT") {
      return [];
    }
    throw err;
  }
}

export async function saveJobId(id, path = DEFAULT_PATH) {
  const ids = await loadSavedIds(path);

  if (!ids.includes(id)) {
    ids.push(id);
    await writeFile(path, JSON.stringify(ids, null, 2));
  }

  return ids;
}

export async function removeSavedJob(id, path = DEFAULT_PATH) {
  const ids = await loadSavedIds(path);
  const updatedIds = ids.filter((savedId) => savedId !== id);

  await writeFile(path, JSON.stringify(updatedIds, null, 2));

  return updatedIds;
}
