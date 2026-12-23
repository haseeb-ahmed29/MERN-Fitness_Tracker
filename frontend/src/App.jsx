import ThemeSwitch from './components/ThemeSwitch';
import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Outlet, Link } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { Loading, ErrorMessage, Button } from './components/UI';
import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';
import LandingPage from './pages/LandingPage';
import { Login, Register, ForgotPassword, ResetPassword, SetPassword } from './pages/AuthPages';
const AdminPanel = lazy(() => import('./pages/admin/AdminPanel'));
const MemberWorkspace = lazy(() => import('./pages/admin/MemberWorkspace'));
const FirstPassword = lazy(() => import('./pages/FirstPassword'));
const DemoPage = lazy(() => import('./pages/DemoPage'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const DietGuide = lazy(() => import('./pages/DietGuide'));
const Training = lazy(() => import('./pages/Training'));
const Workouts = lazy(() => import('./pages/Workouts'));
const Meals = lazy(() => import('./pages/Meals'));
const Progress = lazy(() => import('./pages/Progress'));
const Settings = lazy(() => import('./pages/Settings'));
const Notifications = lazy(() => import('./pages/Notifications'));
function Protected() {
  const { user } = useAuth();
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
export default function App() {
  const { user, loading, error, refresh } = useAuth();
  if (loading)
    return (
      <div className="boot">
        <Loading />
      </div>
    );
  if (error)
    return (
      <div className="boot">
        <div className="card">
          <ThemeSwitch/><h1>Let’s reconnect.</h1>
          <ErrorMessage message={error} />
          <Button onClick={refresh}>Try again</Button>
        </div>
      </div>
    );
  if (user?.mustChangePassword) return (
    <Suspense fallback={<Loading />}><Routes><Route element={<AuthLayout />}>
      <Route path="/settings/password" element={<FirstPassword />} />
      <Route path="*" element={<Navigate to="/settings/password" replace />} />
    </Route></Routes></Suspense>
  );
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/demo" element={<DemoPage />} />
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/set-password" element={<SetPassword />} />
          <Route path="/setup-account" element={<SetPassword />} />
          <Route path="/verify-email" element={<Navigate to="/" replace />} />
        </Route>
        {user ? (
          <Route element={<DashboardLayout />}>
            <Route index element={user.role === 'admin' ? <Navigate to="/admin" replace /> : <Dashboard />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Route>
        ) : (
          <Route index element={<LandingPage />} />
        )}
        <Route element={<Protected />}>
          <Route element={<DashboardLayout />}>
            <Route path="/admin" element={user?.role === 'admin' ? <AdminPanel /> : <Navigate to="/" replace />} />
            <Route path="/admin/members/:id/:section?" element={user?.role === 'admin' ? <MemberWorkspace /> : <Navigate to="/" replace />} />
            <Route path="/settings/password" element={<Navigate to="/" replace />} />
            <Route path="/diet-guide" element={<DietGuide />} />
            <Route path="/training" element={<Training />} />
            <Route path="/workouts" element={<Workouts />} />
            <Route path="/meals" element={<Meals />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/notifications" element={<Notifications />} />
          </Route>
        </Route>
        <Route
          path="*"
          element={
            <div className="boot">
              <div className="card">
                <ThemeSwitch/><h1>Page not found.</h1>
                <p>This page is not part of your workspace.</p>
                <Link className="button primary" to="/">
                  Back to home
                </Link>
              </div>
            </div>
          }
        />
      </Routes>
    </Suspense>
  );
}
