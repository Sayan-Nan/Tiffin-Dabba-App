import { CalendarDays, ClipboardList, ReceiptText, SlidersHorizontal, Cloud, LogOut, Moon, Sun } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppView } from '../types';
import type { ThemeMode } from '../utils/theme';
import { PWAInstallButton } from './PWAInstallButton';

interface TopNavProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  user: User | null;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const NAV_ITEMS: { id: AppView; label: string; mobileLabel: string; icon: typeof CalendarDays }[] = [
  { id: 'calendar', label: 'Calendar', mobileLabel: 'Calendar', icon: CalendarDays },
  { id: 'log', label: 'Daily Log', mobileLabel: 'Log', icon: ClipboardList },
  { id: 'bill', label: 'Monthly Bill', mobileLabel: 'Bill', icon: ReceiptText },
  { id: 'rates', label: 'Rates', mobileLabel: 'Rates', icon: SlidersHorizontal },
];

export function TopNav({
  activeView,
  onChangeView,
  user,
  authBusy,
  onSignIn,
  onSignOut,
  theme,
  onToggleTheme,
}: TopNavProps) {
  const firstName = user?.displayName?.split(' ')[0] ?? 'Account';
  const isDark = theme === 'dark';

  return (
    <>
      {/* Desktop & Mobile Top Navigation Bar */}
      <header className="no-print sticky top-0 z-30 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[52px] md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Custom app icon + single-line brand wordmark */}
          <button
            type="button"
            onClick={() => onChangeView('calendar')}
            className="inline-flex items-center gap-2.5 font-display text-lg md:text-xl font-bold tracking-tight text-gray-900 dark:text-gray-100 hover:text-[#14532D] dark:hover:text-[#4ADE80] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14532D] rounded-lg"
          >
            <img
              src="/pwa-192x192.png"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-7 h-7 md:w-8 md:h-8 rounded-lg shrink-0 shadow-xs"
            />
            <span>TiffinLedger</span>
          </button>

          {/* Zone 2: Clean single-line text links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] ${
                    isActive
                      ? 'text-[#14532D] dark:text-[#4ADE80]'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#14532D] dark:bg-[#4ADE80]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Install CTA (when installable) + Theme icon toggle + Single primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                aria-label={`Sign out ${firstName}`}
                className="inline-flex items-center gap-2 px-3 py-2 min-h-[40px] text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <LogOut className="w-4 h-4 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                <span className="hidden sm:inline">Sign out ({firstName})</span>
                <span className="sm:hidden">Sign out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={authBusy}
                className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 min-h-[40px] text-xs sm:text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] dark:bg-[#15803D] dark:hover:bg-[#16A34A] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Cloud className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">{authBusy ? 'Signing in...' : 'Sign in to Sync'}</span>
                <span className="sm:hidden">{authBusy ? 'Signing in...' : 'Sign in'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Tab Bar (64px; combined with 52px top bar = 116px < 15% of 844px) */}
      <nav
        aria-label="Mobile navigation"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md border-t border-gray-200 dark:border-gray-800"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center min-h-[44px] gap-1 transition-colors ${
                  isActive
                    ? 'text-[#14532D] dark:text-[#4ADE80]'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
                <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
