import { Navigate, RouterProvider, createBrowserRouter, useLocation } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { Loading } from '../components/ui/States';
import { useAuth } from '../context/AuthContext';
import { AuthPage } from '../pages/Auth/AuthPage';
import { DashboardPage } from '../pages/Dashboard/DashboardPage';
import { EntityPage } from '../pages/Entity/EntityPage';
import { NoteDetailPage } from '../pages/NoteDetail/NoteDetailPage';
import { NoteEditorPage } from '../pages/NoteEditor/NoteEditorPage';
import { SettingsPage } from '../pages/Settings/SettingsPage';
import { TrashPage } from '../pages/Trash/TrashPage';
import { RouteErrorPage } from '../pages/Error/RouteErrorPage';

function Protected() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  return user ? (
    <AppLayout />
  ) : (
    <Navigate to="/login" replace state={{ from: location.pathname }} />
  );
}

const router = createBrowserRouter([
  { path: '/login', element: <AuthPage mode="login" />, errorElement: <RouteErrorPage /> },
  { path: '/register', element: <AuthPage mode="register" />, errorElement: <RouteErrorPage /> },
  {
    element: <Protected />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/pinned', element: <DashboardPage /> },
      { path: '/recent', element: <DashboardPage /> },
      { path: '/notes/new', element: <NoteEditorPage /> },
      { path: '/notes/:id', element: <NoteDetailPage /> },
      { path: '/notes/:id/edit', element: <NoteEditorPage /> },
      { path: '/categories', element: <EntityPage type="categories" /> },
      { path: '/tags', element: <EntityPage type="tags" /> },
      { path: '/trash', element: <TrashPage /> },
      { path: '/settings', element: <SettingsPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
