import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { PanelLeftClose, PanelLeftOpen, Lock } from 'lucide-react';
import { cn } from '@/lib/cn';
import Logo from '@/components/shared/Logo';
import { navItems } from './navConfig';

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen, isExamActive = false }) {
  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed lg:sticky top-0 z-50 h-screen bg-white dark:bg-[#141F32] border-r border-slate-200 dark:border-[#334155] transition-[width,transform] duration-300 flex flex-col',
          collapsed ? 'lg:w-[72px]' : 'lg:w-64',
          mobileOpen ? 'w-64 translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-200 dark:border-[#334155] shrink-0">
          {!collapsed && <Logo className="overflow-hidden" />}
          {collapsed && (
            <div className="mx-auto">
              <Logo showText={false} />
            </div>
          )}
        </div>

        {/* When a timed test is active, lock and hide navigation links */}
        {isExamActive ? (
          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-3">
            {!collapsed ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 dark:border-amber-800/60 dark:bg-amber-900/20 dark:text-amber-200">
                <div className="flex items-center gap-2 font-semibold">
                  <Lock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  Navigation Locked
                </div>
                <p className="mt-2 text-slate-600 dark:text-slate-400 leading-relaxed">
                  You are in an active timed test. Sidebar navigation is locked until you submit or finish your test.
                </p>
              </div>
            ) : (
              <div className="flex justify-center py-4" title="Navigation locked during timed test">
                <Lock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
            )}
          </div>
        ) : (
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/app'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    collapsed && 'lg:justify-center',
                    isActive
                      ? 'bg-[var(--accent-light)] text-[var(--accent)] dark:bg-[var(--accent-muted)] dark:text-[var(--accent)]'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-[#A8B4C7] dark:hover:bg-[#26354B] dark:hover:text-[#F8FAFC]'
                  )
                }
                title={collapsed ? item.label : undefined}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            ))}
          </nav>
        )}

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex items-center gap-3 px-3 py-2.5 mx-3 mb-3 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-[#A8B4C7] dark:hover:bg-[#26354B] dark:hover:text-[#F8FAFC] rounded-xl transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-5 w-5 mx-auto" />
          ) : (
            <>
              <PanelLeftClose className="h-5 w-5 shrink-0" />
              <span className="truncate">Collapse</span>
            </>
          )}
        </button>
      </aside>
    </>
  );
}
