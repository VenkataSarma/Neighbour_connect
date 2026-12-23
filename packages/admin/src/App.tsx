import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './components/layout/AdminLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminDashboard } from './pages/AdminDashboard';
import { UserManagementPage } from './pages/UserManagementPage';
import { CategoryManagementPage } from './pages/CategoryManagementPage';
import { ReportsPage } from './pages/ReportsPage';
import { ContactMessagesPage } from './pages/ContactMessagesPage';
import { ActivityModerationPage } from './pages/ActivityModerationPage';
import { SystemSettingsPage } from './pages/SystemSettingsPage';
import { AuditLogPage } from './pages/AuditLogPage';
import { LoginPage } from './pages/LoginPage';

export const AdminApp = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<UserManagementPage />} />
            <Route path="activities" element={<ActivityModerationPage />} />
            <Route path="categories" element={<CategoryManagementPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="contact-messages" element={<ContactMessagesPage />} />
            <Route path="audit-logs" element={<AuditLogPage />} />
            <Route path="settings" element={<SystemSettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
