import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/auth/Login';

const ChangePassword = lazy(() => import('./pages/auth/ChangePassword'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Clients = lazy(() => import('./pages/Clients'));
const Contacts = lazy(() => import('./pages/Contacts'));
const Reminders = lazy(() => import('./pages/Reminders'));
const Appointments = lazy(() => import('./pages/Appointments'));
const UserManagement = lazy(() => import('./pages/admin/UserManagement'));
const ServiceManagement = lazy(() => import('./pages/admin/ServiceManagement'));
const ActivityLogs = lazy(() => import('./pages/admin/ActivityLogs'));
const Profile = lazy(() => import('./pages/Profile'));
const Calendars = lazy(() => import('./pages/Calendars'));

const LoadingScreen = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-[#0b0f19]">
    <div className="w-9 h-9 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
    <span className="text-xs text-slate-400 mt-3 font-medium">Authentification...</span>
  </div>
);

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user, loading } = useAuth();
  
  if (loading) {
    return <LoadingScreen />;
  }
  
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (user?.must_change_password) {
    return <Navigate to="/change-password" replace />;
  }
  
  return <DashboardLayout>{children}</DashboardLayout>;
};

const ChangePasswordRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (!user?.must_change_password) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

const RoleRoute: React.FC<{ children: React.ReactNode; allowedRole: 'admin' | 'commercial' }> = ({ children, allowedRole }) => {
  const { user } = useAuth();
  
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== allowedRole) return <Navigate to="/" replace />;
  
  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
      <Route path="/login" element={<Login />} />

      <Route path="/change-password" element={
        <ChangePasswordRoute>
          <ChangePassword />
        </ChangePasswordRoute>
      } />
      
      <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="/clients" element={<PrivateRoute><Clients /></PrivateRoute>} />
      <Route path="/contacts" element={<PrivateRoute><Contacts /></PrivateRoute>} />
      <Route path="/rendez-vous" element={<PrivateRoute><Appointments /></PrivateRoute>} />
      <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
      <Route path="/calendars" element={<PrivateRoute><Calendars /></PrivateRoute>} />
      
      <Route path="/users" element={
        <PrivateRoute>
          <RoleRoute allowedRole="admin">
            <UserManagement />
          </RoleRoute>
        </PrivateRoute>
      } />
      <Route path="/services" element={
        <PrivateRoute>
          <RoleRoute allowedRole="admin">
            <ServiceManagement />
          </RoleRoute>
        </PrivateRoute>
      } />
      <Route path="/logs" element={
        <PrivateRoute>
          <RoleRoute allowedRole="admin">
            <ActivityLogs />
          </RoleRoute>
        </PrivateRoute>
      } />
      
      <Route path="/rappels" element={
        <PrivateRoute>
          <RoleRoute allowedRole="commercial">
            <Reminders />
          </RoleRoute>
        </PrivateRoute>
      } />

      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <AppRoutes />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
