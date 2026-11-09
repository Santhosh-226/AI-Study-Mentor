import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, FileText, CalendarDays, ClipboardList, Brain, TrendingUp, ArrowRight, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';
import Logo from '@/components/shared/Logo';
import ThemeToggle from '@/components/ui/ThemeToggle';

const features = [
  {
    icon: Brain,
    title: 'AI Tutor',
    description: 'Ask questions about your uploaded documents and get grounded, cited answers instantly.',
  },
  {
    icon: FileText,
    title: 'Document Library',
    description: 'Upload PDFs, extract text automatically, and chat with your study materials in context.',
  },
  {
    icon: CalendarDays,
    title: 'Study Planner',
    description: 'Generate personalized study schedules based on your exam dates and available hours.',
  },
  {
    icon: ClipboardList,
    title: 'Practice Center',
    description: 'Create MCQs, flashcards, and timed mock tests from your own materials.',
  },
  {
    icon: TrendingUp,
    title: 'Progress Tracking',
    description: 'See quiz trends, weak topics, and study streaks drawn from your real activity.',
  },
  {
    icon: Sparkles,
    title: 'Gemini-Powered',
    description: 'Every AI feature runs on Google Gemini with structured, validated output.',
  },
];

const steps = [
  { title: 'Upload your materials', description: 'Drag in PDFs of your notes, textbooks, or lectures. We extract the text and store it privately.' },
  { title: 'Ask and practice', description: 'Chat with an AI tutor grounded in your documents, or generate quizzes and flashcards from them.' },
  { title: 'Plan and track', description: 'Build a study schedule around your exams, mark tasks done, and watch your progress grow.' },
];

const faqs = [
  { q: 'How does the AI tutor work?', a: 'Upload a PDF and the AI tutor reads it. Your questions are answered using the document content, with citations back to the relevant pages.' },
  { q: 'Are my documents private?', a: 'Yes. Files are stored in private Supabase Storage and locked behind row-level security so only you can see them.' },
  { q: 'What file types are supported?', a: 'PDF documents up to a size limit you can configure. We validate the type and size on upload.' },
  { q: 'Do I need a Gemini API key?', a: 'A Gemini API key is configured on the server side to power AI features. You never need to enter one yourself.' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950">
      {/* Nav */}
      <nav className="sticky top-0 z-40 backdrop-blur-md bg-white/80 dark:bg-navy-950/80 border-b border-slate-200 dark:border-navy-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Logo />
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-300 transition-colors">Features</a>
            <a href="#how" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-300 transition-colors">How it works</a>
            <a href="#faq" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-300 transition-colors">FAQ</a>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/login" className="btn-ghost hidden sm:inline-flex">Sign in</Link>
            <Link to="/signup" className="btn-primary">Get started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden bg-grid">
        <div className="absolute inset-0 bg-gradient-to-b from-violet-50/50 via-transparent to-transparent dark:from-violet-950/20 pointer-events-none" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="text-center max-w-3xl mx-auto">
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="badge bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300 mb-6"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Powered by Google Gemini
            </motion.span>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.05 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-900 dark:text-white text-balance"
            >
              Your personal <span className="text-violet-600 dark:text-violet-400">AI study mentor</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="mt-6 text-lg text-slate-600 dark:text-slate-400 text-balance max-w-2xl mx-auto"
            >
              Upload your documents, ask questions, generate quizzes, and build a personalized study schedule — all in one place.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.15 }}
              className="mt-8 flex flex-col sm:flex-row gap-3 justify-center"
            >
              <Link to="/signup" className="btn-primary btn-lg">
                Start studying free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="btn-secondary btn-lg">Sign in</Link>
            </motion.div>
          </div>

          {/* Hero preview card */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-16 max-w-4xl mx-auto"
          >
            <div className="card p-2 shadow-2xl">
              <div className="flex items-center gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-navy-800">
                <div className="flex gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-rose-400" />
                  <span className="h-3 w-3 rounded-full bg-amber-400" />
                  <span className="h-3 w-3 rounded-full bg-emerald-400" />
                </div>
                <span className="text-xs text-slate-400 ml-2">AI Study Mentor — Dashboard</span>
              </div>
              <div className="grid grid-cols-3 gap-4 p-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="space-y-3">
                    <div className="skeleton h-4 w-3/4" />
                    <div className="skeleton h-20 w-full" />
                    <div className="skeleton h-4 w-1/2" />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Feature carousel */}
      <section id="features" className="py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">Everything you need to study smarter</h2>
            <p className="mt-4 text-slate-600 dark:text-slate-400">Six integrated modules working from one set of documents.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
                className="card p-6 hover:shadow-glow transition-shadow"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-900/30">
                  <f.icon className="h-6 w-6 text-violet-600 dark:text-violet-400" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{f.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-20 lg:py-24 bg-white dark:bg-navy-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">How it works</h2>
            <p className="mt-4 text-slate-600 dark:text-slate-400">Three steps from notes to mastery.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((s, i) => (
              <div key={s.title} className="relative">
                <div className="flex items-center gap-4 mb-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white font-bold text-sm">{i + 1}</span>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{s.title}</h3>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 ml-14">{s.description}</p>
                {i < steps.length - 1 && (
                  <ArrowRight className="hidden md:block absolute -right-4 top-2 h-5 w-5 text-slate-300 dark:text-slate-700" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 lg:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white text-center mb-14">Frequently asked questions</h2>
          <div className="space-y-4">
            {faqs.map((faq) => (
              <FaqItem key={faq.q} q={faq.q} a={faq.a} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="card p-10 text-center bg-gradient-to-br from-violet-600 to-navy-700 border-0">
            <h2 className="text-3xl font-bold text-white">Ready to study smarter?</h2>
            <p className="mt-3 text-violet-100">Create your free account and start in minutes.</p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/signup" className="btn bg-white text-violet-700 hover:bg-violet-50 btn-lg">
                Get started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="btn border-2 border-white/30 text-white hover:bg-white/10 btn-lg">Sign in</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-navy-800 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <Logo compact />
          <p className="text-sm text-slate-500 dark:text-slate-400">Built for students. Powered by Gemini.</p>
          <div className="flex items-center gap-6">
            <a href="#features" className="text-sm text-slate-500 hover:text-violet-600 dark:text-slate-400 dark:hover:text-violet-300 transition-colors">Features</a>
            <a href="#how" className="text-sm text-slate-500 hover:text-violet-600 dark:text-slate-400 dark:hover:text-violet-300 transition-colors">How it works</a>
            <a href="#faq" className="text-sm text-slate-500 hover:text-violet-600 dark:text-slate-400 dark:hover:text-violet-300 transition-colors">FAQ</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-4 p-5 text-left"
      >
        <span className="font-semibold text-slate-900 dark:text-white">{q}</span>
        <ChevronDown className={cn('h-5 w-5 text-slate-400 transition-transform shrink-0', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <p className="px-5 pb-5 text-sm text-slate-600 dark:text-slate-400">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
