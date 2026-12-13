import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { PageLoader } from './components/ui';
import { useAuth } from './contexts/AuthContext';
import AppLayout from './layouts/AppLayout';
import { Role } from './types';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminDashboard from './pages/admin/AdminDashboard';
import CategoryForm from './pages/admin/CategoryForm';
import CategoryManagement from './pages/admin/CategoryManagement';
import StudentDetails from './pages/admin/StudentDetails';
import TopicForm from './pages/admin/TopicForm';
import TopicManagement from './pages/admin/TopicManagement';
import UserManagement from './pages/admin/UserManagement';
import CategoriesPage from './pages/CategoriesPage';
import CategoryDetails from './pages/CategoryDetails';
import Login from './pages/Login';
import ProfilePage from './pages/ProfilePage';
import ProgressPage from './pages/ProgressPage';
import Register from './pages/Register';
import SettingsPage from './pages/SettingsPage';
import StudentDashboard from './pages/StudentDashboard';
import TopicPage from './pages/TopicPage';
import TopicContent from './pages/admin/TopicContent';

const home = (role: Role) => (role === 'ADMIN' ? '/admin' : '/dashboard');

// Frontend guard (only for UX). The REAL protection is the backend, which re-checks the role on every request.
function RequireRole({ role }: { role: Role }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={home(user.role)} replace />;
  return <Outlet />;
}
function GuestOnly() {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  return user ? <Navigate to={home(user.role)} replace /> : <Outlet />;
}
function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  return <Navigate to={user ? home(user.role) : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      <Route element={<RequireRole role="STUDENT" />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<StudentDashboard />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/categories/:id" element={<CategoryDetails />} />
          <Route path="/categories/:categoryId/topics/:topicId" element={<TopicPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="/admin" element={<RequireRole role="ADMIN" />}>
        <Route element={<AppLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="students" element={<UserManagement />} />
          <Route path="students/:id" element={<StudentDetails />} />
          <Route path="analytics" element={<AdminAnalytics />} />
          <Route path="categories" element={<CategoryManagement />} />
          <Route path="categories/new" element={<CategoryForm />} />
          <Route path="categories/:id/edit" element={<CategoryForm />} />
          <Route path="topics" element={<TopicManagement />} />
          <Route path="topics/new" element={<TopicForm />} />
          <Route path="topics/:id/edit" element={<TopicForm />} />
          <Route path="topics/:id/content" element={<TopicContent />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
