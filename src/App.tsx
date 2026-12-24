import {BrowserRouter, Route, Routes} from 'react-router-dom';
import {ApiConfigProvider} from './context/ApiConfigContext';
import {ToastProvider} from './context/ToastContext';
import {AppShell} from './components/AppShell';
import {CreateTaskPage} from './pages/CreateTaskPage';
import {EditTaskPage} from './pages/EditTaskPage';
import {NotFoundPage} from './pages/NotFoundPage';
import {SettingsPage} from './pages/SettingsPage';
import {TaskDetailPage} from './pages/TaskDetailPage';
import {TaskListPage} from './pages/TaskListPage';

export default function App() {
  return (
    <BrowserRouter>
      <ApiConfigProvider>
        <ToastProvider>
          <AppShell>
            <Routes>
              <Route path="/" element={<TaskListPage />} />
              <Route path="/tasks/new" element={<CreateTaskPage />} />
              <Route path="/tasks/:id" element={<TaskDetailPage />} />
              <Route path="/tasks/:id/edit" element={<EditTaskPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </AppShell>
        </ToastProvider>
      </ApiConfigProvider>
    </BrowserRouter>
  );
}
