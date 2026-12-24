export const TASK_STATUSES = ['open', 'in_progress', 'review', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_CATEGORIES = [
  'Engineering',
  'Design',
  'Operations',
  'Documentation',
] as const;
export type TaskCategory = (typeof TASK_CATEGORIES)[number];

export const TASK_SORTS = [
  'updated_desc',
  'due_asc',
  'priority_desc',
  'title_asc',
] as const;
export type TaskSort = (typeof TASK_SORTS)[number];

export interface Task {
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

export interface TaskInput {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: TaskCategory;
  assignee: string;
  dueDate: string;
  estimatedHours: number | null;
}

export interface TaskCounts {
  open: number;
  in_progress: number;
  review: number;
  done: number;
}

export interface TaskListResponse {
  tasks: Task[];
  total: number;
  allTotal: number;
  counts: TaskCounts;
}

export interface TaskListQuery {
  search?: string;
  status?: TaskStatus | 'all';
  priority?: TaskPriority | 'all';
  category?: TaskCategory | 'all';
  sort?: TaskSort;
}

export interface HealthResponse {
  status: 'ok';
  timestamp: string;
  taskCount: number;
  storage?: string;
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  open: 'Open',
  in_progress: 'In progress',
  review: 'In review',
  done: 'Done',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

export const SORT_LABELS: Record<TaskSort, string> = {
  updated_desc: 'Recently updated',
  due_asc: 'Due date (soonest)',
  priority_desc: 'Highest priority',
  title_asc: 'Title (A–Z)',
};
