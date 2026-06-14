import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { StudentAuthProvider, useStudentAuth } from './contexts/StudentAuthContext';
import { AdminAuthProvider, useAdminAuth } from './contexts/AdminAuthContext';

// Layouts
import AdminLayout from './components/layout/AdminLayout';
import StudentLayout from './components/layout/StudentLayout';

// Public Pages
import LandingPage from './pages/LandingPage';
import StudentLogin from './pages/StudentLogin';
import VerificationPortal from './pages/VerificationPortal';

// Admin Pages
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminStudents from './pages/admin/AdminStudents';
import AdminDepartments from './pages/admin/AdminDepartments';
import AdminCourses from './pages/admin/AdminCourses';
import AdminSessions from './pages/admin/AdminSessions';
import AdminResults from './pages/admin/AdminResults';
import AdminReports from './pages/admin/AdminReports';
import AdminTranscripts from './pages/admin/AdminTranscripts';
import AdminPINManagement from './pages/admin/AdminPINManagement';
import AdminBulkPINGenerator from './pages/admin/AdminBulkPINGenerator';
import AdminNotifications from './pages/admin/AdminNotifications';

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard';
import StudentResults from './pages/student/StudentResults';
import StudentHistory from './pages/student/StudentHistory';
import StudentTranscripts from './pages/student/StudentTranscripts';
import StudentNotifications from './pages/student/StudentNotifications';
import StudentProfile from './pages/student/StudentProfile';

function AdminPrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAdminAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#1a2e5a]">
      <div className="w-10 h-10 border-4 border-white/20 border-t-white rounded-full animate-spin" />
    </div>
  );
  if (!user) return <Navigate to="/admin" replace />;
  return <AdminLayout>{children}</AdminLayout>;
}

function StudentPrivateRoute({ children }: { children: React.ReactNode }) {
  const { session } = useStudentAuth();
  if (!session) return <Navigate to="/check" replace />;
  return <StudentLayout>{children}</StudentLayout>;
}

function AdminRoot() {
  const { user, loading } = useAdminAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#1a2e5a]">
      <div className="w-10 h-10 border-4 border-white/20 border-t-white rounded-full animate-spin" />
    </div>
  );
  if (user) return <Navigate to="/admin/dashboard" replace />;
  return <AdminLogin />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AdminAuthProvider>
        <StudentAuthProvider>
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/check" element={<StudentLogin />} />
            <Route path="/verify" element={<VerificationPortal />} />

            {/* Student Portal */}
            <Route path="/student/dashboard" element={<StudentPrivateRoute><StudentDashboard /></StudentPrivateRoute>} />
            <Route path="/student/results" element={<StudentPrivateRoute><StudentResults /></StudentPrivateRoute>} />
            <Route path="/student/history" element={<StudentPrivateRoute><StudentHistory /></StudentPrivateRoute>} />
            <Route path="/student/transcripts" element={<StudentPrivateRoute><StudentTranscripts /></StudentPrivateRoute>} />
            <Route path="/student/notifications" element={<StudentPrivateRoute><StudentNotifications /></StudentPrivateRoute>} />
            <Route path="/student/profile" element={<StudentPrivateRoute><StudentProfile /></StudentPrivateRoute>} />
            <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />

            {/* Admin Portal — completely separate from student routes */}
            <Route path="/admin" element={<AdminRoot />} />
            <Route path="/admin/dashboard" element={<AdminPrivateRoute><AdminDashboard /></AdminPrivateRoute>} />
            <Route path="/admin/students" element={<AdminPrivateRoute><AdminStudents /></AdminPrivateRoute>} />
            <Route path="/admin/departments" element={<AdminPrivateRoute><AdminDepartments /></AdminPrivateRoute>} />
            <Route path="/admin/courses" element={<AdminPrivateRoute><AdminCourses /></AdminPrivateRoute>} />
            <Route path="/admin/sessions" element={<AdminPrivateRoute><AdminSessions /></AdminPrivateRoute>} />
            <Route path="/admin/results" element={<AdminPrivateRoute><AdminResults /></AdminPrivateRoute>} />
            <Route path="/admin/reports" element={<AdminPrivateRoute><AdminReports /></AdminPrivateRoute>} />
            <Route path="/admin/transcripts" element={<AdminPrivateRoute><AdminTranscripts /></AdminPrivateRoute>} />
            <Route path="/admin/pins" element={<AdminPrivateRoute><AdminPINManagement /></AdminPrivateRoute>} />
            <Route path="/admin/bulk-pins" element={<AdminPrivateRoute><AdminBulkPINGenerator /></AdminPrivateRoute>} />
            <Route path="/admin/notifications" element={<AdminPrivateRoute><AdminNotifications /></AdminPrivateRoute>} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </StudentAuthProvider>
      </AdminAuthProvider>
    </BrowserRouter>
  );
}
