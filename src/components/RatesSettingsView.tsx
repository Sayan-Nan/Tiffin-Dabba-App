import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Cloud, Moon, RotateCcw, Sun } from 'lucide-react';
import type { TiffinConfig } from '../types';
import { formatINR } from '../utils/billing';
import type { ThemeMode } from '../utils/theme';
import { PWAInstallButton } from './PWAInstallButton';

interface RatesSettingsViewProps {
  config: TiffinConfig;
  user: User | null;
  authBusy: boolean;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  onSaveConfig: (next: TiffinConfig) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onResetDemoData: () => void;
}

export function RatesSettingsView({
  config,
  user,
  authBusy,
  theme,
  onChangeTheme,
  onSaveConfig,
  onSignIn,
  onSignOut,
  onResetDemoData,
}: RatesSettingsViewProps) {
  const [serviceName, setServiceName] = useState(config.serviceName);
  const [vegMealPrice, setVegMealPrice] = useState(String(config.vegMealPrice));
  const [defaultVegCount, setDefaultVegCount] = useState(String(config.defaultVegCount));
  const [nonVegMealPrice, setNonVegMealPrice] = useState(String(config.nonVegMealPrice));
  const [defaultNonVegSundayCount, setDefaultNonVegSundayCount] = useState(
    String(config.defaultNonVegSundayCount),
  );
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setServiceName(config.serviceName);
    setVegMealPrice(String(config.vegMealPrice));
    setDefaultVegCount(String(config.defaultVegCount));
    setNonVegMealPrice(String(config.nonVegMealPrice));
    setDefaultNonVegSundayCount(String(config.defaultNonVegSundayCount));
  }, [config]);

  const parsedVegPrice = Number(vegMealPrice);
  const parsedVegCount = Number(defaultVegCount);
  const parsedNonVegPrice = Number(nonVegMealPrice);
  const parsedNonVegCount = Number(defaultNonVegSundayCount);

  const previewStandardDay =
    Number.isFinite(parsedVegPrice) && Number.isFinite(parsedVegCount)
      ? Math.max(0, parsedVegPrice * parsedVegCount)
      : 0;
  const previewSundayNonVeg =
    Number.isFinite(parsedNonVegPrice) && Number.isFinite(parsedNonVegCount)
      ? Math.max(0, parsedNonVegPrice * parsedNonVegCount)
      : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);

    const trimmedName = serviceName.trim();
    if (!trimmedName) {
      setError('Please enter a name for your tiffin service.');
      return;
    }
    if (!Number.isFinite(parsedVegPrice) || parsedVegPrice < 0 || parsedVegPrice > 10000) {
      setError('Vegetarian meal price must be between ₹0 and ₹10,000.');
      return;
    }
    if (!Number.isFinite(parsedNonVegPrice) || parsedNonVegPrice < 0 || parsedNonVegPrice > 10000) {
      setError('Non-veg meal price must be between ₹0 and ₹10,000.');
      return;
    }
    if (!Number.isInteger(parsedVegCount) || parsedVegCount < 0 || parsedVegCount > 20) {
      setError('Default daily veg meal count must be a whole number from 0 to 20.');
      return;
    }
    if (!Number.isInteger(parsedNonVegCount) || parsedNonVegCount < 0 || parsedNonVegCount > 20) {
      setError('Sunday non-veg preset count must be a whole number from 0 to 20.');
      return;
    }

    onSaveConfig({
      serviceName: trimmedName.slice(0, 80),
      vegMealPrice: Math.round(parsedVegPrice * 100) / 100,
      nonVegMealPrice: Math.round(parsedNonVegPrice * 100) / 100,
      defaultVegCount: parsedVegCount,
      defaultNonVegSundayCount: parsedNonVegCount,
    });
    setSavedNotice('Rates updated');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Subscription Rates Form */}
      <form
        noValidate
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-800">
          <h2 className="font-display text-xl font-bold text-gray-900 dark:text-gray-100">
            Subscription rates & defaults
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Any day without a logged exception automatically bills at your default vegetarian lunch count.
          </p>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="px-4 py-3 text-sm text-[#991B1B] dark:text-red-300 bg-[#FEF2F2] dark:bg-red-950/40 border border-[#FECACA] dark:border-red-900 rounded-lg"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="service-name" className="block text-sm font-medium text-gray-900 dark:text-gray-100">
              Tiffin service name
            </label>
            <input
              id="service-name"
              type="text"
              maxLength={80}
              value={serviceName}
              onChange={(e) => {
                setServiceName(e.target.value);
                setSavedNotice(null);
              }}
              className="w-full px-3.5 py-2.5 min-h-[44px] text-sm bg-gray-50 dark:bg-[#0E1520] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 focus:bg-white dark:focus:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 dark:focus:ring-[#4ADE80]/25 focus:border-[#14532D] dark:focus:border-[#4ADE80]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="veg-price" className="block text-sm font-medium text-gray-900 dark:text-gray-100">
                Veg meal price (INR)
              </label>
              <input
                id="veg-price"
                type="number"
                min={0}
                max={10000}
                step="1"
                value={vegMealPrice}
                onChange={(e) => {
                  setVegMealPrice(e.target.value);
                  setSavedNotice(null);
                }}
                className="w-full px-3.5 py-2.5 min-h-[44px] font-mono tabular-nums text-sm bg-gray-50 dark:bg-[#0E1520] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 focus:bg-white dark:focus:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 dark:focus:ring-[#4ADE80]/25 focus:border-[#14532D] dark:focus:border-[#4ADE80]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="default-veg-count" className="block text-sm font-medium text-gray-900 dark:text-gray-100">
                Default daily veg meals
              </label>
              <input
                id="default-veg-count"
                type="number"
                min={0}
                max={20}
                step="1"
                value={defaultVegCount}
                onChange={(e) => {
                  setDefaultVegCount(e.target.value);
                  setSavedNotice(null);
                }}
                className="w-full px-3.5 py-2.5 min-h-[44px] font-mono tabular-nums text-sm bg-gray-50 dark:bg-[#0E1520] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 focus:bg-white dark:focus:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 dark:focus:ring-[#4ADE80]/25 focus:border-[#14532D] dark:focus:border-[#4ADE80]"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 font-mono tabular-nums">
                Standard day total: {formatINR(previewStandardDay)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-gray-100 dark:border-gray-800">
            <div className="space-y-1.5">
              <label htmlFor="nonveg-price" className="block text-sm font-medium text-gray-900 dark:text-gray-100">
                Non-veg meal price (INR)
              </label>
              <input
                id="nonveg-price"
                type="number"
                min={0}
                max={10000}
                step="1"
                value={nonVegMealPrice}
                onChange={(e) => {
                  setNonVegMealPrice(e.target.value);
                  setSavedNotice(null);
                }}
                className="w-full px-3.5 py-2.5 min-h-[44px] font-mono tabular-nums text-sm bg-gray-50 dark:bg-[#0E1520] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 focus:bg-white dark:focus:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 dark:focus:ring-[#4ADE80]/25 focus:border-[#14532D] dark:focus:border-[#4ADE80]"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                ₹135 per meal equals ₹270 for two non-veg meals.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sunday-nonveg-count" className="block text-sm font-medium text-gray-900 dark:text-gray-100">
                Sunday non-veg preset count
              </label>
              <input
                id="sunday-nonveg-count"
                type="number"
                min={0}
                max={20}
                step="1"
                value={defaultNonVegSundayCount}
                onChange={(e) => {
                  setDefaultNonVegSundayCount(e.target.value);
                  setSavedNotice(null);
                }}
                className="w-full px-3.5 py-2.5 min-h-[44px] font-mono tabular-nums text-sm bg-gray-50 dark:bg-[#0E1520] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 focus:bg-white dark:focus:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 dark:focus:ring-[#4ADE80]/25 focus:border-[#14532D] dark:focus:border-[#4ADE80]"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 font-mono tabular-nums">
                Sunday preset total: {formatINR(previewSundayNonVeg)}
              </p>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-gray-50 dark:bg-[#0E1520] border-t border-gray-200 dark:border-gray-800 flex items-center justify-between gap-4">
          <span role="status" className="text-xs font-medium text-[#14532D] dark:text-[#4ADE80]">
            {savedNotice ?? ''}
          </span>
          <button
            type="submit"
            className="px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-[#15803D] dark:hover:bg-[#16A34A] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Save Rates
          </button>
        </div>
      </form>

      {/* Install App, Appearance, Cloud Sync & Local Data Controls */}
      <div className="lg:col-span-5 space-y-6">
        <PWAInstallButton variant="card" />

        {/* Appearance Theme Card */}
        <div className="bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 rounded-xl p-6 space-y-4">
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-gray-900 dark:text-gray-100">
              Appearance
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
              Choose how TiffinLedger looks on this device. Printed and PDF invoices always use crisp white paper.
            </p>
          </div>

          <div
            role="group"
            aria-label="Color theme"
            className="grid grid-cols-2 gap-2 p-1 bg-gray-100 dark:bg-gray-900 rounded-lg"
          >
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              aria-pressed={theme === 'light'}
              className={`inline-flex items-center justify-center gap-2 px-3 py-2 min-h-[40px] text-xs font-semibold rounded-md transition-colors ${
                theme === 'light'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Sun className="w-4 h-4" aria-hidden="true" />
              <span>Light</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={`inline-flex items-center justify-center gap-2 px-3 py-2 min-h-[40px] text-xs font-semibold rounded-md transition-colors ${
                theme === 'dark'
                  ? 'bg-gray-800 text-gray-100 shadow-xs'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Moon className="w-4 h-4" aria-hidden="true" />
              <span>Dark</span>
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 rounded-xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Cloud className="w-5 h-5 text-[#14532D] dark:text-[#4ADE80] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h3 className="font-display text-base font-bold text-gray-900 dark:text-gray-100">
                Multi-device cloud sync
              </h3>
              {user ? (
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                  Signed in as <span className="font-medium text-gray-900 dark:text-gray-100">{user.email}</span>. Your
                  rates, daily exceptions, and settled bills sync automatically across mobile and web.
                </p>
              ) : (
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                  Currently saving locally in this browser. Sign in with Google to sync your household
                  tiffin ledger across phone and desktop.
                </p>
              )}
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              disabled={authBusy}
              className="w-full px-4 py-2.5 min-h-[44px] text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50"
            >
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="w-full px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-[#15803D] dark:hover:bg-[#16A34A] rounded-lg transition-colors disabled:opacity-50"
            >
              {authBusy ? 'Signing in...' : 'Sign in with Google'}
            </button>
          )}
        </div>

        {!user && (
          <div className="bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 rounded-xl p-6 space-y-3">
            <h3 className="font-display text-base font-bold text-gray-900 dark:text-gray-100">
              Sample workspace
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
              Restore the default ₹90 veg / ₹270 Sunday non-veg rates and sample monthly entries.
            </p>
            {confirmReset ? (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onResetDemoData();
                    setConfirmReset(false);
                  }}
                  className="px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-4 py-2 min-h-[40px] text-xs font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-medium text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset sample data</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
