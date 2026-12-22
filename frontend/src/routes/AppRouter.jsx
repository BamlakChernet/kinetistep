import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import AppLayout from '../layouts/AppLayout';

import WelcomePage  from '../pages/public/WelcomePage';
import LoginPage    from '../pages/public/LoginPage';
import SignupPage   from '../pages/public/SignupPage';
import NotFound     from '../pages/public/NotFound';

import AdminDashboard  from '../pages/admin/AdminDashboard';
import AdminTiles      from '../pages/admin/AdminTiles';
import AdminLocations  from '../pages/admin/AdminLocations';
import AdminAnalytics  from '../pages/admin/AdminAnalytics';
import AdminReports    from '../pages/admin/AdminReports';
import AdminClients    from '../pages/admin/AdminClients';
import AdminSettings   from '../pages/admin/AdminSettings';

import BusinessDashboard  from '../pages/business/BusinessDashboard';
import BusinessTiles      from '../pages/business/BusinessTiles';
import BusinessLocations  from '../pages/business/BusinessLocations';
import BusinessAnalytics  from '../pages/business/BusinessAnalytics';
import BusinessReports    from '../pages/business/BusinessReports';
import BusinessPayments   from '../pages/business/BusinessPayments';

const AppRouter = () => (
  <Routes>

    <Route path="/"       element={<WelcomePage />} />
    <Route path="/login"  element={<LoginPage />} />
    <Route path="/signup" element={<SignupPage />} />

    <Route
      path="/admin"
      element={
        <ProtectedRoute role="admin">
          <AppLayout />
        </ProtectedRoute>
      }
    >
      <Route index         element={<AdminDashboard />} />
      <Route path="tiles"     element={<AdminTiles />} />
      <Route path="locations" element={<AdminLocations />} />
      <Route path="analytics" element={<AdminAnalytics />} />
      <Route path="reports"   element={<AdminReports />} />
      <Route path="clients"   element={<AdminClients />} />
      <Route path="settings"  element={<AdminSettings />} />
    </Route>

    <Route
      path="/business"
      element={
        <ProtectedRoute role="business">
          <AppLayout />
        </ProtectedRoute>
      }
    >
      <Route index            element={<BusinessDashboard />} />
      <Route path="tiles"     element={<BusinessTiles />} />
      <Route path="locations" element={<BusinessLocations />} />
      <Route path="analytics" element={<BusinessAnalytics />} />
      <Route path="reports"   element={<BusinessReports />} />
      <Route path="payments"  element={<BusinessPayments />} />
    </Route>

    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default AppRouter;
