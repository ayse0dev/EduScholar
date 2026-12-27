import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { AppLayout } from './components/layout/AppLayout';
import { DashboardPage } from './pages/DashboardPage';
import { DemoPlaceholderPage } from './pages/DemoPlaceholderPage';
import { DemoRoleSwitcher } from './demo/DemoRoleSwitcher';
import { DEMO_ROLES } from './demo/role';

const DASHBOARD_PATHS = [
  '/dashboard',
  '/admin/dashboard',
  '/student/dashboard',
  '/supervisor/dashboard',
  '/school/dashboard',
  '/treasury/dashboard',
  '/system-admin/dashboard',
];

function Home() {
  const { role } = useAuth();
  return <Navigate to={DEMO_ROLES.find((r) => r.role === role)?.home ?? '/dashboard'} replace />;
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route element={<AppLayout />}>
                {DASHBOARD_PATHS.map((p) => (
                  <Route key={p} path={p} element={<DashboardPage />} />
                ))}
                <Route path="*" element={<DemoPlaceholderPage />} />
              </Route>
            </Routes>
            <DemoRoleSwitcher />
            <Toaster position="top-center" richColors />
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
