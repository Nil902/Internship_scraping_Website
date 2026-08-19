import { BrowserRouter, Routes, Route } from 'react-router-dom';

// Layout
import AppLayout from './components/layout/AppLayout';
import AdminLayout from './components/layout/AdminLayout';

// Public pages
import LandingPage from './pages/public/LandingPage';
import BrowseInternship from './pages/public/BrowseInternship';
import InternshipDetail from './pages/public/IntershipDetail';
import HowItWork from './pages/public/HowItWork';
import AIMatchPublic from './pages/public/AIMatchPublic';
import CVFeedbackPublic from './pages/public/CVFeedbackPublic';
import NotFound from './pages/public/NotFound';

// Auth pages
import SignIn from './pages/auth/SignIn';
import SignUp from './pages/auth/SingUp';
import AdminSignIn from './pages/auth/AdminSignIn';

// Student pages
import Dashboard from './pages/student/Dashboard';
import MyApplications from './pages/student/MyApplications';
import AIMatches from './pages/student/AIMatches';
import CVFeedback from './pages/student/CVFeedback';
import AICareerAssistant from './pages/student/AICareerAssistant';
import CreateProfile from './pages/student/CreateProfile';
import AccountSettings from './pages/student/AccountSettings';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageInternship from './pages/admin/ManageInternship';
import UserManagement from './pages/admin/UserManagement';
import VerificationQueue from './pages/admin/VerificationQueue';

import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/auth/ProtectedRoute';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
      <Routes>
        {/* All routes that share the TopNavBar + Footer layout */}
        <Route path="/" element={<AppLayout />}>
          {/* Public */}
          <Route index element={<LandingPage />} />
          <Route path="internships" element={<BrowseInternship />} />
          <Route path="internships/:id" element={<InternshipDetail />} />
          <Route path="how-it-works" element={<HowItWork />} />
          <Route path="ai-match" element={<AIMatchPublic />} />
          <Route path="cv-feedback" element={<CVFeedbackPublic />} />

          {/* Auth */}
          <Route path="signin" element={<SignIn />} />
          <Route path="signup" element={<SignUp />} />

          {/* Protected Student Dashboard */}
          <Route path="dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="dashboard/applications" element={<ProtectedRoute><MyApplications /></ProtectedRoute>} />
          <Route path="dashboard/matches" element={<ProtectedRoute><AIMatches /></ProtectedRoute>} />
          <Route path="dashboard/cv-feedback" element={<ProtectedRoute><CVFeedback /></ProtectedRoute>} />
          <Route path="dashboard/ai-assistant" element={<ProtectedRoute><AICareerAssistant /></ProtectedRoute>} />
          <Route path="dashboard/profile" element={<ProtectedRoute><CreateProfile /></ProtectedRoute>} />
          <Route path="dashboard/settings" element={<ProtectedRoute><AccountSettings /></ProtectedRoute>} />

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Independent Admin Auth Route */}
        <Route path="/admin/signin" element={<AdminSignIn />} />

        {/* Protected Admin Routes with Sidebar */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="internships" element={<ManageInternship />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="verification" element={<VerificationQueue />} />
        </Route>
      </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
