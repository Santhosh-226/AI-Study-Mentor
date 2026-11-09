import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/Toast';
import { AuthProvider } from '@/hooks/useAuth';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import LandingPage from '@/features/landing/LandingPage';
import LoginPage from '@/features/auth/LoginPage';
import SignupPage from '@/features/auth/SignupPage';
import ForgotPasswordPage from '@/features/auth/ForgotPasswordPage';
import AppLayout from '@/components/layout/AppLayout';
import DashboardPage from '@/features/dashboard/DashboardPage';
import TutorPage from '@/features/tutor/TutorPage';
import LibraryPage from '@/features/library/LibraryPage';
import PlannerPage from '@/features/planner/PlannerPage';
import PracticePage from '@/features/practice/PracticePage';
import QuizStartPage from '@/features/practice/quiz/QuizStartPage';
import QuizSessionPage from '@/features/practice/quiz/QuizSessionPage';
import QuizResultsPage from '@/features/practice/quiz/QuizResultsPage';
import PracticeHistoryPage from '@/features/practice/quiz/PracticeHistoryPage';
import FlashcardDeckPage from '@/features/practice/flashcards/FlashcardDeckPage';
import ProgressPage from '@/features/progress/ProgressPage';
import SettingsPage from '@/features/settings/SettingsPage';

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/app" element={<AppLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="tutor" element={<TutorPage />} />
                <Route path="library" element={<LibraryPage />} />
                <Route path="planner" element={<PlannerPage />} />
                <Route path="practice">
                  <Route index element={<PracticePage />} />
                  <Route path="history" element={<PracticeHistoryPage />} />
                  <Route path="quiz/:quizId" element={<QuizStartPage />} />
                  <Route path="attempt/:attemptId" element={<QuizSessionPage />} />
                  <Route path="attempt/:attemptId/results" element={<QuizResultsPage />} />
                  <Route path="decks/:deckId" element={<FlashcardDeckPage />} />
                </Route>
                <Route path="progress" element={<ProgressPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
