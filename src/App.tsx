import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  deleteMealEntryFromCloud,
  saveMealEntryToCloud,
  saveMonthlyBillToCloud,
  saveUserConfig,
  subscribeMonthEntries,
  subscribeMonthlyBill,
  subscribeUserConfig,
  syncLocalEntriesToCloudIfEmpty,
} from './services/firestoreSync';
import type {
  AppView,
  BillScope,
  MealEntry,
  MonthlyBillRecord,
  TiffinConfig,
} from './types';
import {
  buildMonthDays,
  calculateMonthlyBill,
  getTodayDateKey,
  isDefaultSubscriptionEntry,
  shiftMonthKey,
} from './utils/billing';
import {
  loadLocalWorkspace,
  resetLocalWorkspaceToDemo,
  saveLocalBills,
  saveLocalConfig,
  saveLocalEntries,
} from './utils/storage';
import { applyTheme, getInitialTheme, type ThemeMode } from './utils/theme';
import { CalendarGrid } from './components/CalendarGrid';
import { DailyLogView } from './components/DailyLogView';
import { DayEditorPanel } from './components/DayEditorPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MonthToolbar } from './components/MonthToolbar';
import { MonthlyBillView } from './components/MonthlyBillView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { RatesSettingsView } from './components/RatesSettingsView';
import { SummaryStrip } from './components/SummaryStrip';
import { TopNav } from './components/TopNav';

function TiffinLedgerApp() {
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const currentMonthKey = todayKey.slice(0, 7);

  const initialLocal = useMemo(() => loadLocalWorkspace(todayKey), [todayKey]);

  const [activeView, setActiveView] = useState<AppView>('calendar');
  const [monthKey, setMonthKey] = useState<string>(currentMonthKey);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(false);
  const [scope, setScope] = useState<BillScope>('full_month');
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Local workspace state
  const [localConfig, setLocalConfig] = useState<TiffinConfig>(initialLocal.config);
  const [localEntries, setLocalEntries] = useState<Record<string, MealEntry>>(initialLocal.entries);
  const [localBills, setLocalBills] = useState<Record<string, MonthlyBillRecord>>(
    initialLocal.bills,
  );

  // Firebase auth & synced cloud state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [cloudConfig, setCloudConfig] = useState<TiffinConfig | null>(null);
  const [cloudMonthEntries, setCloudMonthEntries] = useState<Record<string, MealEntry>>({});
  const [cloudBill, setCloudBill] = useState<MonthlyBillRecord | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;

  // Subscribe to cloud config when authenticated
  useEffect(() => {
    if (!authReady || !uid) {
      setCloudConfig(null);
      return;
    }
    const unsub = subscribeUserConfig(uid, (cfg) => {
      setCloudConfig(cfg);
    });
    return unsub;
  }, [authReady, uid]);

  // Subscribe to selected month's entries when authenticated
  useEffect(() => {
    if (!authReady || !uid) {
      setCloudMonthEntries({});
      return;
    }
    const unsub = subscribeMonthEntries(uid, monthKey, (entries) => {
      setCloudMonthEntries(entries);
    });
    return unsub;
  }, [authReady, uid, monthKey]);

  // Subscribe to selected month's settlement record when authenticated
  useEffect(() => {
    if (!authReady || !uid) {
      setCloudBill(null);
      return;
    }
    const unsub = subscribeMonthlyBill(uid, monthKey, (bill) => {
      setCloudBill(bill);
    });
    return unsub;
  }, [authReady, uid, monthKey]);

  // Active data source: cloud when signed in, localStorage when signed out
  const activeConfig = uid && cloudConfig ? cloudConfig : localConfig;
  const activeEntries = uid ? cloudMonthEntries : localEntries;
  const activeBillRecord = uid ? cloudBill : localBills[monthKey] ?? null;

  const monthDays = useMemo(
    () => buildMonthDays(monthKey, activeEntries, activeConfig, todayKey),
    [monthKey, activeEntries, activeConfig, todayKey],
  );

  // Keep selectedDateKey inside the active month
  useEffect(() => {
    if (!selectedDateKey.startsWith(monthKey)) {
      if (monthKey === currentMonthKey) {
        setSelectedDateKey(todayKey);
      } else {
        setSelectedDateKey(`${monthKey}-01`);
      }
    }
  }, [monthKey, currentMonthKey, todayKey, selectedDateKey]);

  // If navigating to a future month, ensure scope is full_month
  useEffect(() => {
    if (monthKey > currentMonthKey && scope === 'to_date') {
      setScope('full_month');
    }
  }, [monthKey, currentMonthKey, scope]);

  const effectiveScope: BillScope = monthKey > currentMonthKey ? 'full_month' : scope;

  const summary = useMemo(
    () => calculateMonthlyBill(monthKey, activeEntries, activeConfig, todayKey, effectiveScope),
    [monthKey, activeEntries, activeConfig, todayKey, effectiveScope],
  );

  const selectedDay = useMemo(() => {
    return monthDays.find((d) => d.dateKey === selectedDateKey) ?? monthDays[0];
  }, [monthDays, selectedDateKey]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const result = await signInWithGoogle();
      if (result.user) {
        await syncLocalEntriesToCloudIfEmpty(result.user.uid, localConfig, localEntries);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOutUser();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign out.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveDay = async (entry: MealEntry) => {
    const matchesDefault = isDefaultSubscriptionEntry(entry, activeConfig);

    if (uid) {
      if (matchesDefault) {
        await deleteMealEntryFromCloud(uid, entry.dateKey);
      } else {
        await saveMealEntryToCloud(uid, entry);
      }
      return;
    }

    setLocalEntries((prev) => {
      const next = { ...prev };
      if (matchesDefault) {
        delete next[entry.dateKey];
      } else {
        next[entry.dateKey] = entry;
      }
      saveLocalEntries(next);
      return next;
    });
  };

  const handleResetDefaultDay = async (dateKey: string) => {
    if (uid) {
      await deleteMealEntryFromCloud(uid, dateKey);
      return;
    }
    setLocalEntries((prev) => {
      const next = { ...prev };
      delete next[dateKey];
      saveLocalEntries(next);
      return next;
    });
  };

  const handleSaveConfig = async (nextConfig: TiffinConfig) => {
    if (uid) {
      await saveUserConfig(uid, nextConfig);
      return;
    }
    setLocalConfig(nextConfig);
    saveLocalConfig(nextConfig);
  };

  const handleUpdateBillRecord = async (record: MonthlyBillRecord) => {
    if (uid) {
      await saveMonthlyBillToCloud(uid, record);
      return;
    }
    setLocalBills((prev) => {
      const next = { ...prev, [record.monthKey]: record };
      saveLocalBills(next);
      return next;
    });
  };

  const handleResetDemoData = () => {
    const fresh = resetLocalWorkspaceToDemo(todayKey);
    setLocalConfig(fresh.config);
    setLocalEntries(fresh.entries);
    setLocalBills(fresh.bills);
  };

  const handleSelectDayFromCalendar = (dateKey: string) => {
    setSelectedDateKey(dateKey);
    if (window.innerWidth < 1024) {
      setMobileSheetOpen(true);
    }
  };

  const handleEditDayFromOtherView = (dateKey: string) => {
    setSelectedDateKey(dateKey);
    setActiveView('calendar');
    if (window.innerWidth < 1024) {
      setMobileSheetOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1117] text-[#111827] dark:text-[#F3F4F6] flex flex-col">
      <TopNav
        activeView={activeView}
        onChangeView={setActiveView}
        user={user}
        authBusy={authBusy}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10 space-y-4">
        {authError && (
          <div
            role="alert"
            className="no-print px-4 py-3 text-sm text-[#991B1B] dark:text-red-300 bg-[#FEF2F2] dark:bg-red-950/40 border border-[#FECACA] dark:border-red-900 rounded-lg flex items-center justify-between gap-4"
          >
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="text-xs font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeView !== 'rates' && (
          <MonthToolbar
            monthKey={monthKey}
            currentMonthKey={currentMonthKey}
            scope={effectiveScope}
            config={activeConfig}
            onPrevMonth={() => setMonthKey((m) => shiftMonthKey(m, -1))}
            onNextMonth={() => setMonthKey((m) => shiftMonthKey(m, 1))}
            onJumpToday={() => {
              setMonthKey(currentMonthKey);
              setSelectedDateKey(todayKey);
            }}
            onChangeScope={setScope}
          />
        )}

        {activeView !== 'rates' && activeView !== 'bill' && (
          <SummaryStrip
            summary={summary}
            config={activeConfig}
            isSettled={activeBillRecord?.status === 'settled'}
          />
        )}

        {activeView === 'calendar' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8">
              <CalendarGrid
                monthKey={monthKey}
                days={monthDays}
                selectedDateKey={selectedDateKey}
                config={activeConfig}
                onSelectDay={handleSelectDayFromCalendar}
              />
            </div>

            {/* Desktop sticky Day Editor */}
            <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24">
              {selectedDay && (
                <DayEditorPanel
                  day={selectedDay}
                  config={activeConfig}
                  onSave={handleSaveDay}
                  onResetDefault={handleResetDefaultDay}
                />
              )}
            </aside>
          </div>
        )}

        {activeView === 'log' && (
          <DailyLogView
            days={monthDays}
            config={activeConfig}
            onEditDay={handleEditDayFromOtherView}
          />
        )}

        {activeView === 'bill' && (
          <MonthlyBillView
            summary={summary}
            config={activeConfig}
            billRecord={activeBillRecord}
            onUpdateBillRecord={handleUpdateBillRecord}
            onEditDay={handleEditDayFromOtherView}
          />
        )}

        {activeView === 'rates' && (
          <div className="space-y-6">
            <div className="pb-5 border-b border-gray-200 dark:border-gray-800">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
                Rates & Sync
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Configure your daily lunch plan, meal pricing, theme, and multi-device sync.
              </p>
            </div>
            <RatesSettingsView
              config={activeConfig}
              user={user}
              authBusy={authBusy}
              theme={theme}
              onChangeTheme={setTheme}
              onSaveConfig={handleSaveConfig}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onResetDemoData={handleResetDemoData}
            />
          </div>
        )}
      </main>

      {/* Mobile / Tablet Bottom Sheet Day Editor */}
      {mobileSheetOpen && selectedDay && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit meals for ${selectedDay.dateKey}`}
          className="no-print lg:hidden fixed inset-0 z-50 flex items-end justify-center bg-black/50 dark:bg-black/70 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setMobileSheetOpen(false);
            }
          }}
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-[#111827] rounded-t-3xl pt-2 pb-4 px-2 shadow-2xl">
            <div
              aria-hidden="true"
              className="w-10 h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-2"
            />
            <DayEditorPanel
              day={selectedDay}
              config={activeConfig}
              isModal
              onClose={() => setMobileSheetOpen(false)}
              onSave={handleSaveDay}
              onResetDefault={handleResetDefaultDay}
            />
          </div>
        </div>
      )}
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TiffinLedgerApp />
    </ErrorBoundary>
  );
}
