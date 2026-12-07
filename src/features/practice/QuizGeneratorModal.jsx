import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Sparkles, RefreshCw, CheckCircle2, FileText, Hash, Clock, ShieldCheck, Play } from 'lucide-react';
import ModalShell from '@/components/ui/ModalShell';
import Button from '@/components/ui/Button';
import SegmentedControl from '@/components/ui/SegmentedControl';
import ErrorBanner from '@/components/ui/ErrorBanner';
import { generateQuiz, saveQuiz } from '@/services/practice';
import { startQuizAttempt } from '@/services/quizSession';

const QUESTION_COUNTS = [5, 10, 15, 20];
const DIFFICULTIES = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

export default function QuizGeneratorModal({ onClose, onSaved, subjects, documents }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState('input');
  const [savedQuiz, setSavedQuiz] = useState(null);
  const [startingMode, setStartingMode] = useState(null);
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

      // Save quiz immediately — do NOT expose answer key/review before the exam!
      const quiz = await saveQuiz({
        title: title.trim(),
        subjectId: subjectId || null,
        documentId: settings.source === 'document' ? settings.documentId : null,
        difficulty: settings.difficulty,
        generationSettings: {
          source: settings.source,
          topic: settings.topic ?? null,
          description: settings.description || null,
          question_count: settings.questionCount,
        },
        questions: generated,
      });

      setSavedQuiz(quiz);
      setPhase('mode_select');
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

  const handleStartMode = async (mode) => {
    if (!savedQuiz || startingMode) return;
    setStartingMode(mode);
    setError('');
    try {
      const { attemptId } = await startQuizAttempt(savedQuiz.id, mode);
      if (onSaved) onSaved(savedQuiz);
      navigate(`/app/practice/attempt/${attemptId}`);
    } catch (err) {
      setError(err.message || 'Could not start the quiz attempt.');
      setStartingMode(null);
    }
  };

  if (phase === 'mode_select') {
    const questionCount = savedQuiz?.question_count ?? questions.length;
    const examMinutes = Math.round((questionCount * 60) / 60);

    return (
      <ModalShell
        title="Quiz Saved! Choose Mode"
        onClose={() => { if (onSaved) onSaved(savedQuiz); }}
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 px-3.5 py-2.5 text-sm text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="font-medium">"{savedQuiz?.title}" has been saved to your library.</span>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300">
            How would you like to start this quiz?
          </p>

          {error && <ErrorBanner message={error} />}

          <div className="grid gap-3 sm:grid-cols-2">
            {/* Practice Mode Card */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 p-4 transition-all hover:border-violet-400 hover:shadow-sm dark:border-navy-700 dark:hover:border-violet-600">
              <div>
                <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                  <ShieldCheck className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                  Practice Mode
                </div>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Study at your own pace without time pressure. Immediate feedback and detailed explanations after every answer.
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="mt-4 w-full"
                onClick={() => handleStartMode('practice')}
                disabled={Boolean(startingMode)}
              >
                {startingMode === 'practice' ? (
                  <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Starting...</>
                ) : (
                  <><Play className="h-3.5 w-3.5" /> Start Practice</>
                )}
              </Button>
            </div>

            {/* Timed Test Mode Card */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 p-4 transition-all hover:border-blue-400 hover:shadow-sm dark:border-navy-700 dark:hover:border-blue-600">
              <div>
                <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                  <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  Timed Test Mode
                </div>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Simulate real exam conditions. Answers are hidden until submission, with a {examMinutes}-minute countdown timer and auto-submit.
                </p>
              </div>
              <Button
                size="sm"
                className="mt-4 w-full"
                onClick={() => handleStartMode('exam')}
                disabled={Boolean(startingMode)}
              >
                {startingMode === 'exam' ? (
                  <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Starting...</>
                ) : (
                  <><Play className="h-3.5 w-3.5" /> Start Timed Test</>
                )}
              </Button>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => { if (onSaved) onSaved(savedQuiz); }}
              disabled={Boolean(startingMode)}
            >
              Done (Go to Library)
            </Button>
          </div>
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
