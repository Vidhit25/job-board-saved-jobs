
const list = document.getElementById("jobs");
const savedList = document.getElementById("saved-jobs");
const search = document.getElementById("search");

const jobCount = document.getElementById("job-count");
const savedCount = document.getElementById("saved-count");
const jobsEmpty = document.getElementById("jobs-empty");
const savedEmpty = document.getElementById("saved-empty");
const status = document.getElementById("status");

let jobs = [];
let savedJobs = [];

// Make API requests and handle errors
async function apiRequest(url, options = {}) {
  const response = await fetch(url, options);

  let data;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }

  return data;
}

// Display status messages
function showStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("error", isError);
}

// Create a job card safely using DOM elements
function createJobCard(job, type) {
  const li = document.createElement("li");
  const info = document.createElement("div");

  info.className = "job-info";

  const title = document.createElement("h3");
  title.textContent = job.title;

  const company = document.createElement("p");
  company.textContent = job.company;

  const details = document.createElement("p");
  details.textContent =
    `${job.location} · ₹${Number(job.stipend).toLocaleString("en-IN")} / month`;

  info.append(title, company, details);

  const button = document.createElement("button");
  button.type = "button";

  if (type === "saved") {
    button.textContent = "Remove";
    button.className = "remove-button";

    button.addEventListener("click", () => {
      removeJob(job.id, button);
    });
  } else {
    const alreadySaved = savedJobs.some(
      (savedJob) => savedJob.id === job.id
    );

    button.textContent = alreadySaved ? "Saved" : "Save";
    button.disabled = alreadySaved;

    if (!alreadySaved) {
      button.addEventListener("click", () => {
        saveJob(job.id, button);
      });
    }
  }

  li.append(info, button);

  return li;
}

// Display available jobs
function renderJobs() {
  list.replaceChildren();

  jobCount.textContent = `${jobs.length} jobs`;
  jobsEmpty.hidden = jobs.length !== 0;

  for (const job of jobs) {
    list.append(createJobCard(job, "available"));
  }
}

// Display saved jobs
function renderSavedJobs() {
  savedList.replaceChildren();

  savedCount.textContent = `${savedJobs.length} saved`;
  savedEmpty.hidden = savedJobs.length !== 0;

  for (const job of savedJobs) {
    savedList.append(createJobCard(job, "saved"));
  }
}

// Render both lists
function render() {
  renderJobs();
  renderSavedJobs();
}

// Save a job
async function saveJob(jobId, button) {
  button.disabled = true;
  button.textContent = "Saving...";

  try {
    savedJobs = await apiRequest("/api/saved", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ jobId })
    });

    render();

    const job = jobs.find((item) => item.id === jobId);
    showStatus(`${job?.title || "Job"} saved successfully.`);
  } catch (error) {
    button.disabled = false;
    button.textContent = "Save";
    showStatus(error.message, true);
  }
}

// Remove a saved job
async function removeJob(jobId, button) {
  button.disabled = true;
  button.textContent = "Removing...";

  try {
    savedJobs = await apiRequest(
      `/api/saved/${encodeURIComponent(jobId)}`,
      { method: "DELETE" }
    );

    render();

    showStatus("Job removed from saved jobs.");
  } catch (error) {
    button.disabled = false;
    button.textContent = "Remove";
    showStatus(error.message, true);
  }
}

// Load available jobs
let searchRequest = 0;

async function loadJobs(query = "") {
  const currentRequest = ++searchRequest;

  try {
    const result = await apiRequest(
      `/api/jobs?q=${encodeURIComponent(query)}`
    );

    // Ignore outdated search responses
    if (currentRequest !== searchRequest) return;

    jobs = result;
    renderJobs();
  } catch (error) {
    if (currentRequest === searchRequest) {
      showStatus(error.message, true);
    }
  }
}

// Handle search
search.addEventListener("input", () => {
  loadJobs(search.value);
});

// Initial application load
async function init() {
  showStatus("Loading jobs...");

  try {
    const [availableJobs, saved] = await Promise.all([
      apiRequest("/api/jobs"),
      apiRequest("/api/saved")
    ]);

    jobs = availableJobs;
    savedJobs = saved;

    render();
    showStatus("");
  } catch (error) {
    showStatus(error.message, true);
  }
}

init();
