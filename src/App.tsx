import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { LoginPage } from './pages/Login/LoginPage';
import { DashboardLayout } from './layouts/DashboardLayout';
import { ProtectedRoute } from './components/ProtectedRoute';

// Placeholder pages (will be implemented in later phases)
const DashboardPage = () => <div><h1>Dashboard</h1><p>Coming soon...</p></div>;
const ProjectsPage = () => <div><h1>Projects</h1><p>Coming soon...</p></div>;
const ConnectionsPage = () => <div><h1>Connections</h1><p>Coming soon...</p></div>;
const TrendsPage = () => <div><h1>Trends</h1><p>Coming soon...</p></div>;
const AlarmsPage = () => <div><h1>Alarms</h1><p>Coming soon...</p></div>;

function App() {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#667eea',
          borderRadius: 6,
        },
      }}
    >
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="connections" element={<ConnectionsPage />} />
            <Route path="trends" element={<TrendsPage />} />
            <Route path="alarms" element={<AlarmsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
}

export default App;
