import { useState } from 'react';
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { invokeEdgeFunction } from '@/services/edgeFunctions';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import Button from '@/components/ui/Button';
import ModalShell from '@/components/ui/ModalShell';

const CONFIRM_WORD = 'DELETE';

export default function DangerZoneSection() {
  const { signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [showModal, setShowModal] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const confirmed = inputValue === CONFIRM_WORD;

  const openModal = () => {
    setInputValue('');
    setError('');
    setShowModal(true);
  };

  const closeModal = () => {
    if (deleting) return; // prevent close while in-flight
    setShowModal(false);
    setInputValue('');
    setError('');
  };

  const handleDelete = async () => {
    if (!confirmed || deleting) return;
    setDeleting(true);
    setError('');

    try {
      await invokeEdgeFunction('account-delete', {});

      // Server confirmed deletion — sign out client side and redirect
      await signOut().catch(() => {}); // best-effort; session may already be gone
      navigate('/login', { replace: true });
      toast({ title: 'Account deleted', message: 'Your account has been permanently deleted.', tone: 'success' });
    } catch (err) {
      setError(err?.message || 'Account deletion failed. Please try again.');
      setDeleting(false);
    }
  };

  return (
    <section aria-labelledby="danger-zone-heading">
      <div className="mb-5 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-rose-500 mt-0.5 shrink-0" />
        <div>
          <h2
            id="danger-zone-heading"
            className="text-base font-semibold text-rose-600 dark:text-rose-400"
          >
            Danger Zone
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Permanently delete your account and all associated data. This action cannot be undone.
          </p>
        </div>
      </div>

      <Button
        variant="primary"
        size="md"
        className="!bg-rose-600 hover:!bg-rose-700 focus-visible:!ring-rose-500"
        onClick={openModal}
      >
        <Trash2 className="h-4 w-4" />
        Delete my account
      </Button>

      {showModal && (
        <ModalShell
          title="Delete your account?"
          onClose={closeModal}
          maxWidth="max-w-md"
        >
          <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
            <p>
              This will permanently delete <strong>all</strong> your data, including:
            </p>
            <ul className="list-disc list-inside space-y-1 rounded-xl bg-rose-50 dark:bg-rose-900/20 px-4 py-3 text-rose-800 dark:text-rose-300">
              <li>Your profile and all subjects</li>
              <li>All uploaded documents and files</li>
              <li>All quizzes, attempts, and flashcard decks</li>
              <li>All study plans, tasks, and chat history</li>
            </ul>
            <p className="font-medium text-slate-900 dark:text-white">
              This action is permanent and cannot be undone.
            </p>

            <div>
              <label
                htmlFor="delete-confirm"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Type <span className="font-mono font-bold text-rose-600 dark:text-rose-400">{CONFIRM_WORD}</span> to confirm
              </label>
              <input
                id="delete-confirm"
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={deleting}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 dark:border-[#334155] dark:bg-[#172338] dark:text-[#F8FAFC]"
                placeholder="DELETE"
                autoComplete="off"
                autoCorrect="off"
                spellCheck="false"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-900/20 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <Button
                variant="secondary"
                size="md"
                className="flex-1"
                onClick={closeModal}
                disabled={deleting}
              >
                Cancel
              </Button>
              <Button
                size="md"
                className="flex-1 !bg-rose-600 hover:!bg-rose-700 focus-visible:!ring-rose-500"
                disabled={!confirmed || deleting}
                onClick={handleDelete}
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Deleting…
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Delete account
                  </>
                )}
              </Button>
            </div>
          </div>
        </ModalShell>
      )}
    </section>
  );
}
