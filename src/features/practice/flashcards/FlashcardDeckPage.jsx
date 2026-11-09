import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Loader2, RefreshCw, RotateCcw, Shuffle, Undo2 } from 'lucide-react';
import Button from '@/components/ui/Button';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { fetchDeck, saveCardProgress } from '@/services/flashcards';

const STATUS_LABELS = {
  known: { label: 'Known', tone: 'text-emerald-700 dark:text-emerald-300' },
  revision: { label: 'Need revision', tone: 'text-amber-700 dark:text-amber-300' },
  unseen: { label: 'Not reviewed', tone: 'text-slate-500 dark:text-slate-400' },
};

function shuffled(ids) {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function countStatuses(cards) {
  const counts = { known: 0, revision: 0, unseen: 0 };
  for (const card of cards) counts[card.status] += 1;
  return counts;
}

function FlashcardFace({ children, back = false, label }) {
  return (
    <div
      className={`absolute inset-0 flex flex-col rounded-2xl border p-8 shadow-lg ${
        back
          ? 'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-navy-900'
          : 'border-slate-200 bg-white dark:border-navy-700 dark:bg-navy-900'
      }`}
      style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: back ? 'rotateY(180deg)' : undefined }}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <div className="flex flex-1 items-center justify-center overflow-y-auto">
        <p className="text-center text-lg leading-relaxed text-slate-900 dark:text-white sm:text-xl">{children}</p>
      </div>
    </div>
  );
}

export default function FlashcardDeckPage() {
  const { deckId } = useParams();
  const { toast } = useToast();
  const [phase, setPhase] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [deck, setDeck] = useState(null);
  const [cards, setCards] = useState([]);
  const [order, setOrder] = useState([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [savingCardId, setSavingCardId] = useState(null);

  const load = useCallback(async () => {
    setPhase('loading');
    setLoadError('');
    try {
      const { deck: deckRow, cards: cardRows } = await fetchDeck(deckId);
      if (!deckRow) {
        setLoadError('This flashcard deck could not be found.');
        setPhase('error');
        return;
      }
      setDeck(deckRow);
      setCards(cardRows);
      setOrder(cardRows.map((c) => c.id));
      setIndex(0);
      setFlipped(false);
      setPhase('ready');
    } catch (err) {
      setLoadError(err.message || 'Could not load this deck.');
      setPhase('error');
    }
  }, [deckId]);

  useEffect(() => {
    load();
  }, [load]);

  const cardsById = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const queue = useMemo(() => order.map((id) => cardsById.get(id)).filter(Boolean), [order, cardsById]);
  const current = queue[index];
  const counts = useMemo(() => countStatuses(cards), [cards]);
  const finished = queue.length > 0 && index >= queue.length;

  const goTo = (next) => {
    setIndex(Math.min(Math.max(next, 0), queue.length - 1));
    setFlipped(false);
  };

  const handleShuffle = () => {
    setOrder(shuffled(cards.map((c) => c.id)));
    setIndex(0);
    setFlipped(false);
  };

  const handleRestart = () => {
    setOrder(cards.map((c) => c.id));
    setIndex(0);
    setFlipped(false);
  };

  const handleMark = async (status) => {
    if (!current || savingCardId) return;
    const card = current;
    setSavingCardId(card.id);
    try {
      await saveCardProgress(card, status);
      setCards((prev) => prev.map((c) => (c.id === card.id
        ? { ...c, status, review_count: c.review_count + 1, last_reviewed_at: new Date().toISOString() }
        : c)));
      setFlipped(false);
      setIndex((i) => i + 1);
    } catch (err) {
      toast({ title: 'Progress not saved', message: err.message, tone: 'error' });
    } finally {
      setSavingCardId(null);
    }
  };

  useEffect(() => {
    if (phase !== 'ready') return undefined;
    const onKey = (event) => {
      if (event.target.closest?.('input, textarea, select')) return;
      if (event.key === ' ') {
        event.preventDefault();
        setFlipped((f) => !f);
      } else if (event.key === 'ArrowRight') {
        goTo(index + 1);
      } else if (event.key === 'ArrowLeft') {
        goTo(index - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (phase === 'loading') {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link to="/app/practice" className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
          <ArrowLeft className="h-4 w-4" /> Back to Practice Center
        </Link>
        <div className="card flex flex-col items-center gap-3 p-8 text-center">
          <AlertCircle className="h-8 w-8 text-rose-500" />
          <p className="text-sm text-slate-600 dark:text-slate-300">{loadError}</p>
          <Button variant="secondary" size="sm" onClick={load}>
            <RefreshCw className="h-4 w-4" /> Try again
          </Button>
        </div>
      </div>
    );
  }

  const total = queue.length;
  const busy = savingCardId !== null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <Link to="/app/practice" className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
            <ArrowLeft className="h-4 w-4" /> Back to Practice Center
          </Link>
          <h1 className="mt-2 truncate text-2xl font-bold text-slate-900 dark:text-white">{deck.title}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {counts.known} known · {counts.revision} need revision · {counts.unseen} not reviewed
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={handleShuffle} disabled={busy || total < 2}>
            <Shuffle className="h-4 w-4" /> Shuffle
          </Button>
          <Button variant="secondary" size="sm" onClick={handleRestart} disabled={busy}>
            <RotateCcw className="h-4 w-4" /> Restart
          </Button>
        </div>
      </div>

      {total === 0 ? (
        <div className="card p-8 text-center text-sm text-slate-500 dark:text-slate-400">This deck has no cards.</div>
      ) : finished ? (
        <div className="card flex flex-col items-center gap-4 p-10 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-500" />
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">You reached the end of the deck</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {counts.known} known, {counts.revision} to revise. Your marks are saved.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={handleRestart}><RotateCcw className="h-4 w-4" /> Study again</Button>
            <Button variant="secondary" onClick={handleShuffle} disabled={total < 2}><Shuffle className="h-4 w-4" /> Shuffle and study</Button>
          </div>
        </div>
      ) : (
        <>
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>Card {index + 1} of {total}</span>
              <span className={STATUS_LABELS[current.status]?.tone}>{STATUS_LABELS[current.status]?.label}</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">
              <div className="h-full rounded-full bg-blue-600 transition-all duration-500" style={{ width: `${((index + 1) / total) * 100}%` }} />
            </div>
          </div>

          <div className="[perspective:1400px]">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              aria-label={flipped ? 'Show question' : 'Show answer'}
              className="block h-80 w-full cursor-pointer rounded-2xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <motion.div
                key={current.id}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0, rotateY: flipped ? 180 : 0 }}
                transition={{ duration: 0.5, ease: 'easeInOut' }}
                className="relative h-full w-full"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <FlashcardFace label="Question">{current.front}</FlashcardFace>
                <FlashcardFace label="Answer" back>{current.back}</FlashcardFace>
              </motion.div>
            </button>
            <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
              Click the card or press Space to {flipped ? 'show the question' : 'reveal the answer'}.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Button
              size="lg"
              className="!bg-amber-500 hover:!bg-amber-600"
              onClick={() => handleMark('revision')}
              disabled={busy}
            >
              {savingCardId === current.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Need revision
            </Button>
            <Button
              size="lg"
              className="!bg-emerald-600 hover:!bg-emerald-700"
              onClick={() => handleMark('known')}
              disabled={busy}
            >
              {savingCardId === current.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Known
            </Button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <Button variant="secondary" size="md" onClick={() => goTo(index - 1)} disabled={index === 0 || busy}>
              <Undo2 className="h-4 w-4" /> Previous
            </Button>
            <Button variant="secondary" size="md" onClick={() => goTo(index + 1)} disabled={index >= total - 1 || busy}>
              Next <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
