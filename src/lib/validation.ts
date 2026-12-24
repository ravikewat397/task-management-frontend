import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../types/task';
import type {
  TaskCategory,
  TaskInput,
  TaskPriority,
  TaskStatus,
} from '../types/task';

export interface TaskFormValues {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: TaskCategory;
  assignee: string;
  dueDate: string;
  estimatedHours: string;
}

export type TaskFormErrors = Partial<Record<keyof TaskFormValues, string>>;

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

export function validateTaskField<K extends keyof TaskFormValues>(
  field: K,
  value: TaskFormValues[K],
): string | undefined {
  switch (field) {
    case 'title': {
      const trimmed = value.trim();
      if (!trimmed) return 'Title is required.';
      if (trimmed.length < 3) return 'Title must be at least 3 characters.';
      if (trimmed.length > 120) return 'Title must be 120 characters or fewer.';
      return undefined;
    }
    case 'description': {
      const trimmed = value.trim();
      if (!trimmed) return 'Description is required.';
      if (trimmed.length < 10) {
        return 'Description must be at least 10 characters.';
      }
      if (trimmed.length > 1000) {
        return 'Description must be 1,000 characters or fewer.';
      }
      return undefined;
    }
    case 'status': {
      if (!(TASK_STATUSES as readonly string[]).includes(value)) {
        return 'Select a valid status.';
      }
      return undefined;
    }
    case 'priority': {
      if (!(TASK_PRIORITIES as readonly string[]).includes(value)) {
        return 'Select a valid priority.';
      }
      return undefined;
    }
    case 'category': {
      if (!(TASK_CATEGORIES as readonly string[]).includes(value)) {
        return 'Select a valid category.';
      }
      return undefined;
    }
    case 'assignee': {
      const trimmed = value.trim();
      if (!trimmed) return 'Assignee is required.';
      if (trimmed.length < 2) {
        return 'Assignee name must be at least 2 characters.';
      }
      if (trimmed.length > 80) {
        return 'Assignee name must be 80 characters or fewer.';
      }
      return undefined;
    }
    case 'dueDate': {
      const trimmed = value.trim();
      if (!trimmed) return 'Due date is required.';
      if (!isValidIsoDate(trimmed)) {
        return 'Enter a valid date (YYYY-MM-DD).';
      }
      return undefined;
    }
    case 'estimatedHours': {
      const trimmed = value.trim();
      if (!trimmed) return undefined;
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num <= 0 || num > 500) {
        return 'Enter hours between 0.5 and 500, or leave blank.';
      }
      return undefined;
    }
    default:
      return undefined;
  }
}

export function validateTaskForm(values: TaskFormValues): TaskFormErrors {
  const errors: TaskFormErrors = {};
  (Object.keys(values) as Array<keyof TaskFormValues>).forEach((key) => {
    const message = validateTaskField(key, values[key]);
    if (message) {
      errors[key] = message;
    }
  });
  return errors;
}

export function toTaskInput(values: TaskFormValues): TaskInput {
  const hoursRaw = values.estimatedHours.trim();
  return {
    title: values.title.trim(),
    description: values.description.trim(),
    status: values.status,
    priority: values.priority,
    category: values.category,
    assignee: values.assignee.trim(),
    dueDate: values.dueDate.trim(),
    estimatedHours: hoursRaw ? Math.round(Number(hoursRaw) * 10) / 10 : null,
  };
}
