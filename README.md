# Worklog — Responsive React REST API Client

Worklog is a responsive React + TypeScript frontend paired with an Express REST API (`server.ts`). It implements routing with React Router, a typed `fetch` API client, client-side and server-side form validation, loading skeletons, and graceful error handling when the backend is unavailable.

## Routes

- `/` — Task list with live search, status filter tabs, priority/category filters, sorting, summary counts, loading skeletons, empty states, and retryable error states.
- `/tasks/:id` — Task detail view with full description, metadata, quick status transitions (`PATCH`), edit link, and inline delete confirmation.
- `/tasks/new` — Create task form with real-time validation and character counters.
- `/tasks/:id/edit` — Edit task form pre-populated from the REST API with full validation.
- `/settings` — API connection settings where you can inspect or override the REST API base URL, run a live connection test, and view the expected endpoint contract.

## Running Locally

```bash
npm install
npm run dev
```

The app runs on `http://localhost:3000` with the built-in Express REST API mounted at `/api` and persisted to `data/tasks.json`.

### Production Build

```bash
npm run build
npm start
```

## Pointing at Your Own REST API (WA-2)

You can point Worklog at any compatible REST API in two ways:

1. **In-app Settings (`/settings`)**: Enter your API base URL (for example, `http://localhost:4000/api`) and click **Save & Test**. This overrides the endpoint in your browser via `localStorage` and can be reset at any time.
2. **Environment variable**: Set `VITE_API_BASE_URL` in `.env` before running `npm run dev` or `npm run build`.

Ensure your external backend enables CORS for your frontend origin and implements:

- `GET /health` — Returns `{ "status": "ok" }`
- `GET /tasks` — Optional query params: `search`, `status`, `priority`, `category`, `sort` (`updated_desc`, `due_asc`, `priority_desc`, `title_asc`). Returns `{ "tasks": Task[], "total": number, "counts": Record<TaskStatus, number> }`.
- `GET /tasks/:id` — Returns a single `Task` JSON object (or `404`).
- `POST /tasks` — Validates payload and returns `201` with the created `Task`.
- `PUT /tasks/:id` — Replaces editable fields and returns the updated `Task`.
- `PATCH /tasks/:id` — Partially updates fields (e.g., `{ "status": "done" }`) and returns the updated `Task`.
- `DELETE /tasks/:id` — Deletes the task and returns `204` or `{ "deleted": true }`.

Validation failures should return HTTP `400` with `{ "error": "Message", "fields": { "fieldName": "Reason" } }`.

## Testing Error & Offline States

Open `/settings`, point the API base URL at an unreachable address (such as `http://127.0.0.1:5999/api`), or stop the backend server, then navigate to `/` or `/tasks/:id`. The interface displays a clear error state with a **Retry** button and a link back to **API Settings** rather than failing silently.
