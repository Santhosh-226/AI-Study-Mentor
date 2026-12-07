import { useState, useEffect } from 'react';
import { User, Mail, Save, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import Button from '@/components/ui/Button';
import ErrorBanner from '@/components/ui/ErrorBanner';

export default function ProfileSection() {
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Bug 1 fix: sync local input when profile finishes loading from DB.
  // useState initialises before auth restore completes, so profile is null
  // on first render. This effect updates the input once profile arrives.
  useEffect(() => {
    if (profile?.full_name != null) {
      setFullName(profile.full_name);
    }
  }, [profile?.full_name]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');

    const trimmed = fullName.trim();
    if (trimmed.length === 0) {
      setError('Display name cannot be empty.');
      return;
    }
    if (trimmed.length > 100) {
      setError('Display name must be 100 characters or fewer.');
      return;
    }

    setSaving(true);
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          full_name: trimmed,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (updateError) throw updateError;

      await refreshProfile();
      toast({ title: 'Profile saved', tone: 'success' });
    } catch (err) {
      setError(err?.message || 'Failed to save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const isDirty = fullName.trim() !== (profile?.full_name ?? '').trim();

  return (
    <section aria-labelledby="profile-section-heading">
      <div className="mb-5">
        <h2
          id="profile-section-heading"
          className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2"
        >
          <User className="h-4 w-4 text-violet-500" />
          Profile
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Update your display name. Your email address is managed by authentication.
        </p>
      </div>

      <form onSubmit={handleSave} noValidate className="space-y-4">
        {/* Display name */}
        <div>
          <label
            htmlFor="full-name"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Display name
          </label>
          <input
            id="full-name"
            type="text"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (error) setError('');
            }}
            maxLength={100}
            autoComplete="name"
            placeholder="Your full name"
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-[#334155] dark:bg-[#172338] dark:text-[#F8FAFC] dark:placeholder-[#A8B4C7]/60 dark:focus:border-[#5365E8] dark:focus:ring-[#5365E8]/25"
            disabled={saving}
          />
        </div>

        {/* Email — read-only */}
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            <Mail className="inline h-3.5 w-3.5 mr-1 text-slate-400" />
            Email address
          </label>
          <div className="flex items-center gap-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-navy-700 dark:bg-navy-900">
            <span className="text-sm text-slate-500 dark:text-slate-400 select-all">
              {user?.email ?? '—'}
            </span>
            <span className="ml-auto text-xs text-slate-400 dark:text-slate-500 shrink-0">
              Read-only
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            Email changes require re-verification and are not supported here.
          </p>
        </div>

        {error && <ErrorBanner message={error} />}

        <div className="pt-1">
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={saving || !isDirty}
            className="inline-flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </form>
    </section>
  );
}

