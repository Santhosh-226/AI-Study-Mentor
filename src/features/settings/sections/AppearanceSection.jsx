import { useState, useEffect } from 'react';
import { Palette, Moon, Sun, Monitor, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/components/ui/Toast';
import ErrorBanner from '@/components/ui/ErrorBanner';

const THEME_OPTIONS = [
  {
    value: 'light',
    label: 'Light',
    description: 'Clean white interface',
    Icon: Sun,
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Easy on the eyes',
    Icon: Moon,
  },
  {
    value: 'system',
    label: 'System',
    description: 'Follows OS preference',
    Icon: Monitor,
  },
];

export default function AppearanceSection() {
  const { user, profile, refreshProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  // Resolve the effective DB theme.
  // 'system' is a UI-only concept; DB only stores 'light' or 'dark'.
  // We show 'system' selected when no explicit DB preference is set.
  const resolveUiSelection = () => {
    const dbPref = profile?.theme_preference;
    if (dbPref === 'light' || dbPref === 'dark') return dbPref;
    return 'system';
  };

  const [selected, setSelected] = useState(resolveUiSelection);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Bug 2 fix: sync selected card when profile finishes loading from DB.
  // useState initialises before auth restore completes, so profile is null
  // on first render and resolveUiSelection() returns 'system' as a fallback.
  // This effect corrects the selection once the real preference arrives.
  useEffect(() => {
    const pref = profile?.theme_preference;
    if (pref === 'light' || pref === 'dark') setSelected(pref);
    else setSelected('system');
  }, [profile?.theme_preference]);

  const handleSelect = async (value) => {
    if (value === selected) return;
    setError('');
    setSelected(value);

    // Apply immediately in the browser
    if (value === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setTheme(prefersDark ? 'dark' : 'light');
    } else {
      setTheme(value);
    }

    // Persist to DB (store 'dark' as fallback when 'system' is chosen)
    const dbValue = value === 'system'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : value;

    if (!user?.id) return;
    setSaving(true);
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          theme_preference: dbValue,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (updateError) throw updateError;

      await refreshProfile();
      toast({ title: 'Appearance saved', tone: 'success' });
    } catch (err) {
      setError(err?.message || 'Failed to save appearance preference.');
      // Revert UI selection on failure
      setSelected(resolveUiSelection());
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="appearance-section-heading">
      <div className="mb-5">
        <h2
          id="appearance-section-heading"
          className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2"
        >
          <Palette className="h-4 w-4 text-violet-500" />
          Appearance
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Choose your preferred color theme. Your selection is saved to your account and
          applied on every device.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Theme selection">
        {THEME_OPTIONS.map(({ value, label, description, Icon }) => {
          const active = selected === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={saving}
              onClick={() => handleSelect(value)}
              className={`relative flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                active
                  ? 'border-violet-500 bg-violet-50 dark:border-violet-500 dark:bg-violet-900/20'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-800 dark:hover:border-navy-600 dark:hover:bg-navy-700'
              }`}
            >
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                  active
                    ? 'bg-violet-600 text-white'
                    : 'bg-slate-100 text-slate-500 dark:bg-navy-700 dark:text-slate-400'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <p
                  className={`text-sm font-semibold ${
                    active
                      ? 'text-violet-700 dark:text-violet-300'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {label}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>
              </div>
              {active && (
                <span className="absolute top-3 right-3 flex h-4 w-4 items-center justify-center rounded-full bg-violet-600">
                  <svg className="h-2.5 w-2.5 text-white" viewBox="0 0 10 10" fill="currentColor">
                    <path d="M8.5 2.5L4 7 1.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  </svg>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {saving && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Loader2 className="h-3 w-3 animate-spin" />
          Saving preference…
        </p>
      )}

      {error && <div className="mt-3"><ErrorBanner message={error} /></div>}

      <p className="mt-4 text-xs text-slate-400 dark:text-slate-500">
        Current applied theme: <span className="font-medium">{theme}</span>
      </p>
    </section>
  );
}

