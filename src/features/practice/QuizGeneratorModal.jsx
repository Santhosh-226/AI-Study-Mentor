import { useState } from 'react';
import { Loader2, Sparkles, RefreshCw, CheckCircle2, FileText, Hash } from 'lucide-react';
import ModalShell from '@/components/ui/ModalShell';
import Button from '@/components/ui/Button';
import SegmentedControl from '@/components/ui/SegmentedControl';
import ErrorBanner from '@/components/ui/ErrorBanner';
import { generateQuiz, saveQuiz } from '@/services/practice';

const QUESTION_COUNTS = [5, 10, 15, 20];
const DIFFICULTIES = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function QuestionPreview({ question, index }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4 dark:border-navy-800">
      <p className="text-sm font-semibold text-slate-900 dark:text-white">
        <span className="mr-2 text-violet-600 dark:text-violet-400">{index + 1}.</span>
        {question.question}
      </p>
      <ul className="mt-3 space-y-1.5">
        {question.options.map((option, i) => {
          const isCorrect = i === question.correct_index;
          return (
            <li
              key={i}
              className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm ${
                isCorrect
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-200'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <span className="font-semibold">{OPTION_LETTERS[i]}.</span>
              <span className="flex-1">{option}</span>
              {isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-semibold">Explanation:</span> {question.explanation}
      </p>
    </div>
  );
}

export default function QuizGeneratorModal({ onClose, onSaved, subjects, documents }) {
  const [phase, setPhase] = useState('input');
  const [source, setSource] = useState('topic');
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [documentId, setDocumentId] = useState(documents[0]?.id ?? '');
  const [topic, setTopic] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [questionCount, setQuestionCount] = useState(10);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState(null);
  const [questions, setQuestions] = useState([]);

  const canGenerate = title.trim()
    && (source === 'topic' ? topic.trim() : documentId)
    && !generating;

  const runGeneration = async (settings) => {
    setGenerating(true);
    setError('');
    try {
      const generated = await generateQuiz(settings);
      setQuestions(generated);
      setDraft(settings);
      setPhase('review');
    } catch (err) {
      setError(err.message || 'Quiz generation failed. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerate = (e) => {
    e.preventDefault();
    if (!canGenerate) return;
    runGeneration({
      source,
      difficulty,
      questionCount,
      description: description.trim(),
      ...(source === 'topic' ? { topic: topic.trim() } : { documentId }),
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const quiz = await saveQuiz({
        title: title.trim(),
        subjectId: subjectId || null,
        documentId: draft.source === 'document' ? draft.documentId : null,
        difficulty: draft.difficulty,
        generationSettings: {
          source: draft.source,
          topic: draft.topic ?? null,
          description: draft.description || null,
          question_count: draft.questionCount,
        },
        questions,
      });
      onSaved(quiz);
    } catch (err) {
      setError(err.message || 'Failed to save the quiz. Your questions are still here, so you can try again.');
    } finally {
      setSaving(false);
    }
  };

  if (phase === 'review') {
    return (
      <ModalShell title="Review Quiz" onClose={onClose} maxWidth="max-w-2xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white">{questions.length} questions</span> ready to review
          </p>
          <button
            type="button"
            onClick={() => runGeneration(draft)}
            disabled={generating || saving}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-600 hover:underline disabled:opacity-50 dark:text-violet-400"
          >
            {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Regenerate
          </button>
        </div>

        {error && <div className="mb-4"><ErrorBanner message={error} /></div>}

        <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
          {questions.map((q, i) => (
            <QuestionPreview key={i} question={q} index={i} />
          ))}
        </div>

        <div className="mt-5 flex gap-3">
          <Button size="md" className="flex-1" onClick={handleSave} disabled={saving || generating}>
            {saving
              ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</>
              : <><CheckCircle2 className="h-4 w-4" /> Save Quiz</>}
          </Button>
          <Button type="button" variant="ghost" size="md" onClick={onClose} disabled={saving}>Discard</Button>
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell title="Generate Quiz" onClose={onClose} maxWidth="max-w-lg">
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
          <label className="label" htmlFor="quiz-title">Quiz title</label>
          <input
            id="quiz-title"
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Cell Biology Mock Test"
            maxLength={120}
            required
          />
        </div>

        <div>
          <label className="label" htmlFor="quiz-subject">Subject (optional)</label>
          <select id="quiz-subject" className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">No subject</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        {source === 'topic' ? (
          <div>
            <label className="label" htmlFor="quiz-topic">Topic</label>
            <input
              id="quiz-topic"
              className="input"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Photosynthesis, Light-dependent reactions"
              maxLength={500}
            />
          </div>
        ) : (
          <div>
            <label className="label" htmlFor="quiz-document">Document</label>
            {documents.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-navy-700 dark:text-slate-400">
                No processed PDFs yet. Upload one in the Library, then come back to create a quiz from it.
              </p>
            ) : (
              <div className="relative">
                <FileText className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  id="quiz-document"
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
          <label className="label" htmlFor="quiz-description">Description (optional)</label>
          <textarea
            id="quiz-description"
            className="input min-h-[72px] resize-y"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Anything the questions should focus on or avoid"
            maxLength={500}
          />
        </div>

        <div>
          <label className="label">Difficulty</label>
          <SegmentedControl value={difficulty} onChange={setDifficulty} options={DIFFICULTIES} />
        </div>

        <div>
          <label className="label flex items-center gap-1.5"><Hash className="h-3.5 w-3.5" /> Number of questions</label>
          <SegmentedControl
            value={questionCount}
            onChange={setQuestionCount}
            options={QUESTION_COUNTS.map((n) => ({ value: n, label: String(n) }))}
          />
        </div>

        {error && <ErrorBanner message={error} />}

        <div className="flex gap-3 pt-2">
          <Button type="submit" size="md" className="flex-1" disabled={!canGenerate}>
            {generating
              ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating...</>
              : <><Sparkles className="h-4 w-4" /> Generate Quiz</>}
          </Button>
          <Button type="button" variant="ghost" size="md" onClick={onClose} disabled={generating}>Cancel</Button>
        </div>
      </form>
    </ModalShell>
  );
}
