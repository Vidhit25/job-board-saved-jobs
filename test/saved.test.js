
import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createApp } from "../server.js";

const savedFile = fileURLToPath(
  new URL("../saved.json", import.meta.url)
);

let originalSavedFile;
let server;
let baseUrl;

before(async () => {
  try {
    originalSavedFile = await readFile(savedFile, "utf8");
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
    originalSavedFile = null;
  }

  await writeFile(savedFile, "[]", "utf8");

  server = createApp();

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  await writeFile(savedFile, "[]", "utf8");
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  if (originalSavedFile === null) {
    await rm(savedFile, { force: true });
  } else {
    await writeFile(savedFile, originalSavedFile, "utf8");
  }
});

test("GET /api/saved returns an empty array initially", async () => {
  const response = await fetch(`${baseUrl}/api/saved`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), []);
});

test("POST /api/saved saves a valid job", async () => {
  const response = await fetch(`${baseUrl}/api/saved`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId: "j1" })
  });

  const jobs = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(jobs.map((job) => job.id), ["j1"]);
});

test("saving the same job twice does not create duplicates", async () => {
  const options = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId: "j1" })
  };

  await fetch(`${baseUrl}/api/saved`, options);

  const response = await fetch(`${baseUrl}/api/saved`, options);
  const jobs = await response.json();

  assert.equal(response.status, 200);
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].id, "j1");
});

test("POST /api/saved rejects an unknown job ID", async () => {
  const response = await fetch(`${baseUrl}/api/saved`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId: "j999" })
  });

  const result = await response.json();

  assert.equal(response.status, 404);
  assert.equal(result.error, "Job not found");
});

test("POST /api/saved rejects a missing job ID", async () => {
  const response = await fetch(`${baseUrl}/api/saved`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({})
  });

  assert.equal(response.status, 400);
});

test("DELETE /api/saved/:jobId removes a saved job", async () => {
  await fetch(`${baseUrl}/api/saved`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId: "j1" })
  });

  const response = await fetch(`${baseUrl}/api/saved/j1`, {
    method: "DELETE"
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), []);

  const storedIds = JSON.parse(
    await readFile(savedFile, "utf8")
  );

  assert.deepEqual(storedIds, []);
});

test("saved jobs remain available through the JSON file", async () => {
  await fetch(`${baseUrl}/api/saved`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobId: "j1" })
  });

  const response = await fetch(`${baseUrl}/api/saved`);
  const jobs = await response.json();

  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].id, "j1");
});
