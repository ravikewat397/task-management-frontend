import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  Minus,
} from 'lucide-react';
import {PRIORITY_LABELS, STATUS_LABELS} from '../types/task';
import type {TaskPriority, TaskStatus} from '../types/task';

export function StatusText({status}: {status: TaskStatus}) {
  const label = STATUS_LABELS[status];
  if (status === 'done') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-status-done whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === 'review') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-status-review whitespace-nowrap">
        <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === 'in_progress') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-accent whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary whitespace-nowrap">
      <Circle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function PriorityText({priority}: {priority: TaskPriority}) {
  const label = PRIORITY_LABELS[priority];
  if (priority === 'urgent') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-status-danger whitespace-nowrap">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (priority === 'high') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-status-review whitespace-nowrap">
        <ArrowUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (priority === 'medium') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-ink-secondary whitespace-nowrap">
        <Minus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-ink-muted whitespace-nowrap">
      <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
