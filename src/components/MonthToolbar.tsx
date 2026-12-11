import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { BillScope, TiffinConfig } from '../types';
import { formatINR, formatMonthLabel } from '../utils/billing';

interface MonthToolbarProps {
  monthKey: string;
  currentMonthKey: string;
  scope: BillScope;
  config: TiffinConfig;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onJumpToday: () => void;
  onChangeScope: (scope: BillScope) => void;
}

export function MonthToolbar({
  monthKey,
  currentMonthKey,
  scope,
  config,
  onPrevMonth,
  onNextMonth,
  onJumpToday,
  onChangeScope,
}: MonthToolbarProps) {
  const isCurrentMonth = monthKey === currentMonthKey;
  const standardDayCost = config.defaultVegCount * config.vegMealPrice;
  const sundayNonVegCost = config.defaultNonVegSundayCount * config.nonVegMealPrice;

  return (
    <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-4 border-b border-gray-200 dark:border-gray-800">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Previous month"
            className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] inline-flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100 px-1 text-balance">
            {formatMonthLabel(monthKey)}
          </h1>

          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Next month"
            className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] inline-flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>

          {!isCurrentMonth && (
            <button
              type="button"
              onClick={onJumpToday}
              className="ml-1 px-3 py-1.5 min-h-[36px] text-xs font-medium text-[#14532D] dark:text-[#4ADE80] hover:underline whitespace-nowrap shrink-0"
            >
              Current month
            </button>
          )}
        </div>

        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-medium text-gray-700 dark:text-gray-200">{config.serviceName}</span>
          <span aria-hidden="true">·</span>
          <span>
            Standard: {config.defaultVegCount} Veg ({formatINR(standardDayCost)}/day)
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Sunday Special: {config.defaultNonVegSundayCount} Non-Veg ({formatINR(sundayNonVegCost)})
          </span>
        </p>
      </div>

      {/* Scope toggle for current month */}
      <div className="flex items-center gap-3 self-start sm:self-end">
        <div
          role="group"
          aria-label="Billing period scope"
          className="inline-flex items-center p-1 bg-gray-100 dark:bg-[#111827] rounded-lg border border-gray-200/80 dark:border-gray-800"
        >
          <button
            type="button"
            onClick={() => onChangeScope('to_date')}
            aria-pressed={scope === 'to_date'}
            disabled={monthKey > currentMonthKey}
            className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 ${
              scope === 'to_date'
                ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
            }`}
          >
            To Date
          </button>
          <button
            type="button"
            onClick={() => onChangeScope('full_month')}
            aria-pressed={scope === 'full_month'}
            className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              scope === 'full_month'
                ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
            }`}
          >
            Full Month
          </button>
        </div>
      </div>
    </div>
  );
}
