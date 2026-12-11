import type { MonthlyBillSummary, TiffinConfig } from '../types';
import { formatINR } from '../utils/billing';

interface SummaryStripProps {
  summary: MonthlyBillSummary;
  config: TiffinConfig;
  isSettled: boolean;
}

export function SummaryStrip({ summary, config, isSettled }: SummaryStripProps) {
  const offDays = summary.skippedDays + summary.kitchenClosedDays;
  const diffLabel =
    summary.netDifferenceFromBaseline === 0
      ? 'Matches standard plan'
      : summary.netDifferenceFromBaseline < 0
        ? `${formatINR(Math.abs(summary.netDifferenceFromBaseline))} saved vs baseline`
        : `+${formatINR(summary.netDifferenceFromBaseline)} above baseline`;

  return (
    <section
      aria-label="Monthly expense summary"
      className="bg-gray-200 dark:bg-gray-800 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden grid grid-cols-2 lg:grid-cols-4 gap-px"
    >
      <div className="bg-white dark:bg-[#111827] p-3.5 sm:p-4 space-y-0.5">
        <div className="flex items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
          <span>{summary.scope === 'to_date' ? 'Payable to date' : 'Full month bill'}</span>
          {isSettled && (
            <span className="font-semibold text-[#14532D] dark:text-[#4ADE80]">Settled</span>
          )}
        </div>
        <p
          data-testid="summary-grand-total"
          className="font-mono tabular-nums text-xl sm:text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100"
        >
          {formatINR(summary.grandTotal)}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
          {summary.countedDays} of {summary.totalDaysInMonth} days · {diffLabel}
        </p>
      </div>

      <div className="bg-white dark:bg-[#111827] p-3.5 sm:p-4 space-y-0.5">
        <p className="text-xs text-gray-500 dark:text-gray-400">Vegetarian meals</p>
        <p
          data-testid="summary-veg-meals"
          className="font-mono tabular-nums text-xl sm:text-2xl font-semibold tracking-tight text-[#14532D] dark:text-[#4ADE80]"
        >
          {summary.totalVegMeals}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
          {formatINR(summary.totalVegCost)} at {formatINR(config.vegMealPrice)}/meal
        </p>
      </div>

      <div className="bg-white dark:bg-[#111827] p-3.5 sm:p-4 space-y-0.5">
        <p className="text-xs text-gray-500 dark:text-gray-400">Non-veg meals</p>
        <p
          data-testid="summary-nonveg-meals"
          className="font-mono tabular-nums text-xl sm:text-2xl font-semibold tracking-tight text-[#B45309] dark:text-amber-400"
        >
          {summary.totalNonVegMeals}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
          {formatINR(summary.totalNonVegCost)} at {formatINR(config.nonVegMealPrice)}/meal
        </p>
      </div>

      <div className="bg-white dark:bg-[#111827] p-3.5 sm:p-4 space-y-0.5">
        <p className="text-xs text-gray-500 dark:text-gray-400">Exceptions & off days</p>
        <p
          data-testid="summary-exception-days"
          className="font-mono tabular-nums text-xl sm:text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100"
        >
          {summary.exceptionCount}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
          {offDays} off · {summary.adjustedVegDays} adjusted · {summary.nonVegDays + summary.mixedDays} non-veg
        </p>
      </div>
    </section>
  );
}
