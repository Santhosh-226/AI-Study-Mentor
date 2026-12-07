import { useState, useEffect } from 'react';
import { Outlet, useLocation, Navigate } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import Topbar from '@/components/layout/Topbar';
import { navItems } from '@/components/layout/navConfig';
import { useExam } from '@/context/ExamContext';
import { useToast } from '@/components/ui/Toast';

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { activeExam } = useExam();
  const { toast } = useToast();

  const isExamActive = Boolean(activeExam);
  const currentExamPath = activeExam ? `/app/practice/attempt/${activeExam.attemptId}` : null;
  const currentResultsPath = activeExam ? `/app/practice/attempt/${activeExam.attemptId}/results` : null;

  // Inform the user whenever navigation away is blocked
  useEffect(() => {
    if (isExamActive && location.pathname !== currentExamPath && location.pathname !== currentResultsPath) {
      toast({
        title: 'Active Exam Locked',
        message: 'Please submit your exam before leaving this page.',
        tone: 'warning',
      });
    }
  }, [isExamActive, location.pathname, currentExamPath, currentResultsPath, toast]);

  // Centralized Route Guard: If a timed test is active, block direct navigation to
  // Dashboard, Progress, Settings, Library, Tutor, etc., and redirect back to the active test
  if (isExamActive && location.pathname !== currentExamPath && location.pathname !== currentResultsPath) {
    return <Navigate to={currentExamPath} replace />;
  }

  const current = navItems.find(
    (item) => item.to === location.pathname || (item.to !== '/app' && location.pathname.startsWith(item.to))
  );
  const title = isExamActive ? 'Timed Test in Progress' : (current?.label ?? 'Dashboard');

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-navy-950">
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        isExamActive={isExamActive}
      />
      <div className="flex-1 flex flex-col min-w-0 lg:pl-0">
        <Topbar
          onMenuClick={() => setMobileOpen(true)}
          title={title}
          isExamActive={isExamActive}
        />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
