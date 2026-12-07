import { useState } from 'react';
import { Eye, EyeOff, Loader2, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { createNotification } from '@/services/notifications';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import Button from '@/components/ui/Button';
import ErrorBanner from '@/components/ui/ErrorBanner';

export default function PasswordSection() {
  const { user, loading, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const resetFields = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrent(false);
    setShowNew(false);
    setShowConfirm(false);
  };

  const validate = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('All fields are required.');
      return false;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return false;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return false;
    }
    if (currentPassword === newPassword) {
      setError('New password must be different from your current password.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    if (!validate()) return;

    if (!user?.email) {
      setError('User email not available.');
      return;
    }

    setSaving(true);
    try {
      // Verify current password by attempting a sign-in
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      if (signInError) {
        setError('Current password is incorrect.');
        setSaving(false);
        return;
      }

      // Update password
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateError) throw updateError;

      await createNotification({
        title: 'Password updated',
        message: 'Your account password was changed successfully.',
        type: 'security',
        relatedRoute: '/app/settings',
      }).catch(() => {});

      // Success — show message, sign out, then redirect to login
      toast({ title: 'Password updated', message: 'Please sign in again with your new password.', tone: 'success' });
      resetFields();

      // Brief delay so the toast is visible before navigation
      await new Promise((r) => setTimeout(r, 1200));
      await signOut().catch(() => {});
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err?.message || 'Failed to update password.');
      setSaving(false);
    }
  };

  if (loading) {
    return null;
  }

  return (
    <section aria-labelledby="password-section-heading">
      <div className="mb-5">
        <h2
          id="password-section-heading"
          className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2"
        >
          Password &amp; Security
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Change your account password. You will be signed out after a successful change.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Current password */}
        <div>
          <label
            htmlFor="current-password"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Current password
          </label>
          <div className="relative">
            <input
              id="current-password"
              type={showCurrent ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-[#334155] dark:bg-[#172338] dark:text-[#F8FAFC] dark:placeholder-[#A8B4C7]/60 dark:focus:border-[#5365E8] dark:focus:ring-[#5365E8]/25"
              disabled={saving}
              required
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              onClick={() => setShowCurrent((v) => !v)}
              tabIndex={-1}
              aria-label={showCurrent ? 'Hide password' : 'Show password'}
            >
              {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {/* New password */}
        <div>
          <label
            htmlFor="new-password"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            New password
          </label>
          <div className="relative">
            <input
              id="new-password"
              type={showNew ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-[#334155] dark:bg-[#172338] dark:text-[#F8FAFC] dark:placeholder-[#A8B4C7]/60 dark:focus:border-[#5365E8] dark:focus:ring-[#5365E8]/25"
              disabled={saving}
              required
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              onClick={() => setShowNew((v) => !v)}
              tabIndex={-1}
              aria-label={showNew ? 'Hide password' : 'Show password'}
            >
              {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">Minimum 8 characters.</p>
        </div>

        {/* Confirm new password */}
        <div>
          <label
            htmlFor="confirm-password"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Confirm new password
          </label>
          <div className="relative">
            <input
              id="confirm-password"
              type={showConfirm ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 dark:border-[#334155] dark:bg-[#172338] dark:text-[#F8FAFC] dark:placeholder-[#A8B4C7]/60 dark:focus:border-[#5365E8] dark:focus:ring-[#5365E8]/25"
              disabled={saving}
              required
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              onClick={() => setShowConfirm((v) => !v)}
              tabIndex={-1}
              aria-label={showConfirm ? 'Hide password' : 'Show password'}
            >
              {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="pt-1 flex items-center gap-2">
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={saving}
            className="inline-flex items-center gap-2"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? 'Saving…' : 'Change password'}
          </Button>
        </div>
      </form>
    </section>
  );
}
