import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type {NextFunction, Request, Response} from 'express';
import dotenv from 'dotenv';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'tasks.json');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

const VALID_STATUSES = new Set(['open', 'in_progress', 'review', 'done']);
const VALID_PRIORITIES = new Set(['low', 'medium', 'high', 'urgent']);
const VALID_CATEGORIES = new Set([
  'Engineering',
  'Design',
  'Operations',
  'Documentation',
]);
const PRIORITY_WEIGHT = new Map<string, number>([
  ['urgent', 4],
  ['high', 3],
  ['medium', 2],
  ['low', 1],
]);

type TaskStatus = 'open' | 'in_progress' | 'review' | 'done';
type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
type TaskCategory = 'Engineering' | 'Design' | 'Operations' | 'Documentation';

interface TaskRecord {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: TaskCategory;
  assignee: string;
  dueDate: string;
  estimatedHours: number | null;
  createdAt: string;
  updatedAt: string;
}

const INITIAL_TASKS: TaskRecord[] = [
  {
    id: 'WL-101',
    title: 'Add pagination support to GET /api/tasks',
    description:
      'Support limit and offset query parameters on the list endpoint while keeping total count and status breakdown accurate for client filtering views.',
    status: 'done',
    priority: 'high',
    category: 'Engineering',
    assignee: 'Maya Patel',
    dueDate: '2026-12-20',
    estimatedHours: 4,
    createdAt: '2026-12-10T09:15:00.000Z',
    updatedAt: '2026-12-19T16:40:00.000Z',
  },
  {
    id: 'WL-102',
    title: 'Audit mobile table overflow on narrow viewports',
    description:
      'Verify the task list transitions smoothly to stacked cards below 768px with minimum 44px touch targets for status filters and row actions.',
    status: 'in_progress',
    priority: 'high',
    category: 'Design',
    assignee: 'Daniel Cho',
    dueDate: '2026-12-26',
    estimatedHours: 3.5,
    createdAt: '2026-12-14T11:00:00.000Z',
    updatedAt: '2026-12-23T14:22:00.000Z',
  },
  {
    id: 'WL-103',
    title: 'Document REST error schema in README',
    description:
      'List all HTTP status codes returned by the Express backend along with example 400 validation payloads so frontend contributors can map field errors consistently.',
    status: 'review',
    priority: 'medium',
    category: 'Documentation',
    assignee: 'Nadia Benali',
    dueDate: '2026-12-27',
    estimatedHours: 2,
    createdAt: '2026-12-15T08:30:00.000Z',
    updatedAt: '2026-12-23T09:12:00.000Z',
  },
  {
    id: 'WL-104',
    title: 'Handle request timeouts cleanly in fetch client',
    description:
      'Ensure the shared API wrapper aborts hanging requests after 10 seconds using AbortController and surfaces a retryable error message instead of an endless spinner.',
    status: 'in_progress',
    priority: 'urgent',
    category: 'Engineering',
    assignee: 'Liam OConnor',
    dueDate: '2026-12-25',
    estimatedHours: 3,
    createdAt: '2026-12-16T13:45:00.000Z',
    updatedAt: '2026-12-24T00:10:00.000Z',
  },
  {
    id: 'WL-105',
    title: 'Configure automated backups for data store',
    description:
      'Schedule a nightly snapshot of the task repository file into a dated archive directory and retain the last 14 snapshots for quick rollback.',
    status: 'open',
    priority: 'medium',
    category: 'Operations',
    assignee: 'Sofia Morales',
    dueDate: '2026-12-30',
    estimatedHours: 5,
    createdAt: '2026-12-18T10:20:00.000Z',
    updatedAt: '2026-12-21T17:05:00.000Z',
  },
  {
    id: 'WL-106',
    title: 'Refine empty state copy for filtered searches',
    description:
      'Distinguish clearly between a brand-new workspace with zero tasks and a search query that returned no matches, offering a single-click Reset Filters button.',
    status: 'review',
    priority: 'low',
    category: 'Design',
    assignee: 'Daniel Cho',
    dueDate: '2026-12-29',
    estimatedHours: 1.5,
    createdAt: '2026-12-19T15:00:00.000Z',
    updatedAt: '2026-12-22T18:30:00.000Z',
  },
  {
    id: 'WL-107',
    title: 'Validate ISO date fields on task creation',
    description:
      'Reject malformed or impossible calendar dates such as 2026-02-31 on both the client form validator and the server POST and PUT endpoints.',
    status: 'open',
    priority: 'high',
    category: 'Engineering',
    assignee: 'Maya Patel',
    dueDate: '2026-12-28',
    estimatedHours: 2.5,
    createdAt: '2026-12-20T09:00:00.000Z',
    updatedAt: '2026-12-20T09:00:00.000Z',
  },
  {
    id: 'WL-108',
    title: 'Prepare handoff checklist for external API testing',
    description:
      'Write down step-by-step instructions for pointing the React frontend at a local WA-2 backend and confirming CORS headers and offline failure states.',
    status: 'done',
    priority: 'low',
    category: 'Documentation',
    assignee: 'Nadia Benali',
    dueDate: '2026-12-22',
    estimatedHours: 1,
    createdAt: '2026-12-12T12:15:00.000Z',
    updatedAt: '2026-12-22T11:45:00.000Z',
  },
];

function ensureDataFile(): void {
  if (!DATA_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid data file path.');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  if (!fs.existsSync(DATA_FILE)) {
    writeTasks(INITIAL_TASKS);
  }
}

function readTasks(): TaskRecord[] {
  ensureDataFile();
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error('Task store format is invalid.');
  }
  return parsed as TaskRecord[];
}

function writeTasks(tasks: TaskRecord[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  const tmpFile = path.resolve(
    DATA_DIR,
    `.tasks.${crypto.randomUUID()}.tmp`,
  );
  if (!tmpFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temporary file path.');
  }
  fs.writeFileSync(tmpFile, JSON.stringify(tasks, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [yStr, mStr, dStr] = value.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function generateNextId(existing: TaskRecord[]): string {
  const existingIds = new Set(existing.map((item) => item.id));
  let maxNumber = 100;
  for (const item of existing) {
    const match = /^WL-(\d+)$/.exec(item.id);
    if (match) {
      const num = Number(match[1]);
      if (num > maxNumber) {
        maxNumber = num;
      }
    }
  }
  let candidate = `WL-${maxNumber + 1}`;
  while (existingIds.has(candidate)) {
    candidate = `WL-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  }
  return candidate;
}

function validateTaskPayload(
  body: unknown,
  partial: boolean,
): {
  data: Partial<Omit<TaskRecord, 'id' | 'createdAt' | 'updatedAt'>>;
  fields: Record<string, string>;
} {
  const fields: Record<string, string> = {};
  const data: Partial<Omit<TaskRecord, 'id' | 'createdAt' | 'updatedAt'>> = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {data, fields: {_form: 'Request body must be a JSON object.'}};
  }

  const input = body as Record<string, unknown>;

  if (!partial || 'title' in input) {
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    if (title.length === 0) {
      fields.title = 'Title is required.';
    } else if (title.length < 3) {
      fields.title = 'Title must be at least 3 characters.';
    } else if (title.length > 120) {
      fields.title = 'Title must be 120 characters or fewer.';
    } else {
      data.title = title;
    }
  }

  if (!partial || 'description' in input) {
    const description =
      typeof input.description === 'string' ? input.description.trim() : '';
    if (description.length === 0) {
      fields.description = 'Description is required.';
    } else if (description.length < 10) {
      fields.description = 'Description must be at least 10 characters.';
    } else if (description.length > 1000) {
      fields.description = 'Description must be 1,000 characters or fewer.';
    } else {
      data.description = description;
    }
  }

  if (!partial || 'status' in input) {
    const status = typeof input.status === 'string' ? input.status : '';
    if (!VALID_STATUSES.has(status)) {
      fields.status = 'Status must be open, in_progress, review, or done.';
    } else {
      data.status = status as TaskStatus;
    }
  }

  if (!partial || 'priority' in input) {
    const priority = typeof input.priority === 'string' ? input.priority : '';
    if (!VALID_PRIORITIES.has(priority)) {
      fields.priority = 'Priority must be low, medium, high, or urgent.';
    } else {
      data.priority = priority as TaskPriority;
    }
  }

  if (!partial || 'category' in input) {
    const category = typeof input.category === 'string' ? input.category : '';
    if (!VALID_CATEGORIES.has(category)) {
      fields.category =
        'Category must be Engineering, Design, Operations, or Documentation.';
    } else {
      data.category = category as TaskCategory;
    }
  }

  if (!partial || 'assignee' in input) {
    const assignee =
      typeof input.assignee === 'string' ? input.assignee.trim() : '';
    if (assignee.length === 0) {
      fields.assignee = 'Assignee is required.';
    } else if (assignee.length < 2) {
      fields.assignee = 'Assignee name must be at least 2 characters.';
    } else if (assignee.length > 80) {
      fields.assignee = 'Assignee name must be 80 characters or fewer.';
    } else {
      data.assignee = assignee;
    }
  }

  if (!partial || 'dueDate' in input) {
    const dueDate =
      typeof input.dueDate === 'string' ? input.dueDate.trim() : '';
    if (dueDate.length === 0) {
      fields.dueDate = 'Due date is required.';
    } else if (!isValidIsoDate(dueDate)) {
      fields.dueDate = 'Due date must be a valid date (YYYY-MM-DD).';
    } else {
      data.dueDate = dueDate;
    }
  }

  if (!partial || 'estimatedHours' in input) {
    const rawHours = input.estimatedHours;
    if (rawHours === null || rawHours === undefined || rawHours === '') {
      data.estimatedHours = null;
    } else if (typeof rawHours === 'number' && Number.isFinite(rawHours)) {
      if (rawHours <= 0 || rawHours > 500) {
        fields.estimatedHours = 'Estimated hours must be between 0.5 and 500.';
      } else {
        data.estimatedHours = Math.round(rawHours * 10) / 10;
      }
    } else {
      fields.estimatedHours = 'Estimated hours must be a valid number.';
    }
  }

  if (partial && Object.keys(data).length === 0 && Object.keys(fields).length === 0) {
    fields._form = 'Provide at least one editable field to update.';
  }

  return {data, fields};
}

function isValidTaskId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,64}$/.test(id);
}

function computeCounts(tasks: TaskRecord[]) {
  const counts = {
    open: 0,
    in_progress: 0,
    review: 0,
    done: 0,
  };
  for (const task of tasks) {
    if (task.status === 'open') counts.open += 1;
    else if (task.status === 'in_progress') counts.in_progress += 1;
    else if (task.status === 'review') counts.review += 1;
    else if (task.status === 'done') counts.done += 1;
  }
  return counts;
}

async function startServer(): Promise<void> {
  ensureDataFile();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit: '100kb'}));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    try {
      const tasks = readTasks();
      res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        taskCount: tasks.length,
        storage: 'data/tasks.json',
      });
    } catch {
      res.status(500).json({error: 'Unable to read task storage.'});
    }
  });

  app.get('/api/tasks', (req: Request, res: Response) => {
    try {
      const allTasks = readTasks();
      const counts = computeCounts(allTasks);

      const search =
        typeof req.query.search === 'string'
          ? req.query.search.trim().toLowerCase()
          : '';
      const status =
        typeof req.query.status === 'string' ? req.query.status : 'all';
      const priority =
        typeof req.query.priority === 'string' ? req.query.priority : 'all';
      const category =
        typeof req.query.category === 'string' ? req.query.category : 'all';
      const sort =
        typeof req.query.sort === 'string' ? req.query.sort : 'updated_desc';

      let filtered = allTasks.filter((task) => {
        if (status !== 'all' && VALID_STATUSES.has(status) && task.status !== status) {
          return false;
        }
        if (
          priority !== 'all' &&
          VALID_PRIORITIES.has(priority) &&
          task.priority !== priority
        ) {
          return false;
        }
        if (
          category !== 'all' &&
          VALID_CATEGORIES.has(category) &&
          task.category !== category
        ) {
          return false;
        }
        if (search) {
          const haystack = `${task.id} ${task.title} ${task.description} ${task.assignee} ${task.category}`.toLowerCase();
          if (!haystack.includes(search)) {
            return false;
          }
        }
        return true;
      });

      filtered = [...filtered].sort((a, b) => {
        if (sort === 'due_asc') {
          return a.dueDate.localeCompare(b.dueDate);
        }
        if (sort === 'priority_desc') {
          const diff =
            (PRIORITY_WEIGHT.get(b.priority) ?? 0) -
            (PRIORITY_WEIGHT.get(a.priority) ?? 0);
          return diff !== 0 ? diff : a.dueDate.localeCompare(b.dueDate);
        }
        if (sort === 'title_asc') {
          return a.title.localeCompare(b.title);
        }
        return b.updatedAt.localeCompare(a.updatedAt);
      });

      res.json({
        tasks: filtered,
        total: filtered.length,
        allTotal: allTasks.length,
        counts,
      });
    } catch {
      res.status(500).json({error: 'Failed to load tasks from storage.'});
    }
  });

  app.get('/api/tasks/:id', (req: Request, res: Response) => {
    const id = req.params.id ?? '';
    if (!isValidTaskId(id)) {
      res.status(400).json({error: 'Invalid task ID format.'});
      return;
    }
    try {
      const tasks = readTasks();
      const found = tasks.find((item) => item.id === id);
      if (!found) {
        res.status(404).json({error: `Task "${id}" was not found.`});
        return;
      }
      res.json(found);
    } catch {
      res.status(500).json({error: 'Failed to read task from storage.'});
    }
  });

  app.post('/api/tasks', (req: Request, res: Response) => {
    const {data, fields} = validateTaskPayload(req.body, false);
    if (Object.keys(fields).length > 0) {
      res.status(400).json({
        error: 'Validation failed. Please review the highlighted fields.',
        fields,
      });
      return;
    }
    try {
      const tasks = readTasks();
      const now = new Date().toISOString();
      const newTask: TaskRecord = {
        id: generateNextId(tasks),
        title: data.title!,
        description: data.description!,
        status: data.status!,
        priority: data.priority!,
        category: data.category!,
        assignee: data.assignee!,
        dueDate: data.dueDate!,
        estimatedHours: data.estimatedHours ?? null,
        createdAt: now,
        updatedAt: now,
      };
      tasks.unshift(newTask);
      writeTasks(tasks);
      res.status(201).json(newTask);
    } catch {
      res.status(500).json({error: 'Failed to save task to storage.'});
    }
  });

  app.put('/api/tasks/:id', (req: Request, res: Response) => {
    const id = req.params.id ?? '';
    if (!isValidTaskId(id)) {
      res.status(400).json({error: 'Invalid task ID format.'});
      return;
    }
    const {data, fields} = validateTaskPayload(req.body, false);
    if (Object.keys(fields).length > 0) {
      res.status(400).json({
        error: 'Validation failed. Please review the highlighted fields.',
        fields,
      });
      return;
    }
    try {
      const tasks = readTasks();
      const index = tasks.findIndex((item) => item.id === id);
      if (index === -1) {
        res.status(404).json({error: `Task "${id}" was not found.`});
        return;
      }
      const existing = tasks[index];
      const updated: TaskRecord = {
        ...existing,
        title: data.title!,
        description: data.description!,
        status: data.status!,
        priority: data.priority!,
        category: data.category!,
        assignee: data.assignee!,
        dueDate: data.dueDate!,
        estimatedHours: data.estimatedHours ?? null,
        updatedAt: new Date().toISOString(),
      };
      tasks[index] = updated;
      writeTasks(tasks);
      res.json(updated);
    } catch {
      res.status(500).json({error: 'Failed to update task in storage.'});
    }
  });

  app.patch('/api/tasks/:id', (req: Request, res: Response) => {
    const id = req.params.id ?? '';
    if (!isValidTaskId(id)) {
      res.status(400).json({error: 'Invalid task ID format.'});
      return;
    }
    const {data, fields} = validateTaskPayload(req.body, true);
    if (Object.keys(fields).length > 0) {
      res.status(400).json({
        error: 'Validation failed. Please review the highlighted fields.',
        fields,
      });
      return;
    }
    try {
      const tasks = readTasks();
      const index = tasks.findIndex((item) => item.id === id);
      if (index === -1) {
        res.status(404).json({error: `Task "${id}" was not found.`});
        return;
      }
      const existing = tasks[index];
      const updated: TaskRecord = {
        ...existing,
        ...data,
        updatedAt: new Date().toISOString(),
      };
      tasks[index] = updated;
      writeTasks(tasks);
      res.json(updated);
    } catch {
      res.status(500).json({error: 'Failed to update task in storage.'});
    }
  });

  app.delete('/api/tasks/:id', (req: Request, res: Response) => {
    const id = req.params.id ?? '';
    if (!isValidTaskId(id)) {
      res.status(400).json({error: 'Invalid task ID format.'});
      return;
    }
    try {
      const tasks = readTasks();
      const index = tasks.findIndex((item) => item.id === id);
      if (index === -1) {
        res.status(404).json({error: `Task "${id}" was not found.`});
        return;
      }
      tasks.splice(index, 1);
      writeTasks(tasks);
      res.json({deleted: true, id});
    } catch {
      res.status(500).json({error: 'Failed to delete task from storage.'});
    }
  });

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({error: 'API endpoint not found.'});
  });

  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      if (
        err &&
        typeof err === 'object' &&
        'type' in err &&
        err.type === 'entity.parse.failed'
      ) {
        res.status(400).json({error: 'Malformed JSON request body.'});
        return;
      }
      res.status(500).json({error: 'Internal server error.'});
    },
  );

  if (process.env.NODE_ENV !== 'production') {
    const {createServer} = await import('vite');
    const vite = await createServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Worklog server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err: unknown) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
