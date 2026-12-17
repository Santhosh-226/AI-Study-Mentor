
import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle, ClipboardList, History, Layers, Plus,
  RefreshCw, BookOpen, Sparkles,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { fetchSubjects } from '@/services/planner';
import { fetchDocuments } from '@/services/documents';
import { fetchQuizzes, deleteQuiz } from '@/services/practice';
import { fetchDeckSummaries, deleteDeck } from '@/services/flashcards';
import QuizGeneratorModal from '@/features/practice/QuizGeneratorModal';
import QuizList from '@/features/practice/QuizList';
import FlashcardGeneratorModal from '@/features/practice/flashcards/FlashcardGeneratorModal';
import FlashcardDeckList from '@/features/practice/flashcards/FlashcardDeckList';

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-light)] text-[var(--accent)] dark:bg-[var(--accent-muted)]">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </p>
        <p className="text-2xl font-bold text-slate-900 dark:text-white">
          {value}
        </p>
      </div>
    </div>
  );
}

export default function PracticePage() {
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [subjects, setSubjects] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [decks, setDecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showGenerator, setShowGenerator] = useState(false);
  const [showFlashcardGenerator, setShowFlashcardGenerator] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError('');

    try {
      const [subjectRows, docRows, quizRows, deckRows] = await Promise.all([
        fetchSubjects(),
        fetchDocuments(),
        fetchQuizzes(),
        fetchDeckSummaries(),
      ]);

      setSubjects(subjectRows);
      setDocuments(docRows.filter((d) => d.status === 'ready'));
      setQuizzes(quizRows);
      setDecks(deckRows);
    } catch (err) {
      setLoadError(err.message || 'Could not load your Practice Center.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!location.state?.openGenerator) return;

    setShowGenerator(true);
    navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);

  const handleSaved = (quiz) => {
    setShowGenerator(false);

    toast({
      title: 'Quiz saved',
      message: `"${quiz.title}" is ready in your quiz library.`,
      tone: 'success',
    });

    loadAll();
  };

  const handleDelete = async (quiz) => {
    try {
      await deleteQuiz(quiz.id);
      setQuizzes((prev) => prev.filter((q) => q.id !== quiz.id));

      toast({
        title: 'Quiz deleted',
        message: `"${quiz.title}" was removed.`,
        tone: 'success',
      });
    } catch (err) {
      toast({
        title: 'Delete failed',
        message: err.message,
        tone: 'error',
      });
    }
  };

  const handleDeckSaved = (deck) => {
    setShowFlashcardGenerator(false);

    toast({
      title: 'Flashcards saved',
      message: `"${deck.title}" is ready to study.`,
      tone: 'success',
    });

    loadAll();
  };

  const handleDeleteDeck = async (deck) => {
    try {
      await deleteDeck(deck.id);
      setDecks((prev) => prev.filter((d) => d.id !== deck.id));

      toast({
        title: 'Deck deleted',
        message: `"${deck.title}" was removed.`,
        tone: 'success',
      });
    } catch (err) {
      toast({
        title: 'Delete failed',
        message: err.message,
        tone: 'error',
      });
    }
  };

  const totalQuestions = quizzes.reduce(
    (sum, q) => sum + (q.question_count || 0),
    0
  );

  const totalCards = decks.reduce(
    (sum, d) => sum + (d.card_count || 0),
    0
  );

  const canGenerate = !loading && !loadError;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Practice Center
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Generate quizzes and flashcards from your topics and PDFs, then
            practice until they stick.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/app/practice/history"
            className="btn-secondary px-3.5 py-2 text-xs"
          >
            <History className="h-4 w-4" /> History
          </Link>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowFlashcardGenerator(true)}
            disabled={!canGenerate}
          >
            <Sparkles className="h-4 w-4" /> Flashcards
          </Button>

          <Button
            size="sm"
            onClick={() => setShowGenerator(true)}
            disabled={!canGenerate}
          >
            <Plus className="h-4 w-4" /> Generate Quiz
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
          <SkeletonCard />
        </div>
      ) : loadError ? (
        <div className="card flex flex-col items-center gap-3 p-8 text-center">
          <AlertCircle className="h-8 w-8 text-rose-500" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {loadError}
          </p>
          <Button variant="secondary" size="sm" onClick={loadAll}>
            <RefreshCw className="h-4 w-4" /> Try again
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              icon={ClipboardList}
              label="Quizzes"
              value={quizzes.length}
            />
            <StatCard
              icon={Layers}
              label="Questions created"
              value={totalQuestions}
            />
            <StatCard
              icon={BookOpen}
              label="Flashcards created"
              value={totalCards}
            />
          </div>

          <section className="card p-6">
            <h2 className="mb-4 font-semibold text-slate-900 dark:text-white">
              My Quizzes
            </h2>
            <QuizList quizzes={quizzes} onDelete={handleDelete} />
          </section>

          <section className="card p-6">
            <h2 className="mb-4 font-semibold text-slate-900 dark:text-white">
              Flashcard decks
            </h2>
            <FlashcardDeckList
              decks={decks}
              onDelete={handleDeleteDeck}
            />
          </section>
        </>
      )}

      {showGenerator && (
        <QuizGeneratorModal
          onClose={() => setShowGenerator(false)}
          onSaved={handleSaved}
          subjects={subjects}
          documents={documents}
        />
      )}

      {showFlashcardGenerator && (
        <FlashcardGeneratorModal
          onClose={() => setShowFlashcardGenerator(false)}
          onSaved={handleDeckSaved}
          subjects={subjects}
          documents={documents}
        />
      )}
    </div>
  );
}
