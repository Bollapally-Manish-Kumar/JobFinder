/**
 * App Component - Main routing configuration
 */

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useEffect } from 'react';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import JobMap from './pages/JobMap';
import Payment from './pages/Payment';
import ResumeBuilder from './pages/ResumeBuilder';
import SavedJobs from './pages/SavedJobs';
import MyApplications from './pages/MyApplications';
import AIJobMatch from './pages/AIJobMatch';
import UsageCenter from './pages/UsageCenter';
import AxonApply from './pages/AxonApply';
import AxonApplyComingSoon from './pages/AxonApplyComingSoon';
import AxonApplyInstall from './pages/AxonApplyInstall';
import OAuthSuccess from './pages/OAuthSuccess';
import AdminPayments from './pages/AdminPayments';
import AdminDashboard from './pages/AdminDashboard';
import AdminLogin from './pages/AdminLogin';
import Disclaimer from './pages/Disclaimer';
import Profile from './pages/Profile';
import SharedJob from './pages/SharedJob';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Terms from './pages/Terms';
import DeveloperDocs from './pages/DeveloperDocs';

// Components
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import SEO from './components/SEO';

// Hooks
import useAuthStore from './hooks/useAuthStore';

function AdminRoute({ children }) {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) {
    return <Navigate to="/admins" replace />;
  }
  if (user?.role !== 'ADMIN') {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function App() {
  const { refreshUser, token } = useAuthStore();

  // Refresh user data on mount if token exists
  useEffect(() => {
    if (token) {
      refreshUser();
    }
  }, []);

  const organizationStructuredData = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "GoAxonAI",
    "url": "https://www.goaxonai.in",
    "logo": "https://www.goaxonai.in/logo.png",
    "sameAs": [
      "https://www.linkedin.com/company/goaxonai"
    ]
  };

  return (
    <Router>
      <SEO structuredData={organizationStructuredData} />
      {/* Toast notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#16171F',
            color: '#F4F6FF',
            border: '1px solid #2A2D36',
          },
          success: {
            iconTheme: {
              primary: '#22c55e',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />

      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/oauth-success" element={<OAuthSuccess />} />
        <Route path="/disclaimer" element={<Disclaimer />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/developers" element={<DeveloperDocs />} />
        <Route path="/axon-apply-install" element={<AxonApplyInstall />} />
        <Route path="/axonapply/install" element={<AxonApplyInstall />} />
        <Route path="/jobs/:id" element={<SharedJob />} />

        {/* Protected routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Layout>
                <Dashboard />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/job-map"
          element={
            <ProtectedRoute>
              <Layout>
                <JobMap />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment"
          element={
            <ProtectedRoute>
              <Layout>
                <Payment />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/resume-builder"
          element={
            <ProtectedRoute>
              <Layout>
                <ResumeBuilder />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/saved-jobs"
          element={
            <ProtectedRoute>
              <Layout>
                <SavedJobs />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-applications"
          element={
            <ProtectedRoute>
              <Layout>
                <MyApplications />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/usage-center"
          element={
            <ProtectedRoute>
              <Layout>
                <UsageCenter />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/ai-match"
          element={
            <ProtectedRoute>
              <Layout>
                <AIJobMatch />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/axon-apply"
          element={
            <ProtectedRoute>
              <Layout>
                <AxonApplyComingSoon />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Layout>
                <Profile />
              </Layout>
            </ProtectedRoute>
          }
        />

        {/* Restricted Admin Login Portal */}
        <Route path="/admins" element={<AdminLogin />} />

        {/* Admin routes - Restricted to authenticated ADMIN accounts */}
        <Route
          path="/manage-jfp-9030405493"
          element={
            <AdminRoute>
              <Layout>
                <AdminPayments />
              </Layout>
            </AdminRoute>
          }
        />

        {/* Admin Dashboard - Combined admin panel */}
        <Route
          path="/admin-dashboard"
          element={
            <AdminRoute>
              <Layout>
                <AdminDashboard />
              </Layout>
            </AdminRoute>
          }
        />

        {/* Catch all - redirect to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
