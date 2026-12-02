import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { ResponsiveToaster } from './components/common/ResponsiveToaster';
import { QCeServicesHomePage } from './pages/public/QCeServicesHomePage';

export default function HubApp() {
  useEffect(() => {
    document.title = 'GovServe | QC eServices Hub';
  }, []);

  return (
    <ThemeProvider>
      <LanguageProvider>
        <BrowserRouter>
          <ResponsiveToaster />
          <Routes>
            <Route path="/" element={<QCeServicesHomePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </LanguageProvider>
    </ThemeProvider>
  );
}
