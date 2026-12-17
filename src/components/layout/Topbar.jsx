import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Search, Settings, LogOut, ChevronDown, Lock } from 'lucide-react';
import ThemeToggle from '@/components/ui/ThemeToggle';
import NotificationBell from '@/components/layout/NotificationBell';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/cn';

export default function Topbar({ onMenuClick, title, isExamActive = false }) {
  const { profile, user, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const displayName = profile?.full_name || user?.email || 'User';
  const initials = getInitials(profile?.full_name, user?.email);

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    setMenuOpen(false);
    try {
      await signOut();
      navigate('/', { replace: true });
    } catch {
      navigate('/', { replace: true });
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 dark:border-[#334155] bg-white/80 dark:bg-[#141F32]/90 backdrop-blur-md px-4 lg:px-6">
      <button
        onClick={onMenuClick}
        className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {title && (
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100 truncate hidden sm:block">
          {title}
        </h1>
      )}

      <div className="ml-auto flex items-center gap-2">
        {isExamActive ? (
          <div className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
            <Lock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            <span>Test in progress</span>
          </div>
        ) : (
          <>
            <div className="hidden md:flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-[#172338] dark:border dark:border-[#334155] px-3 py-2 w-64">
              <Search className="h-4 w-4 text-slate-400 dark:text-[#A8B4C7]" />
              <input
                type="text"
                placeholder="Search..."
                className="bg-transparent text-sm outline-none flex-1 text-slate-700 dark:text-[#F8FAFC] placeholder-slate-400 dark:placeholder-[#A8B4C7]/60"
              />
            </div>
            <NotificationBell />
          </>
        )}
        <ThemeToggle />

        {/* User menu */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-2 rounded-xl pl-2 pr-2.5 py-1.5 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
            aria-label="User menu"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--accent-foreground)] text-sm font-semibold shrink-0" style={{ backgroundColor: 'var(--accent)' }}>
              {initials}
            </div>
            <span className="hidden sm:block text-sm font-medium text-slate-700 dark:text-slate-200 max-w-[120px] truncate">
              {displayName}
            </span>
            <ChevronDown className={cn('h-4 w-4 text-slate-400 transition-transform', menuOpen && 'rotate-180')} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 shadow-card dark:shadow-card-dark py-1.5 z-50">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-navy-800 mb-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{displayName}</p>
                {user?.email && <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>}
              </div>
              {!isExamActive && (
                <button
                  onClick={() => { setMenuOpen(false); navigate('/app/settings'); }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800 transition-colors"
                >
                  <Settings className="h-4 w-4" />
                  Settings
                </button>
              )}
              <button
                onClick={handleSignOut}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function getInitials(fullName, email) {
  if (fullName) {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (email) return email.slice(0, 2).toUpperCase();
  return 'U';
}
