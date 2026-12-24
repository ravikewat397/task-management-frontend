import {useState} from 'react';
import type {FormEvent} from 'react';
import {AlertCircle, Loader2} from 'lucide-react';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../types/task';
import type {TaskInput} from '../types/task';
import {ApiError, getErrorMessage} from '../lib/apiClient';
import {
  toTaskInput,
  validateTaskField,
  validateTaskForm,
} from '../lib/validation';
import type {TaskFormErrors, TaskFormValues} from '../lib/validation';

interface TaskFormProps {
  initialValues: TaskFormValues;
  submitLabel: string;
  submittingLabel: string;
  onSubmit: (input: TaskInput) => Promise<void>;
  onCancel: () => void;
}

export function TaskForm({
  initialValues,
  submitLabel,
  submittingLabel,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const [values, setValues] = useState<TaskFormValues>(initialValues);
  const [errors, setErrors] = useState<TaskFormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof TaskFormValues, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleChange = <K extends keyof TaskFormValues>(
    field: K,
    nextValue: TaskFormValues[K],
  ) => {
    setValues((prev) => ({...prev, [field]: nextValue}));
    setSubmitError(null);
    if (touched[field]) {
      const msg = validateTaskField(field, nextValue);
      setErrors((prev) => {
        const next = {...prev};
        if (msg) next[field] = msg;
        else delete next[field];
        return next;
      });
    }
  };

  const handleBlur = <K extends keyof TaskFormValues>(field: K) => {
    setTouched((prev) => ({...prev, [field]: true}));
    const msg = validateTaskField(field, values[field]);
    setErrors((prev) => {
      const next = {...prev};
      if (msg) next[field] = msg;
      else delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const nextErrors = validateTaskForm(values);
    setErrors(nextErrors);
    setTouched({
      title: true,
      description: true,
      status: true,
      priority: true,
      category: true,
      assignee: true,
      dueDate: true,
      estimatedHours: true,
    });

    const firstInvalid = (Object.keys(nextErrors) as Array<keyof TaskFormValues>)[0];
    if (firstInvalid) {
      const el = document.getElementById(`task-${firstInvalid}`);
      el?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(toTaskInput(values));
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length > 0) {
        const mapped: TaskFormErrors = {};
        (Object.keys(values) as Array<keyof TaskFormValues>).forEach((key) => {
          if (err.fields[key]) {
            mapped[key] = err.fields[key];
          }
        });
        setErrors(mapped);
      }
      setSubmitError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const inputBase =
    'mt-1.5 block w-full min-h-[42px] rounded-md border bg-surface px-3 py-2 text-sm text-ink-primary placeholder:text-ink-muted transition-colors focus:outline-none focus:ring-2 focus:ring-accent/20';

  const fieldBorder = (hasError: boolean) =>
    hasError
      ? 'border-status-danger focus:border-status-danger'
      : 'border-border-subtle hover:border-border-strong focus:border-accent';

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-lg border border-border-subtle bg-surface"
    >
      <div className="space-y-6 p-5 sm:p-8">
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-status-danger"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{submitError}</span>
          </div>
        )}

        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="task-title"
              className="text-sm font-medium text-ink-primary"
            >
              Title <span className="text-status-danger">*</span>
            </label>
            <span className="font-mono text-xs text-ink-muted tabular-nums">
              {values.title.trim().length}/120
            </span>
          </div>
          <input
            id="task-title"
            name="title"
            type="text"
            maxLength={120}
            value={values.title}
            onChange={(e) => handleChange('title', e.target.value)}
            onBlur={() => handleBlur('title')}
            placeholder="Summarize the work clearly"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'task-title-error' : undefined}
            className={`${inputBase} ${fieldBorder(Boolean(errors.title))}`}
          />
          {errors.title && (
            <p
              id="task-title-error"
              className="mt-1.5 text-xs font-medium text-status-danger"
            >
              {errors.title}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="task-description"
              className="text-sm font-medium text-ink-primary"
            >
              Description <span className="text-status-danger">*</span>
            </label>
            <span className="font-mono text-xs text-ink-muted tabular-nums">
              {values.description.trim().length}/1000
            </span>
          </div>
          <textarea
            id="task-description"
            name="description"
            rows={4}
            maxLength={1000}
            value={values.description}
            onChange={(e) => handleChange('description', e.target.value)}
            onBlur={() => handleBlur('description')}
            placeholder="Outline acceptance criteria, scope, or links to related changes"
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? 'task-description-error' : undefined
            }
            className={`${inputBase} min-h-[112px] resize-y ${fieldBorder(
              Boolean(errors.description),
            )}`}
          />
          {errors.description && (
            <p
              id="task-description-error"
              className="mt-1.5 text-xs font-medium text-status-danger"
            >
              {errors.description}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div>
            <label
              htmlFor="task-status"
              className="text-sm font-medium text-ink-primary"
            >
              Status
            </label>
            <select
              id="task-status"
              name="status"
              value={values.status}
              onChange={(e) =>
                handleChange('status', e.target.value as TaskFormValues['status'])
              }
              onBlur={() => handleBlur('status')}
              aria-invalid={Boolean(errors.status)}
              className={`${inputBase} ${fieldBorder(Boolean(errors.status))}`}
            >
              {TASK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
            {errors.status && (
              <p className="mt-1.5 text-xs font-medium text-status-danger">
                {errors.status}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-priority"
              className="text-sm font-medium text-ink-primary"
            >
              Priority
            </label>
            <select
              id="task-priority"
              name="priority"
              value={values.priority}
              onChange={(e) =>
                handleChange(
                  'priority',
                  e.target.value as TaskFormValues['priority'],
                )
              }
              onBlur={() => handleBlur('priority')}
              aria-invalid={Boolean(errors.priority)}
              className={`${inputBase} ${fieldBorder(Boolean(errors.priority))}`}
            >
              {TASK_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {PRIORITY_LABELS[priority]}
                </option>
              ))}
            </select>
            {errors.priority && (
              <p className="mt-1.5 text-xs font-medium text-status-danger">
                {errors.priority}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-category"
              className="text-sm font-medium text-ink-primary"
            >
              Category
            </label>
            <select
              id="task-category"
              name="category"
              value={values.category}
              onChange={(e) =>
                handleChange(
                  'category',
                  e.target.value as TaskFormValues['category'],
                )
              }
              onBlur={() => handleBlur('category')}
              aria-invalid={Boolean(errors.category)}
              className={`${inputBase} ${fieldBorder(Boolean(errors.category))}`}
            >
              {TASK_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="mt-1.5 text-xs font-medium text-status-danger">
                {errors.category}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div>
            <label
              htmlFor="task-assignee"
              className="text-sm font-medium text-ink-primary"
            >
              Assignee <span className="text-status-danger">*</span>
            </label>
            <input
              id="task-assignee"
              name="assignee"
              type="text"
              maxLength={80}
              value={values.assignee}
              onChange={(e) => handleChange('assignee', e.target.value)}
              onBlur={() => handleBlur('assignee')}
              placeholder="e.g. Maya Patel"
              aria-invalid={Boolean(errors.assignee)}
              aria-describedby={
                errors.assignee ? 'task-assignee-error' : undefined
              }
              className={`${inputBase} ${fieldBorder(Boolean(errors.assignee))}`}
            />
            {errors.assignee && (
              <p
                id="task-assignee-error"
                className="mt-1.5 text-xs font-medium text-status-danger"
              >
                {errors.assignee}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-dueDate"
              className="text-sm font-medium text-ink-primary"
            >
              Due date <span className="text-status-danger">*</span>
            </label>
            <input
              id="task-dueDate"
              name="dueDate"
              type="date"
              value={values.dueDate}
              onChange={(e) => handleChange('dueDate', e.target.value)}
              onBlur={() => handleBlur('dueDate')}
              aria-invalid={Boolean(errors.dueDate)}
              aria-describedby={
                errors.dueDate ? 'task-dueDate-error' : undefined
              }
              className={`${inputBase} tabular-nums ${fieldBorder(
                Boolean(errors.dueDate),
              )}`}
            />
            {errors.dueDate && (
              <p
                id="task-dueDate-error"
                className="mt-1.5 text-xs font-medium text-status-danger"
              >
                {errors.dueDate}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-estimatedHours"
              className="text-sm font-medium text-ink-primary"
            >
              Estimated hours
            </label>
            <input
              id="task-estimatedHours"
              name="estimatedHours"
              type="number"
              inputMode="decimal"
              step="0.5"
              min="0.5"
              max="500"
              value={values.estimatedHours}
              onChange={(e) => handleChange('estimatedHours', e.target.value)}
              onBlur={() => handleBlur('estimatedHours')}
              placeholder="Optional (e.g. 2.5)"
              aria-invalid={Boolean(errors.estimatedHours)}
              aria-describedby={
                errors.estimatedHours
                  ? 'task-estimatedHours-error'
                  : undefined
              }
              className={`${inputBase} tabular-nums ${fieldBorder(
                Boolean(errors.estimatedHours),
              )}`}
            />
            {errors.estimatedHours && (
              <p
                id="task-estimatedHours-error"
                className="mt-1.5 text-xs font-medium text-status-danger"
              >
                {errors.estimatedHours}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-border-subtle bg-canvas/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-8">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="inline-flex min-h-[42px] items-center justify-center rounded-md border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-ink-primary transition-colors hover:bg-surface-muted disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent whitespace-nowrap shrink-0"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md bg-accent px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent whitespace-nowrap shrink-0"
        >
          {submitting && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>{submitting ? submittingLabel : submitLabel}</span>
        </button>
      </div>
    </form>
  );
}
