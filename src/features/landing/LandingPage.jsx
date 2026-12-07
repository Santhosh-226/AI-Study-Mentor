import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, FileText, CalendarDays, ClipboardList, Brain, TrendingUp, ArrowRight, ChevronDown, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/cn';
import Logo from '@/components/shared/Logo';
import ThemeToggle from '@/components/ui/ThemeToggle';
import HeroIllustration from './HeroIllustration';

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
    icon: ShieldCheck,
    title: 'Private & Structured',
    description: 'Your documents and progress stay private behind row-level security with structured AI output.',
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
  { q: 'What file types are supported?', a: 'PDF documents up to 20 MB. We validate the file type and size on upload and extract text automatically.' },
  { q: 'Do I need my own AI API key?', a: 'No. AI features are powered securely on the server side, so you can start studying right away.' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-navy-950 dark:text-slate-100">
      {/* White navigation header */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-navy-950/90 backdrop-blur-md border-b border-slate-200/80 dark:border-navy-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Logo />
          <nav className="hidden md:flex items-center gap-8" aria-label="Main navigation">
            <a href="#features" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              Features
            </a>
            <a href="#how" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              How it works
            </a>
            <a href="#faq" className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-navy-800 transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
            >
              Start Studying Free
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-blue-50/40 to-slate-50 dark:from-navy-950 dark:via-navy-900/40 dark:to-navy-950">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left column: Copy & CTAs */}
            <div className="lg:col-span-6 text-center lg:text-left">
              <motion.span
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 dark:border-blue-800/60 dark:bg-blue-900/30 dark:text-blue-300 mb-6"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Smart AI Study Workspace
              </motion.span>

              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.05 }}
                className="font-display text-4xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12] text-balance"
              >
                Your Personal{' '}
                <span className="text-blue-600 dark:text-blue-400">AI Study Mentor</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mx-auto lg:mx-0"
              >
                Upload your study documents, get instant AI tutoring grounded in your notes, practice with generated quizzes and flashcards, and follow a personalized study plan built around your exams.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.15 }}
                className="mt-8 flex flex-col sm:flex-row gap-3.5 justify-center lg:justify-start"
              >
                <Link
                  to="/signup"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm sm:text-base font-semibold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 transition-all"
                >
                  Start Studying Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm sm:text-base font-semibold text-slate-800 hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-100 dark:hover:bg-navy-800 transition-colors"
                >
                  Sign In
                </Link>
              </motion.div>
            </div>

            {/* Right column: Animated Student-Learning Illustration */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="lg:col-span-6"
            >
              <HeroIllustration />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">Platform Capabilities</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
              Everything you need to study smarter
            </h2>
            <p className="mt-4 text-slate-600 dark:text-slate-400">
              Six integrated modules working together from your own study materials.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
                className="card p-6 border border-slate-200/80 dark:border-navy-800 hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-lg transition-all"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                  <f.icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{f.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-20 lg:py-24 bg-white dark:bg-navy-900 border-y border-slate-200/70 dark:border-navy-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">Simple Workflow</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">How it works</h2>
            <p className="mt-4 text-slate-600 dark:text-slate-400">Three steps from raw notes to exam readiness.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((s, i) => (
              <div key={s.title} className="relative">
                <div className="flex items-center gap-4 mb-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 dark:bg-blue-600 text-white font-bold text-sm shrink-0">
                    {i + 1}
                  </span>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{s.title}</h3>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 ml-14 leading-relaxed">{s.description}</p>
                {i < steps.length - 1 && (
                  <ArrowRight className="hidden md:block absolute -right-4 top-2.5 h-5 w-5 text-slate-300 dark:text-slate-700" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 lg:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white text-center mb-12">
            Frequently asked questions
          </h2>
          <div className="space-y-4">
            {faqs.map((faq) => (
              <FaqItem key={faq.q} q={faq.q} a={faq.a} />
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl p-8 sm:p-12 text-center bg-gradient-to-br from-slate-900 via-blue-950 to-blue-800 shadow-xl">
            <h2 className="font-display text-3xl font-bold text-white">Ready to study smarter?</h2>
            <p className="mt-3 text-blue-100 max-w-lg mx-auto">
              Create your free account and turn your notes into an interactive study workspace in minutes.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                to="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm sm:text-base font-semibold text-blue-700 hover:bg-blue-50 transition-colors"
              >
                Start Studying Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-xl border border-white/30 px-6 py-3.5 text-sm sm:text-base font-semibold text-white hover:bg-white/10 transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-950 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <Logo compact />
          <p className="text-sm text-slate-500 dark:text-slate-400">Built for students. Powered by AI Study Mentor.</p>
          <div className="flex items-center gap-6">
            <a href="#features" className="text-sm text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors">Features</a>
            <a href="#how" className="text-sm text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors">How it works</a>
            <a href="#faq" className="text-sm text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors">FAQ</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card overflow-hidden border border-slate-200/80 dark:border-navy-800">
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
            <p className="px-5 pb-5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
