import type { ResolvedDay, TiffinConfig } from '../types';
import {
  SHORT_DAY_NAMES,
  formatINR,
  formatShortDate,
  getDayShortLabel,
  parseMonthKey,
} from '../utils/billing';

interface CalendarGridProps {
  monthKey: string;
  days: ResolvedDay[];
  selectedDateKey: string;
  config: TiffinConfig;
  onSelectDay: (dateKey: string) => void;
}

function getCellSurfaceClasses(day: ResolvedDay, isSelected: boolean): string {
  if (isSelected) {
    return 'bg-[#14532D]/[0.06] dark:bg-[#15803D]/20 ring-2 ring-inset ring-[#14532D] dark:ring-[#4ADE80] z-10';
  }
  if (day.status === 'non_veg' || day.status === 'mixed') {
    return 'bg-[#FFFBEB] dark:bg-amber-950/35 hover:bg-[#FEF3C7]/70 dark:hover:bg-amber-950/55';
  }
  if (day.status === 'skipped' || day.status === 'kitchen_closed') {
    return 'bg-gray-100/80 dark:bg-gray-900/90 hover:bg-gray-200/60 dark:hover:bg-gray-800/80';
  }
  if (day.isException) {
    return 'bg-[#ECFDF5]/70 dark:bg-emerald-950/35 hover:bg-[#D1FAE5]/60 dark:hover:bg-emerald-950/55';
  }
  if (day.isFuture) {
    return 'bg-white/60 dark:bg-[#0F1722] hover:bg-gray-50 dark:hover:bg-gray-800/60';
  }
  return 'bg-white dark:bg-[#111827] hover:bg-gray-50 dark:hover:bg-gray-800/70';
}

function getStatusTextClass(day: ResolvedDay): string {
  if (day.status === 'non_veg' || day.status === 'mixed') {
    return 'text-[#B45309] dark:text-amber-400 font-semibold';
  }
  if (day.status === 'skipped' || day.status === 'kitchen_closed') {
    return 'text-gray-500 dark:text-gray-400 font-medium';
  }
  if (day.isException) {
    return 'text-[#14532D] dark:text-[#4ADE80] font-semibold';
  }
  if (day.isFuture) {
    return 'text-gray-400 dark:text-gray-500 font-normal';
  }
  return 'text-gray-700 dark:text-gray-200 font-medium';
}

function getCompactMobileLabel(day: ResolvedDay): string {
  switch (day.status) {
    case 'kitchen_closed':
      return 'Closed';
    case 'skipped':
      return 'Skip';
    case 'non_veg':
      return `${day.nonVegCount} NV`;
    case 'mixed':
      return `${day.vegCount}V+${day.nonVegCount}N`;
    case 'veg':
      return `${day.vegCount} Veg`;
  }
}

export function CalendarGrid({
  monthKey,
  days,
  selectedDateKey,
  config,
  onSelectDay,
}: CalendarGridProps) {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const leadingBlanks = Array.from({ length: firstWeekday });
  const trailingCount = (7 - ((firstWeekday + days.length) % 7)) % 7;
  const trailingBlanks = Array.from({ length: trailingCount });

  return (
    <div className="bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
      {/* Legend strip — clean single-row unboxed text */}
      <div className="px-4 py-2.5 border-b border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600 dark:text-gray-400">
        <span className="font-medium text-gray-900 dark:text-gray-100">Monthly calendar</span>
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-white dark:bg-[#111827] border border-gray-300 dark:border-gray-600" aria-hidden="true" />
            Default ({config.defaultVegCount} Veg)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#D1FAE5] dark:bg-emerald-900 border border-[#14532D]/30 dark:border-emerald-500/40" aria-hidden="true" />
            Adjusted Veg
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#FEF3C7] dark:bg-amber-900 border border-[#B45309]/30 dark:border-amber-500/40" aria-hidden="true" />
            Non-Veg
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-gray-200 dark:bg-gray-800 border border-gray-300 dark:border-gray-600" aria-hidden="true" />
            Skipped / Closed
          </span>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 border-b border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-[#0E1520]">
        {SHORT_DAY_NAMES.map((name, idx) => (
          <div
            key={name}
            className={`py-2 text-center text-xs font-semibold ${
              idx === 0 ? 'text-[#B45309] dark:text-amber-400' : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            {name}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 bg-gray-200 dark:bg-gray-800 gap-px">
        {leadingBlanks.map((_, idx) => (
          <div
            key={`lead-${idx}`}
            aria-hidden="true"
            className="bg-gray-50/50 dark:bg-[#0B1117]/80 min-h-[70px] sm:min-h-[82px]"
          />
        ))}

        {days.map((day) => {
          const isSelected = day.dateKey === selectedDateKey;
          const label = getDayShortLabel(day);
          const mobileLabel = getCompactMobileLabel(day);
          const ariaLabel = `${formatShortDate(day.dateKey)} — ${label}, ${formatINR(day.totalCost)}${day.isToday ? ' (Today)' : ''}${day.isFuture ? ' (Scheduled)' : ''}`;

          return (
            <button
              key={day.dateKey}
              type="button"
              onClick={() => onSelectDay(day.dateKey)}
              aria-label={ariaLabel}
              aria-pressed={isSelected}
              className={`relative text-left p-1.5 sm:p-2 min-h-[70px] sm:min-h-[82px] flex flex-col justify-between transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#14532D] dark:focus-visible:outline-[#4ADE80] ${getCellSurfaceClasses(
                day,
                isSelected,
              )}`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`font-mono tabular-nums text-xs sm:text-sm leading-none ${
                    day.isToday
                      ? 'font-bold text-white bg-[#14532D] dark:bg-[#15803D] px-1.5 py-0.5 rounded-sm'
                      : day.isSunday
                        ? 'font-semibold text-[#B45309] dark:text-amber-400'
                        : day.isFuture
                          ? 'text-gray-400 dark:text-gray-500 font-medium'
                          : 'text-gray-900 dark:text-gray-100 font-medium'
                  }`}
                >
                  {day.dayOfMonth}
                </span>

                {day.isToday && (
                  <span className="hidden sm:inline text-[10px] font-semibold text-[#14532D] dark:text-[#4ADE80]">
                    Today
                  </span>
                )}
              </div>

              <div className="space-y-0.5 mt-1">
                <div
                  className={`text-[11px] sm:text-xs leading-tight whitespace-nowrap ${getStatusTextClass(day)}`}
                >
                  <span className="sm:hidden">{mobileLabel}</span>
                  <span className="hidden sm:inline">{label}</span>
                </div>
                <div
                  className={`font-mono tabular-nums text-[10px] sm:text-xs leading-tight ${
                    day.totalCost === 0
                      ? 'text-gray-400 dark:text-gray-500'
                      : day.isFuture
                        ? 'text-gray-400 dark:text-gray-500'
                        : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {formatINR(day.totalCost)}
                </div>
              </div>
            </button>
          );
        })}

        {trailingBlanks.map((_, idx) => (
          <div
            key={`trail-${idx}`}
            aria-hidden="true"
            className="bg-gray-50/50 dark:bg-[#0B1117]/80 min-h-[70px] sm:min-h-[82px]"
          />
        ))}
      </div>
    </div>
  );
}
