import { useEffect, useState } from 'react';
import { Minus, Plus, RotateCcw, X } from 'lucide-react';
import type { MealEntry, MealStatus, ResolvedDay, TiffinConfig } from '../types';
import {
  clampCount,
  formatINR,
  formatShortDate,
  getDayCategoryLabel,
  normalizeMealEntry,
} from '../utils/billing';

interface DayEditorPanelProps {
  day: ResolvedDay;
  config: TiffinConfig;
  isModal?: boolean;
  onClose?: () => void;
  onSave: (entry: MealEntry) => void;
  onResetDefault: (dateKey: string) => void;
}

export function DayEditorPanel({
  day,
  config,
  isModal = false,
  onClose,
  onSave,
  onResetDefault,
}: DayEditorPanelProps) {
  const [status, setStatus] = useState<MealStatus>(day.status);
  const [vegCount, setVegCount] = useState<number>(day.vegCount);
  const [nonVegCount, setNonVegCount] = useState<number>(day.nonVegCount);
  const [note, setNote] = useState<string>(day.note);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setStatus(day.status);
    setVegCount(day.vegCount);
    setNonVegCount(day.nonVegCount);
    setNote(day.note);
    setSavedNotice(null);
  }, [day.dateKey, day.status, day.vegCount, day.nonVegCount, day.note]);

  const effectiveVeg = status === 'skipped' || status === 'kitchen_closed' ? 0 : vegCount;
  const effectiveNonVeg = status === 'skipped' || status === 'kitchen_closed' ? 0 : nonVegCount;
  const computedCost =
    effectiveVeg * config.vegMealPrice + effectiveNonVeg * config.nonVegMealPrice;
  const standardDayCost = config.defaultVegCount * config.vegMealPrice;
  const deltaFromStandard = computedCost - standardDayCost;

  const applyPreset = (
    nextStatus: MealStatus,
    nextVeg: number,
    nextNonVeg: number,
  ) => {
    setStatus(nextStatus);
    setVegCount(nextVeg);
    setNonVegCount(nextNonVeg);
    setSavedNotice(null);
  };

  const adjustVeg = (delta: number) => {
    const baseVeg = status === 'skipped' || status === 'kitchen_closed' ? 0 : vegCount;
    const baseNonVeg = status === 'skipped' || status === 'kitchen_closed' ? 0 : nonVegCount;
    const nextVeg = clampCount(baseVeg + delta);
    setVegCount(nextVeg);
    setNonVegCount(baseNonVeg);
    if (nextVeg === 0 && baseNonVeg === 0) {
      setStatus('skipped');
    } else if (nextVeg > 0 && baseNonVeg > 0) {
      setStatus('mixed');
    } else if (baseNonVeg > 0) {
      setStatus('non_veg');
    } else {
      setStatus('veg');
    }
    setSavedNotice(null);
  };

  const adjustNonVeg = (delta: number) => {
    const baseVeg = status === 'skipped' || status === 'kitchen_closed' ? 0 : vegCount;
    const baseNonVeg = status === 'skipped' || status === 'kitchen_closed' ? 0 : nonVegCount;
    const nextNonVeg = clampCount(baseNonVeg + delta);
    setVegCount(baseVeg);
    setNonVegCount(nextNonVeg);
    if (baseVeg === 0 && nextNonVeg === 0) {
      setStatus('skipped');
    } else if (baseVeg > 0 && nextNonVeg > 0) {
      setStatus('mixed');
    } else if (nextNonVeg > 0) {
      setStatus('non_veg');
    } else {
      setStatus('veg');
    }
    setSavedNotice(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeMealEntry({
      dateKey: day.dateKey,
      status,
      vegCount: effectiveVeg,
      nonVegCount: effectiveNonVeg,
      note,
    });
    onSave(normalized);
    setSavedNotice('Saved');
    if (isModal && onClose) {
      onClose();
    }
  };

  const isPresetActive = (targetStatus: MealStatus, v: number, nv: number) => {
    if (targetStatus === 'skipped' || targetStatus === 'kitchen_closed') {
      return status === targetStatus;
    }
    return effectiveVeg === v && effectiveNonVeg === nv && status !== 'skipped' && status !== 'kitchen_closed';
  };

  const presets: {
    id: string;
    label: string;
    cost: number;
    status: MealStatus;
    veg: number;
    nonVeg: number;
    accent?: 'amber' | 'slate';
  }[] = [
    {
      id: 'default-veg',
      label: `${config.defaultVegCount} Veg (Default)`,
      cost: config.defaultVegCount * config.vegMealPrice,
      status: 'veg',
      veg: config.defaultVegCount,
      nonVeg: 0,
    },
    {
      id: 'two-veg',
      label: '2 Veg Meals',
      cost: 2 * config.vegMealPrice,
      status: 'veg',
      veg: 2,
      nonVeg: 0,
    },
    {
      id: 'one-veg',
      label: '1 Veg Meal',
      cost: 1 * config.vegMealPrice,
      status: 'veg',
      veg: 1,
      nonVeg: 0,
    },
    {
      id: 'sunday-nonveg',
      label: day.isSunday
        ? `Sunday Non-Veg (${config.defaultNonVegSundayCount})`
        : `${config.defaultNonVegSundayCount} Non-Veg Meals`,
      cost: config.defaultNonVegSundayCount * config.nonVegMealPrice,
      status: 'non_veg',
      veg: 0,
      nonVeg: config.defaultNonVegSundayCount,
      accent: 'amber',
    },
    {
      id: 'skipped',
      label: 'Skip Delivery',
      cost: 0,
      status: 'skipped',
      veg: 0,
      nonVeg: 0,
      accent: 'slate',
    },
    {
      id: 'kitchen-closed',
      label: 'Kitchen Closed',
      cost: 0,
      status: 'kitchen_closed',
      veg: 0,
      nonVeg: 0,
      accent: 'slate',
    },
  ];

  return (
    <form
      onSubmit={handleSubmit}
      aria-label={`Edit meals for ${formatShortDate(day.dateKey)}`}
      className="bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 rounded-xl flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-gray-200 dark:border-gray-800 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-gray-900 dark:text-gray-100">
            {formatShortDate(day.dateKey)}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            {getDayCategoryLabel(day, config)}
            {day.isToday ? ' · Today' : day.isFuture ? ' · Upcoming' : ''}
            {!day.isExplicit ? ' · Auto-applied' : ' · Logged'}
          </p>
        </div>

        <div className="flex items-center gap-1">
          {day.isExplicit && (
            <button
              type="button"
              onClick={() => {
                onResetDefault(day.dateKey);
                setSavedNotice('Reset to default');
              }}
              title="Reset to default subscription"
              aria-label={`Reset ${formatShortDate(day.dateKey)} to default`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
          {isModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close day editor"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-4 space-y-4">
        {/* Quick Presets */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">Quick select</p>
          <div className="grid grid-cols-2 gap-2">
            {presets.map((preset) => {
              const active = isPresetActive(preset.status, preset.veg, preset.nonVeg);
              const activeStyles =
                preset.accent === 'amber'
                  ? 'border-[#B45309] dark:border-amber-500 bg-[#FFFBEB] dark:bg-amber-950/40 text-[#92400E] dark:text-amber-300'
                  : preset.accent === 'slate'
                    ? 'border-gray-700 dark:border-gray-400 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100'
                    : 'border-[#14532D] dark:border-[#4ADE80] bg-[#14532D]/[0.06] dark:bg-[#14532D]/30 text-[#14532D] dark:text-[#86EFAC]';

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.status, preset.veg, preset.nonVeg)}
                  aria-pressed={active}
                  className={`px-3 py-2 min-h-[44px] text-left rounded-lg border transition-colors flex flex-col justify-center ${
                    active
                      ? activeStyles
                      : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0E1520] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800/70'
                  }`}
                >
                  <span className="text-xs font-semibold leading-snug truncate">
                    {preset.label}
                  </span>
                  <span className="font-mono tabular-nums text-[11px] opacity-80">
                    {formatINR(preset.cost)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Count Steppers */}
        <div className="space-y-2.5 pt-3 border-t border-gray-100 dark:border-gray-800">
          <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">Custom meal count</p>

          {/* Veg Stepper */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Vegetarian meals</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-mono tabular-nums">
                {formatINR(config.vegMealPrice)} each · {formatINR(effectiveVeg * config.vegMealPrice)}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustVeg(-1)}
                disabled={effectiveVeg <= 0}
                aria-label="Decrease vegetarian meals"
                className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0E1520] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-35 transition-colors"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <span
                data-testid="editor-veg-count"
                className="w-7 text-center font-mono tabular-nums text-sm font-semibold text-gray-900 dark:text-gray-100"
              >
                {effectiveVeg}
              </span>
              <button
                type="button"
                onClick={() => adjustVeg(1)}
                disabled={effectiveVeg >= 20}
                aria-label="Increase vegetarian meals"
                className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0E1520] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-35 transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Non-Veg Stepper */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Non-veg meals</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-mono tabular-nums">
                {formatINR(config.nonVegMealPrice)} each · {formatINR(effectiveNonVeg * config.nonVegMealPrice)}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustNonVeg(-1)}
                disabled={effectiveNonVeg <= 0}
                aria-label="Decrease non-veg meals"
                className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0E1520] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-35 transition-colors"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <span
                data-testid="editor-nonveg-count"
                className="w-7 text-center font-mono tabular-nums text-sm font-semibold text-gray-900 dark:text-gray-100"
              >
                {effectiveNonVeg}
              </span>
              <button
                type="button"
                onClick={() => adjustNonVeg(1)}
                disabled={effectiveNonVeg >= 20}
                aria-label="Increase non-veg meals"
                className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#0E1520] text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-35 transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Optional Note */}
        <div className="space-y-1.5 pt-3 border-t border-gray-100 dark:border-gray-800">
          <label htmlFor={`note-${day.dateKey}`} className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
            Note (optional)
          </label>
          <input
            id={`note-${day.dateKey}`}
            type="text"
            maxLength={200}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setSavedNotice(null);
            }}
            placeholder={
              day.isSunday
                ? 'e.g., Sunday chicken curry for two'
                : 'e.g., Out for lunch, guests visiting, holiday'
            }
            className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-[#0E1520] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:bg-white dark:focus:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 dark:focus:ring-[#4ADE80]/25 focus:border-[#14532D] dark:focus:border-[#4ADE80]"
          />
        </div>
      </div>

      {/* Footer with Day Total & Save CTA */}
      <div className="px-4 py-3.5 bg-gray-50 dark:bg-[#0E1520] border-t border-gray-200 dark:border-gray-800 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400">Day total</p>
          <div className="flex items-baseline gap-2">
            <span
              data-testid="editor-day-total"
              className="font-mono tabular-nums text-xl font-bold text-gray-900 dark:text-gray-100"
            >
              {formatINR(computedCost)}
            </span>
            {deltaFromStandard !== 0 && (
              <span
                className={`font-mono tabular-nums text-xs ${
                  deltaFromStandard < 0
                    ? 'text-[#14532D] dark:text-[#4ADE80]'
                    : 'text-[#B45309] dark:text-amber-400'
                }`}
              >
                {deltaFromStandard > 0 ? `+${formatINR(deltaFromStandard)}` : formatINR(deltaFromStandard)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {savedNotice && (
            <span role="status" className="text-xs font-medium text-[#14532D] dark:text-[#4ADE80]">
              {savedNotice}
            </span>
          )}
          <button
            type="submit"
            className="px-5 py-2.5 min-h-[42px] text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-[#15803D] dark:hover:bg-[#16A34A] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Save Day
          </button>
        </div>
      </div>
    </form>
  );
}
