
// A small job board: a JSON API and one page. Run with `npm start`.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

import { loadJobs, searchJobs, findJob } from "./lib/jobs.js";

import {
  loadSavedIds,
  saveJobId,
  removeSavedJob
} from "./lib/saved.js";

const PORT = Number(process.env.PORT ?? 3000);

// Send JSON response
function sendJson(res, status, body) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8"
  });
  res.end(JSON.stringify(body));
}

// Read JSON request body
async function readJson(req) {
  const chunks = [];

  for await (const chunk of req) {
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString("utf8");

  try {
    return JSON.parse(raw);
  } catch {
    throw new Error("Invalid JSON request body");
  }
}

// Get complete saved job objects
async function getSavedJobs() {
  const [jobs, savedIds] = await Promise.all([
    loadJobs(),
    loadSavedIds()
  ]);

  return savedIds
    .map((id) => findJob(jobs, id))
    .filter(Boolean);
}

// Create HTTP server
export function createApp() {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");

      // GET /api/saved - Get all saved jobs
      if (req.method === "GET" && url.pathname === "/api/saved") {
        return sendJson(res, 200, await getSavedJobs());
      }

      // POST /api/saved - Save a job
      if (req.method === "POST" && url.pathname === "/api/saved") {
        let body;

        try {
          body = await readJson(req);
        } catch {
          return sendJson(res, 400, {
            error: "Invalid JSON request body"
          });
        }

        if (
          !body ||
          typeof body.jobId !== "string" ||
          !body.jobId.trim()
        ) {
          return sendJson(res, 400, {
            error: "jobId is required"
          });
        }

        const jobId = body.jobId.trim();
        const jobs = await loadJobs();

        // Check whether the job exists
        if (!findJob(jobs, jobId)) {
          return sendJson(res, 404, {
            error: "Job not found"
          });
        }

        // Save job (duplicates are prevented in saved.js)
        await saveJobId(jobId);

        return sendJson(res, 200, await getSavedJobs());
      }

      // DELETE /api/saved/:jobId - Remove a saved job
      const deleteMatch = url.pathname.match(
        /^\/api\/saved\/([^/]+)$/
      );

      if (req.method === "DELETE" && deleteMatch) {
        let jobId;

        try {
          jobId = decodeURIComponent(deleteMatch[1]);
        } catch {
          return sendJson(res, 400, {
            error: "Invalid job ID"
          });
        }

        const jobs = await loadJobs();

        // Check whether the job exists
        if (!findJob(jobs, jobId)) {
          return sendJson(res, 404, {
            error: "Job not found"
          });
        }

        await removeSavedJob(jobId);

        return sendJson(res, 200, await getSavedJobs());
      }

      // GET /api/jobs - Search and list jobs
      if (req.method === "GET" && url.pathname === "/api/jobs") {
        const jobs = await loadJobs();

        return sendJson(
          res,
          200,
          searchJobs(jobs, url.searchParams.get("q"))
        );
      }

      // Serve frontend files
      if (
        req.method === "GET" &&
        (url.pathname === "/" || url.pathname === "/app.js")
      ) {
        const file = url.pathname === "/" ? "index.html" : "app.js";

        const type = file.endsWith(".html")
          ? "text/html"
          : "text/javascript";

        const body = await readFile(
          new URL(`./public/${file}`, import.meta.url)
        );

        res.writeHead(200, {
          "content-type": `${type}; charset=utf-8`
        });

        return res.end(body);
      }

      // Handle unknown routes
      return sendJson(res, 404, {
        error: "Not found"
      });

    } catch (err) {
      console.error(err);

      return sendJson(res, 500, {
        error: "Something went wrong"
      });
    }
  });
}

// Start server directly (npm start)
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  createApp().listen(PORT, () => {
    console.log(`Job board on http://localhost:${PORT}`);
  });
}
