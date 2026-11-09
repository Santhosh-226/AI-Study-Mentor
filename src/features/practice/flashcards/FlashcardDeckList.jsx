import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers, Loader2, Trash2 } from 'lucide-react';
import Button from '@/components/ui/Button';

export default function FlashcardDeckList({ decks, onDelete }) {
  if (decks.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center">
        <Layers className="h-8 w-8 text-slate-300 dark:text-slate-600" />
        <p className="text-sm text-slate-500 dark:text-slate-400">No flashcard decks yet. Generate one from a topic or a PDF.</p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {decks.map((deck) => (
        <DeckRow key={deck.id} deck={deck} onDelete={onDelete} />
      ))}
    </ul>
  );
}

function DeckRow({ deck, onDelete }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const total = deck.card_count || 0;
  const knownPct = total === 0 ? 0 : Math.round((deck.progress.known / total) * 100);
  const revisionPct = total === 0 ? 0 : Math.round((deck.progress.revision / total) * 100);

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await onDelete(deck);
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  };

  return (
    <li className="rounded-xl border border-slate-200 p-4 transition-colors hover:border-blue-300 dark:border-navy-800 dark:hover:border-blue-700">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <Link to={`/app/practice/decks/${deck.id}`} className="truncate font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400">
            {deck.title}
          </Link>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {total} cards{deck.subjects?.name ? ` · ${deck.subjects.name}` : ''} · {deck.progress.known} known · {deck.progress.revision} to revise · {deck.progress.unseen} unseen
          </p>
          <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800" aria-hidden="true">
            <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${knownPct}%` }} />
            <div className="h-full bg-amber-400 transition-all duration-500" style={{ width: `${revisionPct}%` }} />
          </div>
        </div>

        <div className="flex items-center gap-2 sm:shrink-0">
          {confirming ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => setConfirming(false)} disabled={deleting}>Keep</Button>
              <Button size="sm" className="!bg-rose-600 hover:!bg-rose-700" onClick={handleDelete} disabled={deleting}>
                {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Delete'}
              </Button>
            </>
          ) : (
            <>
              <Link to={`/app/practice/decks/${deck.id}`} className="btn-secondary px-3.5 py-2 text-xs">Study</Link>
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-900/20"
                aria-label={`Delete ${deck.title}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </li>
  );
}
