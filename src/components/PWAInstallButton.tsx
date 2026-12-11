import { useState } from 'react';
import { Check, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const iosGuideModal = showIOSGuide ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Install TiffinLedger on iPhone or iPad"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 backdrop-blur-[2px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setShowIOSGuide(false);
        }
      }}
    >
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="TiffinLedger app icon"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-xl shrink-0"
            />
            <div>
              <h3 className="font-display text-base font-bold text-gray-900 dark:text-gray-100">
                Install on iPhone / iPad
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Add to your Home Screen
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            aria-label="Close install instructions"
            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <ol className="space-y-2.5 text-sm text-gray-700 dark:text-gray-300">
          <li className="flex items-start gap-2.5">
            <span className="font-mono text-xs font-bold text-[#14532D] dark:text-[#4ADE80] mt-0.5">
              1.
            </span>
            <span>
              Tap the <strong className="font-semibold text-gray-900 dark:text-gray-100 inline-flex items-center gap-1">Share <Share className="w-3.5 h-3.5 inline" aria-hidden="true" /></strong> button in Safari&apos;s toolbar.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="font-mono text-xs font-bold text-[#14532D] dark:text-[#4ADE80] mt-0.5">
              2.
            </span>
            <span>
              Scroll down and tap <strong className="font-semibold text-gray-900 dark:text-gray-100">Add to Home Screen</strong>.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="font-mono text-xs font-bold text-[#14532D] dark:text-[#4ADE80] mt-0.5">
              3.
            </span>
            <span>
              Tap <strong className="font-semibold text-gray-900 dark:text-gray-100">Add</strong> to launch TiffinLedger full-screen anytime, even offline.
            </span>
          </li>
        </ol>

        <button
          type="button"
          onClick={() => setShowIOSGuide(false)}
          className="w-full px-4 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-[#15803D] dark:hover:bg-[#16A34A] rounded-lg transition-colors"
        >
          Got it
        </button>
      </div>
    </div>
  ) : null;

  // Compact header variant: suppresses itself when installed or not yet installable on desktop
  if (variant === 'compact') {
    if (isInstalled) {
      return null;
    }

    if (isInstallable) {
      return (
        <button
          type="button"
          onClick={() => void install()}
          aria-label="Install TiffinLedger app"
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs sm:text-sm font-medium text-[#14532D] dark:text-[#4ADE80] bg-[#14532D]/[0.08] dark:bg-[#14532D]/30 border border-[#14532D]/20 dark:border-[#4ADE80]/30 hover:bg-[#14532D]/[0.14] dark:hover:bg-[#14532D]/45 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Install App</span>
        </button>
      );
    }

    if (isIOS) {
      return (
        <>
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            aria-label="Install TiffinLedger on iOS"
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs sm:text-sm font-medium text-[#14532D] dark:text-[#4ADE80] bg-[#14532D]/[0.08] dark:bg-[#14532D]/30 border border-[#14532D]/20 dark:border-[#4ADE80]/30 hover:bg-[#14532D]/[0.14] dark:hover:bg-[#14532D]/45 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Smartphone className="w-4 h-4" aria-hidden="true" />
            <span>Install</span>
          </button>
          {iosGuideModal}
        </>
      );
    }

    return null;
  }

  // Settings Card variant (always accessible in Rates & Sync)
  return (
    <>
      <div className="bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 rounded-xl p-6 space-y-4">
        <div className="flex items-start gap-3.5">
          <img
            src="/pwa-192x192.png"
            alt="TiffinLedger app icon"
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-xl shrink-0 border border-gray-200 dark:border-gray-700"
          />
          <div className="space-y-1 min-w-0">
            <h3 className="font-display text-base font-bold text-gray-900 dark:text-gray-100">
              Install TiffinLedger App
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
              Launch full-screen from your home screen with offline meal tracking and automatic sync.
            </p>
          </div>
        </div>

        {isInstalled ? (
          <div className="flex items-center gap-2 text-xs font-medium text-[#14532D] dark:text-[#4ADE80]">
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Installed and running in standalone app mode.</span>
          </div>
        ) : isInstallable ? (
          <button
            type="button"
            onClick={() => void install()}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-[#15803D] dark:hover:bg-[#16A34A] rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Install App</span>
          </button>
        ) : isIOS ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-[#15803D] dark:hover:bg-[#16A34A] rounded-lg transition-colors"
          >
            <Smartphone className="w-4 h-4" aria-hidden="true" />
            <span>How to Install on iPhone / iPad</span>
          </button>
        ) : (
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
            Open your browser menu and choose <span className="font-medium text-gray-700 dark:text-gray-300">Install App</span> or <span className="font-medium text-gray-700 dark:text-gray-300">Add to Home Screen</span> to pin TiffinLedger to your device.
          </p>
        )}
      </div>
      {iosGuideModal}
    </>
  );
}
