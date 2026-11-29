
## Saved Jobs Feature

### What I built

Added a saved-jobs feature to the job board.

Users can:
- Save jobs from the available jobs list.
- View saved jobs in a separate section.
- Remove jobs from their saved list.
- Keep saved jobs after refreshing or restarting the application.

### API Endpoints

- POST /api/saved — Save a job.
- GET /api/saved — Retrieve saved jobs.
- DELETE /api/saved/:jobId — Remove a saved job.

Saved job IDs are stored in a separate saved.json file.
Duplicate job IDs are prevented, and unknown job IDs return a clear error.

### How to run

Requires Node.js 20 or newer.

Start the application:

    npm start

Open http://localhost:3000

Run the tests:

    npm test

### Technical decision

I used a JSON file instead of a database because the assignment only requires simple persistent storage. This avoids additional dependencies and keeps the implementation easy to understand.

### What I would do next

I would add user accounts so each user can maintain their own saved jobs, improve accessibility, and add more automated tests for error handling and concurrent file updates.

### Tools used

AI assistance (Chat GPT) was used for parts of the saved-jobs implementation and test development. I reviewed, integrated, tested, and refined the code.
