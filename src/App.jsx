import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from './context/AppContext.jsx';
import Shell from './components/layout/Shell.jsx';
import { LOCKED_ROUTES } from './components/layout/navItems.js';

import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ProfileSetup from './pages/ProfileSetup.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Assessment from './pages/Assessment.jsx';
import Result from './pages/Result.jsx';
import AIAnalysis from './pages/AIAnalysis.jsx';
import SkillGaps from './pages/SkillGaps.jsx';
import JobMatching from './pages/JobMatching.jsx';
import Companies from './pages/Companies.jsx';
import Roadmap from './pages/Roadmap.jsx';
import Progress from './pages/Progress.jsx';
import ProfilePage from './pages/Profile.jsx';
import Settings from './pages/Settings.jsx';
import WeeklyAssessment from './pages/WeeklyAssessment.jsx';
import WeeklyResult from './pages/WeeklyResult.jsx';
import Resume from './pages/Resume.jsx';

const PUBLIC_ROUTES = ['/', '/login', '/register'];

function useAccessGuard() {
  const { data, hasAssessment, loading } = useApp();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
    if (loading) return; // wait for session restore

    if (!data.session && !PUBLIC_ROUTES.includes(pathname)) {
      navigate('/', { replace: true });
      return;
    }
    if (data.session && !data.setupDone && !PUBLIC_ROUTES.includes(pathname) && pathname !== '/setup') {
      navigate('/setup', { replace: true });
      return;
    }
    if (data.session && data.setupDone && !hasAssessment && LOCKED_ROUTES.includes(pathname)) {
      navigate('/assessment', { replace: true });
    }
  }, [pathname, data.session, data.setupDone, hasAssessment, navigate, loading]);
}

function AppLayout({ children }) {
  return <Shell>{children}</Shell>;
}

export default function App() {
  useAccessGuard();
  const { loading } = useApp();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          <p className="text-[13px] text-muted">Restoring session…</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/setup" element={<ProfileSetup />} />

      <Route path="/dashboard" element={<AppLayout><Dashboard /></AppLayout>} />
      <Route path="/profile" element={<AppLayout><ProfilePage /></AppLayout>} />
      <Route path="/assessment" element={<AppLayout><Assessment /></AppLayout>} />
      <Route path="/result" element={<AppLayout><Result /></AppLayout>} />
      <Route path="/analysis" element={<AppLayout><AIAnalysis /></AppLayout>} />
      <Route path="/gaps" element={<AppLayout><SkillGaps /></AppLayout>} />
      <Route path="/roles" element={<AppLayout><JobMatching /></AppLayout>} />
      <Route path="/companies" element={<AppLayout><Companies /></AppLayout>} />
      <Route path="/roadmap" element={<AppLayout><Roadmap /></AppLayout>} />
      <Route path="/roadmap/week/:week/checkpoint" element={<AppLayout><WeeklyAssessment /></AppLayout>} />
      <Route path="/roadmap/week/:week/result" element={<AppLayout><WeeklyResult /></AppLayout>} />
      <Route path="/progress" element={<AppLayout><Progress /></AppLayout>} />
      <Route path="/settings" element={<AppLayout><Settings /></AppLayout>} />
      <Route path="/resume" element={<AppLayout><Resume /></AppLayout>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
