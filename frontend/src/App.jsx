import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import VerifyPage from './pages/VerifyPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import StudentDashboardPage from './pages/StudentDashboardPage.jsx';
import BadgePage from './pages/BadgePage.jsx';
import InstitutePanelPage from './pages/InstitutePanelPage.jsx';
import AdminPanelPage from './pages/AdminPanelPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
            <Navbar />
            <main className="flex-1 flex flex-col">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/verify" element={<VerifyPage />} />
                <Route path="/verify/:certificateId" element={<VerifyPage />} />
                <Route path="/login" element={<AuthPage />} />
                <Route path="/register" element={<AuthPage />} />
                <Route path="/admin/login" element={<AuthPage adminPortal />} />
                <Route path="/badges/:badgeCode" element={<BadgePage />} />
                <Route
                  path="/badges"
                  element={
                    <ProtectedRoute roles={['student']}>
                      <BadgePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/student"
                  element={
                    <ProtectedRoute roles={['student']}>
                      <StudentDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/institute"
                  element={
                    <ProtectedRoute roles={['institute']}>
                      <InstitutePanelPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute roles={['admin']}>
                      <AdminPanelPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
