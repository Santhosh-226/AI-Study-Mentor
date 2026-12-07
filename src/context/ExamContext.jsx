import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { loadQuizAttempt } from '@/services/quizSession';

const ExamContext = createContext({
  activeExam: null,
  startExamLock: () => {},
  clearExamLock: () => {},
});

const STORAGE_KEY = 'asm_active_exam';

export function ExamProvider({ children }) {
  const { user } = useAuth();
  const [activeExam, setActiveExam] = useState(() => {
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const clearExamLock = useCallback(() => {
    setActiveExam(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
  }, []);

  const startExamLock = useCallback((examInfo) => {
    setActiveExam(examInfo);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(examInfo));
    } catch {}
  }, []);

  // Automatically clear exam lock when user signs out or session ends
  useEffect(() => {
    if (!user) {
      clearExamLock();
    }
  }, [user, clearExamLock]);

  // Server verification: verify with backend that the attempt is genuinely active and in exam mode
  useEffect(() => {
    if (!activeExam?.attemptId) return undefined;
    let cancelled = false;
    loadQuizAttempt(activeExam.attemptId)
      .then((data) => {
        if (cancelled) return;
        if (data?.status === 'completed' || data?.attempt?.mode !== 'exam') {
          clearExamLock();
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearExamLock();
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeExam?.attemptId, clearExamLock]);

  // Listen for storage events in case of multiple tabs
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === STORAGE_KEY) {
        try {
          setActiveExam(e.newValue ? JSON.parse(e.newValue) : null);
        } catch {
          setActiveExam(null);
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  return (
    <ExamContext.Provider value={{ activeExam, startExamLock, clearExamLock }}>
      {children}
    </ExamContext.Provider>
  );
}

export function useExam() {
  return useContext(ExamContext);
}
