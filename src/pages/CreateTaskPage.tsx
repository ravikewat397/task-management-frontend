import {Link, useNavigate} from 'react-router-dom';
import {ArrowLeft} from 'lucide-react';
import {useApiConfig} from '../context/ApiConfigContext';
import {useToast} from '../context/ToastContext';
import {getTodayPlusDaysIso} from '../lib/format';
import type {TaskInput} from '../types/task';
import {TaskForm} from '../components/TaskForm';

const INITIAL_VALUES = {
  title: '',
  description: '',
  status: 'open' as const,
  priority: 'medium' as const,
  category: 'Engineering' as const,
  assignee: '',
  dueDate: getTodayPlusDaysIso(7),
  estimatedHours: '',
};

export function CreateTaskPage() {
  const {client} = useApiConfig();
  const {showToast} = useToast();
  const navigate = useNavigate();

  const handleCreate = async (input: TaskInput) => {
    const created = await client.createTask(input);
    showToast(`Created task ${created.id}.`, 'success');
    navigate(`/tasks/${encodeURIComponent(created.id)}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/"
          className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-medium text-ink-secondary transition-colors hover:text-ink-primary focus-visible:outline-2 focus-visible:outline-accent rounded"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to tasks</span>
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-primary sm:text-[28px]">
          New task
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          All fields are validated before sending a POST request to your API.
        </p>
      </div>

      <TaskForm
        initialValues={INITIAL_VALUES}
        submitLabel="Create task"
        submittingLabel="Creating…"
        onSubmit={handleCreate}
        onCancel={() => navigate('/')}
      />
    </div>
  );
}
