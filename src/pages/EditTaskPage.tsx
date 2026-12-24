import {useEffect, useState} from 'react';
import {Link, useNavigate, useParams} from 'react-router-dom';
import {ArrowLeft} from 'lucide-react';
import {useApiConfig} from '../context/ApiConfigContext';
import {useToast} from '../context/ToastContext';
import {ApiError, getErrorMessage, isAbortError} from '../lib/apiClient';
import type {Task, TaskInput} from '../types/task';
import {ErrorState} from '../components/ErrorState';
import {LoadingSpinner} from '../components/LoadingSpinner';
import {TaskForm} from '../components/TaskForm';

export function EditTaskPage() {
  const {id = ''} = useParams<{id: string}>();
  const navigate = useNavigate();
  const {client} = useApiConfig();
  const {showToast} = useToast();

  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{message: string; notFound: boolean} | null>(
    null,
  );
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError(null);

    client
      .getTask(id, controller.signal)
      .then((result) => {
        if (!active) return;
        setTask(result);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || isAbortError(err)) return;
        const notFound = err instanceof ApiError && err.status === 404;
        setError({message: getErrorMessage(err), notFound});
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [client, id, reloadKey]);

  const handleUpdate = async (input: TaskInput) => {
    const updated = await client.updateTask(id, input);
    showToast(`Saved changes to ${updated.id}.`, 'success');
    navigate(`/tasks/${encodeURIComponent(updated.id)}`);
  };

  if (loading) {
    return <LoadingSpinner label="Loading task for editing…" />;
  }

  if (error || !task) {
    return (
      <div className="space-y-4">
        <Link
          to="/"
          className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-medium text-ink-secondary transition-colors hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-accent rounded"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to tasks</span>
        </Link>
        <ErrorState
          title={error?.notFound ? 'Task not found' : 'Could not load task'}
          message={error?.message ?? 'This task could not be retrieved.'}
          onRetry={error?.notFound ? undefined : () => setReloadKey((k) => k + 1)}
          showSettingsLink={!error?.notFound}
          backTo={{label: 'Return to task list', to: '/'}}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={`/tasks/${encodeURIComponent(task.id)}`}
          className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-medium text-ink-secondary transition-colors hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-accent rounded"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to {task.id}</span>
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-primary sm:text-[28px]">
          Edit {task.id}
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Changes are validated and sent with a PUT request to update the task.
        </p>
      </div>

      <TaskForm
        key={`${task.id}-${task.updatedAt}`}
        initialValues={{
          title: task.title,
          description: task.description,
          status: task.status,
          priority: task.priority,
          category: task.category,
          assignee: task.assignee,
          dueDate: task.dueDate,
          estimatedHours:
            task.estimatedHours === null ? '' : String(task.estimatedHours),
        }}
        submitLabel="Save changes"
        submittingLabel="Saving…"
        onSubmit={handleUpdate}
        onCancel={() => navigate(`/tasks/${encodeURIComponent(task.id)}`)}
      />
    </div>
  );
}
