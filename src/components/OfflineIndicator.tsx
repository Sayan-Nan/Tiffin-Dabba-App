import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-banner"
      className="no-print fixed bottom-20 md:bottom-4 left-4 right-4 sm:right-auto z-50 inline-flex items-center gap-2.5 rounded-xl bg-gray-900 dark:bg-amber-950 text-white dark:text-amber-100 border border-gray-800 dark:border-amber-700/60 px-4 py-2.5 text-xs font-medium shadow-lg"
    >
      <WifiOff className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
      <span>Offline mode — changes are saved locally and sync when back online.</span>
    </div>
  );
}
