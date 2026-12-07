/**
 * OAuth callback handler.
 * Supabase redirects here after a successful OAuth sign-in (e.g. Google).
 * Correctly exchanges the PKCE authorization code (?code=...) or implicit hash token
 * for an authenticated session.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    // 1. Inspect URL search params and hash fragment for errors or codes
    const url = new URL(window.location.href);
    const code = url.searchParams.get('code');
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const rawError = url.searchParams.get('error_description')
      || hashParams.get('error_description')
      || url.searchParams.get('error')
      || hashParams.get('error');

    if (rawError) {
      const friendlyError = decodeURIComponent(rawError.replace(/\+/g, ' '));
      setError(`Authentication failed: ${friendlyError}`);
      setTimeout(() => {
        if (mounted) navigate('/login', { replace: true });
      }, 4000);
      return;
    }

    // 2. If PKCE authorization code is present, explicitly exchange it
    if (code) {
      supabase.auth.exchangeCodeForSession(code)
        .then(({ data, error: exchangeErr }) => {
          if (!mounted) return;
          if (exchangeErr) {
            setError(exchangeErr.message || 'Failed to complete Google sign-in.');
            setTimeout(() => navigate('/login', { replace: true }), 3500);
            return;
          }
          if (data?.session) {
            navigate('/app', { replace: true });
          }
        })
        .catch((err) => {
          if (!mounted) return;
          setError(err.message || 'Error exchanging authorization code.');
          setTimeout(() => navigate('/login', { replace: true }), 3500);
        });
      return;
    }

    // 3. Fallback: Check existing session or listen for implicit hash token
    supabase.auth.getSession().then(({ data, error: sessionErr }) => {
      if (!mounted) return;
      if (sessionErr) {
        setError(sessionErr.message);
        setTimeout(() => navigate('/login', { replace: true }), 3500);
        return;
      }
      if (data?.session) {
        navigate('/app', { replace: true });
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (session) {
        navigate('/app', { replace: true });
      }
    });

    // 4. Timeout: if no session or error after 6 seconds, return to login
    const timer = setTimeout(() => {
      if (!mounted) return;
      supabase.auth.getSession().then(({ data }) => {
        if (!data?.session) {
          setError('Sign-in timed out. Please try again.');
          setTimeout(() => navigate('/login', { replace: true }), 2500);
        }
      });
    }, 6000);

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
      clearTimeout(timer);
    };
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-navy-950 p-4">
      <div className="card p-8 max-w-sm w-full flex flex-col items-center gap-4 text-center">
        {error ? (
          <>
            <AlertCircle className="h-8 w-8 text-rose-500" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{error}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Redirecting to sign in...</p>
          </>
        ) : (
          <>
            <Loader2 className="h-8 w-8 animate-spin text-violet-500" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Completing sign in…</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Please wait while we verify your account.</p>
          </>
        )}
      </div>
    </div>
  );
}
