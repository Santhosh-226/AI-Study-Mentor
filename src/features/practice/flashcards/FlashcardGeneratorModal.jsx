import { useState } from 'react';
import { Loader2, RefreshCw, Sparkles, CheckCircle2, FileText, Hash, Trash2 } from 'lucide-react';
import ModalShell from '@/components/ui/ModalShell';
import Button from '@/components/ui/Button';
import SegmentedControl from '@/components/ui/SegmentedControl';
import ErrorBanner from '@/components/ui/ErrorBanner';
import { generateFlashcards, saveFlashcardDeck } from '@/services/flashcards';

const CARD_COUNTS = [5, 10, 15, 20];

export default function FlashcardGeneratorModal({ onClose, onSaved, subjects, documents }) {
  const [phase, setPhase] = useState('input');
  const [source, setSource] = useState('topic');
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [documentId, setDocumentId] = useState(documents[0]?.id ?? '');
  const [topic, setTopic] = useState('');
  const [description, setDescription] = useState('');
  const [cardCount, setCardCount] = useState(10);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState(null);
  const [cards, setCards] = useState([]);

  const canGenerate = title.trim()
    && (source === 'topic' ? topic.trim() : documentId)
    && !generating;

  const runGeneration = async (settings) => {
    setGenerating(true);
    setError('');
    try {
      const generated = await generateFlashcards(settings);
      setCards(generated);
      setDraft(settings);
      setPhase('review');
    } catch (err) {
      setError(err.message || 'Flashcard generation failed. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerate = (e) => {
    e.preventDefault();
    if (!canGenerate) return;
    runGeneration({
      source,
      questionCount: cardCount,
      description: description.trim(),
      ...(source === 'topic' ? { topic: topic.trim() } : { documentId }),
    });
  };

  const handleSave = async () => {
    if (saving || cards.length === 0) return;
    setSaving(true);
    setError('');
    try {
      const deck = await saveFlashcardDeck({
        title: title.trim(),
        subjectId: subjectId || null,
        documentId: draft.source === 'document' ? draft.documentId : null,
        topic: draft.source === 'topic' ? draft.topic : null,
        source: draft.source,
        generationSettings: {
          source: draft.source,
          topic: draft.topic ?? null,
          description: draft.description || null,
          card_count: draft.questionCount,
        },
        cards,
      });
      onSaved(deck);
    } catch (err) {
      setError(err.message || 'Failed to save the deck. Your cards are still here, so you can try again.');
    } finally {
      setSaving(false);
    }
  };

  if (phase === 'review') {
    return (
      <ModalShell title="Review flashcards" onClose={onClose} maxWidth="max-w-2xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white">{cards.length} cards</span> ready. Remove any you do not want.
          </p>
          <button
            type="button"
            onClick={() => runGeneration(draft)}
            disabled={generating || saving}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline disabled:opacity-50 dark:text-blue-400"
          >
            {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Regenerate
          </button>
        </div>

        {error && <div className="mb-4"><ErrorBanner message={error} /></div>}

        <ul className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
          {cards.map((card, index) => (
            <li key={`${index}-${card.front}`} className="rounded-xl border border-slate-200 p-4 dark:border-navy-800">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-2 text-sm">
                  <p><span className="font-semibold text-slate-900 dark:text-white">Front:</span> <span className="text-slate-700 dark:text-slate-200">{card.front}</span></p>
                  <p><span className="font-semibold text-slate-900 dark:text-white">Back:</span> <span className="text-slate-600 dark:text-slate-300">{card.back}</span></p>
                </div>
                <button
                  type="button"
                  onClick={() => setCards((prev) => prev.filter((_, i) => i !== index))}
                  disabled={saving}
                  className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-500 disabled:opacity-50 dark:hover:bg-rose-900/20"
                  aria-label={`Remove card ${index + 1}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-5 flex gap-3">
          <Button size="md" className="flex-1" onClick={handleSave} disabled={saving || generating || cards.length === 0}>
            {saving
              ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</>
              : <><CheckCircle2 className="h-4 w-4" /> Save deck</>}
          </Button>
          <Button type="button" variant="ghost" size="md" onClick={onClose} disabled={saving}>Discard</Button>
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell title="Generate flashcards" onClose={onClose} maxWidth="max-w-lg">
      <form onSubmit={handleGenerate} className="space-y-5">
        <div>
          <label className="label">Source</label>
          <SegmentedControl
            value={source}
            onChange={setSource}
            options={[
              { value: 'topic', label: 'From a topic' },
              { value: 'document', label: 'From a PDF' },
            ]}
          />
        </div>

        <div>
          <label className="label" htmlFor="deck-title">Deck title</label>
          <input
            id="deck-title"
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Cell Structures"
            maxLength={120}
            required
          />
        </div>

        <div>
          <label className="label" htmlFor="deck-subject">Subject (optional)</label>
          <select id="deck-subject" className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">No subject</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        {source === 'topic' ? (
          <div>
            <label className="label" htmlFor="deck-topic">Topic</label>
            <input
              id="deck-topic"
              className="input"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Key terms of cell respiration"
              maxLength={500}
            />
          </div>
        ) : (
          <div>
            <label className="label" htmlFor="deck-document">Document</label>
            {documents.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-navy-700 dark:text-slate-400">
                No processed PDFs yet. Upload one in the Library, then come back to create flashcards from it.
              </p>
            ) : (
              <div className="relative">
                <FileText className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  id="deck-document"
                  className="input pl-9"
                  value={documentId}
                  onChange={(e) => setDocumentId(e.target.value)}
                >
                  {documents.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                </select>
              </div>
            )}
          </div>
        )}

        <div>
          <label className="label" htmlFor="deck-description">Description (optional)</label>
          <textarea
            id="deck-description"
            className="input min-h-[72px] resize-y"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Anything the cards should focus on or avoid"
            maxLength={500}
          />
        </div>

        <div>
          <label className="label flex items-center gap-1.5"><Hash className="h-3.5 w-3.5" /> Number of cards</label>
          <SegmentedControl
            value={cardCount}
            onChange={setCardCount}
            options={CARD_COUNTS.map((n) => ({ value: n, label: String(n) }))}
          />
        </div>

        {error && <ErrorBanner message={error} />}

        <div className="flex gap-3 pt-2">
          <Button type="submit" size="md" className="flex-1" disabled={!canGenerate}>
            {generating
              ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating...</>
              : <><Sparkles className="h-4 w-4" /> Generate cards</>}
          </Button>
          <Button type="button" variant="ghost" size="md" onClick={onClose} disabled={generating}>Cancel</Button>
        </div>
      </form>
    </ModalShell>
  );
}
