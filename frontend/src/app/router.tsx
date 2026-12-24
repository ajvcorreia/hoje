import { createBrowserRouter, type RouteObject } from 'react-router';
import { Suspense, type ReactNode } from 'react';
import { CalendarPage } from '../features/calendar/CalendarPage';
import { lazyWithReload } from '../lib/lazyWithReload';
import { AppShell } from './AppShell';
import { RequireAuth } from './RequireAuth';

// Only the calendar is in the first download; these pages are fetched when first opened.
const LoginPage = lazyWithReload(
  async () => (await import('../features/auth/LoginPage')).LoginPage,
);
const SetupPage = lazyWithReload(
  async () => (await import('../features/auth/SetupPage')).SetupPage,
);
const ForgotPage = lazyWithReload(
  async () => (await import('../features/auth/ForgotPage')).ForgotPage,
);
const ResetPage = lazyWithReload(
  async () => (await import('../features/auth/ResetPage')).ResetPage,
);
const SettingsPage = lazyWithReload(
  async () => (await import('../features/settings/SettingsPage')).SettingsPage,
);

const page = (element: ReactNode) => (
  <Suspense
    fallback={
      <p role="status" className="p-4 text-sm text-text-muted">
        Loading...
      </p>
    }
  >
    {element}
  </Suspense>
);

export const routes: RouteObject[] = [
  { path: '/login', element: page(<LoginPage />) },
  { path: '/setup', element: page(<SetupPage />) },
  { path: '/forgot', element: page(<ForgotPage />) },
  { path: '/reset', element: page(<ResetPage />) },
  {
    element: <RequireAuth />,
    children: [
      {
        path: '/',
        element: <AppShell />,
        children: [
          { index: true, element: <CalendarPage /> },
          { path: 'settings', element: page(<SettingsPage />) },
        ],
      },
    ],
  },
];

export const createRouter = () => createBrowserRouter(routes);
