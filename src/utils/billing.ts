import type {
  BillScope,
  MealEntry,
  MealStatus,
  MonthlyBillSummary,
  ResolvedDay,
  TiffinConfig,
} from '../types';

export const DEFAULT_CONFIG: TiffinConfig = {
  serviceName: 'Home Kitchen Tiffin',
  vegMealPrice: 90,
  nonVegMealPrice: 135, // 2 non-veg meals = INR 270
  defaultVegCount: 3, // 3 veg meals = INR 270
  defaultNonVegSundayCount: 2,
};

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const SHORT_DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function formatMonthKey(year: number, monthIndex: number): string {
  return `${year}-${pad2(monthIndex + 1)}`;
}

export function getTodayDateKey(now: Date = new Date()): string {
  return formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

export function parseMonthKey(monthKey: string): { year: number; monthIndex: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) {
    throw new Error(`Invalid monthKey: ${monthKey}`);
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) {
    throw new Error(`Month out of range in monthKey: ${monthKey}`);
  }
  return { year, monthIndex };
}

export function parseDateKey(dateKey: string): { year: number; monthIndex: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    throw new Error(`Invalid dateKey: ${dateKey}`);
  }
  return {
    year: Number(match[1]),
    monthIndex: Number(match[2]) - 1,
    day: Number(match[3]),
  };
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function getDayOfWeek(year: number, monthIndex: number, day: number): number {
  return new Date(year, monthIndex, day).getDay();
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const d = new Date(year, monthIndex + deltaMonths, 1);
  return formatMonthKey(d.getFullYear(), d.getMonth());
}

export function formatMonthLabel(monthKey: string): string {
  const { year, monthIndex } = parseMonthKey(monthKey);
  return `${MONTH_NAMES[monthIndex]} ${year}`;
}

export function formatShortDate(dateKey: string): string {
  const { year, monthIndex, day } = parseDateKey(dateKey);
  const dow = SHORT_DAY_NAMES[getDayOfWeek(year, monthIndex, day)];
  return `${dow}, ${day} ${SHORT_MONTH_NAMES[monthIndex]}`;
}

export function formatINR(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  const isNegative = rounded < 0;
  const abs = Math.abs(rounded);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: Number.isInteger(abs) ? 0 : 2,
    minimumFractionDigits: Number.isInteger(abs) ? 0 : 2,
  }).format(abs);
  return `${isNegative ? '-' : ''}₹${formatted}`;
}

/**
 * Standard PDF Helvetica fonts do not support the Unicode ₹ (U+20B9) glyph.
 * Use ASCII "INR " formatting so PDF invoices render cleanly in every viewer.
 */
export function formatINRAscii(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  const isNegative = rounded < 0;
  const abs = Math.abs(rounded);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: Number.isInteger(abs) ? 0 : 2,
    minimumFractionDigits: Number.isInteger(abs) ? 0 : 2,
  }).format(abs);
  return `${isNegative ? '-' : ''}INR ${formatted}`;
}

export function getInvoiceNumber(monthKey: string): string {
  return `INV-${monthKey}`;
}

export function clampCount(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(20, Math.round(value)));
}

export function clampPrice(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(10000, Math.round(value * 100) / 100));
}

export function sanitizeNote(note: string): string {
  return note.trim().slice(0, 200);
}

export function sanitizeServiceName(name: string): string {
  const trimmed = name.trim().slice(0, 80);
  return trimmed.length > 0 ? trimmed : DEFAULT_CONFIG.serviceName;
}

/**
 * Normalizes a MealEntry so status and meal counts are always mathematically consistent.
 */
export function normalizeMealEntry(input: {
  dateKey: string;
  status: MealStatus;
  vegCount: number;
  nonVegCount: number;
  note?: string;
}): MealEntry {
  const monthKey = input.dateKey.slice(0, 7);
  const note = sanitizeNote(input.note ?? '');

  if (input.status === 'skipped' || input.status === 'kitchen_closed') {
    return {
      dateKey: input.dateKey,
      monthKey,
      status: input.status,
      vegCount: 0,
      nonVegCount: 0,
      note,
    };
  }

  const vegCount = clampCount(input.vegCount);
  const nonVegCount = clampCount(input.nonVegCount);

  let status: MealStatus;
  if (vegCount === 0 && nonVegCount === 0) {
    status = 'skipped';
  } else if (vegCount > 0 && nonVegCount > 0) {
    status = 'mixed';
  } else if (nonVegCount > 0) {
    status = 'non_veg';
  } else {
    status = 'veg';
  }

  return {
    dateKey: input.dateKey,
    monthKey,
    status,
    vegCount,
    nonVegCount,
    note,
  };
}

/**
 * Checks whether an entry matches the standard daily subscription with no note.
 */
export function isDefaultSubscriptionEntry(entry: MealEntry, config: TiffinConfig): boolean {
  return (
    entry.status === 'veg' &&
    entry.vegCount === config.defaultVegCount &&
    entry.nonVegCount === 0 &&
    entry.note.trim() === ''
  );
}

export function resolveDay(
  dateKey: string,
  entry: MealEntry | undefined,
  config: TiffinConfig,
  todayKey: string,
): ResolvedDay {
  const { year, monthIndex, day } = parseDateKey(dateKey);
  const dayOfWeek = getDayOfWeek(year, monthIndex, day);
  const isSunday = dayOfWeek === 0;
  const isToday = dateKey === todayKey;
  const isFuture = dateKey > todayKey;

  if (!entry) {
    const vegCount = clampCount(config.defaultVegCount);
    const vegCost = vegCount * clampPrice(config.vegMealPrice);
    return {
      dateKey,
      monthKey: dateKey.slice(0, 7),
      dayOfMonth: day,
      dayOfWeek,
      isSunday,
      isToday,
      isFuture,
      isExplicit: false,
      isException: false,
      status: vegCount > 0 ? 'veg' : 'skipped',
      vegCount,
      nonVegCount: 0,
      vegCost,
      nonVegCost: 0,
      totalCost: vegCost,
      note: '',
    };
  }

  const normalized = normalizeMealEntry(entry);
  const vegCost = normalized.vegCount * clampPrice(config.vegMealPrice);
  const nonVegCost = normalized.nonVegCount * clampPrice(config.nonVegMealPrice);
  const isException =
    normalized.status !== 'veg' ||
    normalized.vegCount !== config.defaultVegCount ||
    normalized.nonVegCount > 0;

  return {
    dateKey,
    monthKey: normalized.monthKey,
    dayOfMonth: day,
    dayOfWeek,
    isSunday,
    isToday,
    isFuture,
    isExplicit: true,
    isException,
    status: normalized.status,
    vegCount: normalized.vegCount,
    nonVegCount: normalized.nonVegCount,
    vegCost,
    nonVegCost,
    totalCost: vegCost + nonVegCost,
    note: normalized.note,
  };
}

export function buildMonthDays(
  monthKey: string,
  entriesByDate: Record<string, MealEntry>,
  config: TiffinConfig,
  todayKey: string,
): ResolvedDay[] {
  const { year, monthIndex } = parseMonthKey(monthKey);
  const totalDays = getDaysInMonth(year, monthIndex);
  const days: ResolvedDay[] = [];

  for (let day = 1; day <= totalDays; day += 1) {
    const dateKey = formatDateKey(year, monthIndex, day);
    days.push(resolveDay(dateKey, entriesByDate[dateKey], config, todayKey));
  }

  return days;
}

export function calculateMonthlyBill(
  monthKey: string,
  entriesByDate: Record<string, MealEntry>,
  config: TiffinConfig,
  todayKey: string,
  scope: BillScope = 'full_month',
): MonthlyBillSummary {
  const allDays = buildMonthDays(monthKey, entriesByDate, config, todayKey);
  const billDays = scope === 'to_date' ? allDays.filter((d) => !d.isFuture) : allDays;

  let standardVegDays = 0;
  let adjustedVegDays = 0;
  let nonVegDays = 0;
  let mixedDays = 0;
  let skippedDays = 0;
  let kitchenClosedDays = 0;
  let exceptionCount = 0;
  let totalVegMeals = 0;
  let totalNonVegMeals = 0;
  let totalVegCost = 0;
  let totalNonVegCost = 0;

  for (const day of billDays) {
    if (day.isException) {
      exceptionCount += 1;
    }

    switch (day.status) {
      case 'veg':
        if (day.vegCount === config.defaultVegCount) {
          standardVegDays += 1;
        } else {
          adjustedVegDays += 1;
        }
        break;
      case 'non_veg':
        nonVegDays += 1;
        break;
      case 'mixed':
        mixedDays += 1;
        break;
      case 'skipped':
        skippedDays += 1;
        break;
      case 'kitchen_closed':
        kitchenClosedDays += 1;
        break;
    }

    totalVegMeals += day.vegCount;
    totalNonVegMeals += day.nonVegCount;
    totalVegCost += day.vegCost;
    totalNonVegCost += day.nonVegCost;
  }

  const grandTotal = totalVegCost + totalNonVegCost;
  const dailyStandardCost = clampCount(config.defaultVegCount) * clampPrice(config.vegMealPrice);
  const baselineTotal = billDays.length * dailyStandardCost;

  return {
    monthKey,
    scope,
    totalDaysInMonth: allDays.length,
    countedDays: billDays.length,
    standardVegDays,
    adjustedVegDays,
    nonVegDays,
    mixedDays,
    skippedDays,
    kitchenClosedDays,
    exceptionCount,
    totalVegMeals,
    totalNonVegMeals,
    totalVegCost,
    totalNonVegCost,
    grandTotal,
    baselineTotal,
    netDifferenceFromBaseline: grandTotal - baselineTotal,
    days: billDays,
  };
}

export function getDayShortLabel(day: ResolvedDay): string {
  switch (day.status) {
    case 'kitchen_closed':
      return 'Closed';
    case 'skipped':
      return 'Skipped';
    case 'non_veg':
      return `${day.nonVegCount} Non-Veg`;
    case 'mixed':
      return `${day.vegCount}V + ${day.nonVegCount}NV`;
    case 'veg':
      return `${day.vegCount} Veg`;
  }
}

export function getDayCategoryLabel(day: ResolvedDay, config: TiffinConfig): string {
  switch (day.status) {
    case 'kitchen_closed':
      return 'Kitchen Closed';
    case 'skipped':
      return 'Skipped Delivery';
    case 'non_veg':
      return day.isSunday ? 'Sunday Non-Veg' : 'Non-Veg Order';
    case 'mixed':
      return 'Mixed Veg & Non-Veg';
    case 'veg':
      return day.vegCount === config.defaultVegCount ? 'Standard Veg' : 'Adjusted Veg';
  }
}

/**
 * Generates a crisp plain-text bill suitable for WhatsApp / SMS sharing with the tiffin provider.
 */
export function formatBillForShare(summary: MonthlyBillSummary, config: TiffinConfig): string {
  const monthLabel = formatMonthLabel(summary.monthKey);
  const scopeLabel = summary.scope === 'to_date' ? 'To-Date Summary' : 'Final Monthly Bill';
  const lines: string[] = [
    `${config.serviceName} — ${monthLabel} (${scopeLabel})`,
    '----------------------------------------',
    `Veg Meals: ${summary.totalVegMeals} × ${formatINR(config.vegMealPrice)} = ${formatINR(summary.totalVegCost)}`,
  ];

  if (summary.totalNonVegMeals > 0) {
    lines.push(
      `Non-Veg Meals: ${summary.totalNonVegMeals} × ${formatINR(config.nonVegMealPrice)} = ${formatINR(summary.totalNonVegCost)}`,
    );
  }

  lines.push(
    `Days Counted: ${summary.countedDays} (Standard: ${summary.standardVegDays}, Adjusted Veg: ${summary.adjustedVegDays}, Non-Veg/Mixed: ${summary.nonVegDays + summary.mixedDays}, Skipped: ${summary.skippedDays}, Closed: ${summary.kitchenClosedDays})`,
    '----------------------------------------',
    `Total Payable: ${formatINR(summary.grandTotal)}`,
  );

  const exceptions = summary.days.filter((d) => d.isException);
  if (exceptions.length > 0) {
    lines.push('', 'Exceptions:');
    for (const day of exceptions) {
      const notePart = day.note ? ` (${day.note})` : '';
      lines.push(`- ${formatShortDate(day.dateKey)}: ${getDayShortLabel(day)} · ${formatINR(day.totalCost)}${notePart}`);
    }
  }

  return lines.join('\n');
}

/**
 * Generates an RFC-4180 CSV export of the monthly daily ledger.
 */
export function formatBillAsCSV(summary: MonthlyBillSummary, config: TiffinConfig): string {
  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replaceAll('"', '""')}"`;
    }
    return str;
  };

  const rows: string[] = [
    ['Date', 'Day', 'Category', 'Veg Meals', 'Veg Rate (INR)', 'Non-Veg Meals', 'Non-Veg Rate (INR)', 'Total (INR)', 'Note'].join(','),
  ];

  for (const day of summary.days) {
    rows.push(
      [
        day.dateKey,
        SHORT_DAY_NAMES[day.dayOfWeek],
        getDayCategoryLabel(day, config),
        day.vegCount,
        config.vegMealPrice,
        day.nonVegCount,
        config.nonVegMealPrice,
        day.totalCost,
        day.note,
      ]
        .map(escapeCsv)
        .join(','),
    );
  }

  rows.push(
    [
      'TOTAL',
      `${summary.countedDays} days`,
      summary.scope === 'to_date' ? 'To Date' : 'Full Month',
      summary.totalVegMeals,
      config.vegMealPrice,
      summary.totalNonVegMeals,
      config.nonVegMealPrice,
      summary.grandTotal,
      '',
    ]
      .map(escapeCsv)
      .join(','),
  );

  return rows.join('\n');
}

/**
 * Creates deterministic, realistic sample exceptions for the current month (and previous month)
 * so first-time visitors immediately see how default days, adjusted veg counts, Sunday non-veg,
 * skipped meals, and kitchen holidays affect the monthly bill.
 */
export function createSeedEntries(todayKey: string): Record<string, MealEntry> {
  const { year, monthIndex, day: todayDay } = parseDateKey(todayKey);
  const entries: Record<string, MealEntry> = {};

  const put = (y: number, m: number, d: number, status: MealStatus, vegCount: number, nonVegCount: number, note: string) => {
    const maxDay = getDaysInMonth(y, m);
    if (d < 1 || d > maxDay) return;
    const dateKey = formatDateKey(y, m, d);
    entries[dateKey] = normalizeMealEntry({ dateKey, status, vegCount, nonVegCount, note });
  };

  const daysInCurrent = getDaysInMonth(year, monthIndex);
  const sundaysInCurrent: number[] = [];
  for (let d = 1; d <= daysInCurrent; d += 1) {
    if (getDayOfWeek(year, monthIndex, d) === 0) {
      sundaysInCurrent.push(d);
    }
  }

  // Pick a Sunday for the Sunday Non-Veg special (preferring the first Sunday <= today, else first Sunday of month)
  const pastOrTodaySunday = sundaysInCurrent.filter((d) => d <= todayDay).pop() ?? sundaysInCurrent[0];
  if (pastOrTodaySunday) {
    put(year, monthIndex, pastOrTodaySunday, 'non_veg', 0, 2, 'Sunday chicken curry tiffin for two');
  }

  // Pick non-Sunday weekdays for realistic exceptions in current month
  const pickWeekday = (preferred: number, used: Set<number>): number => {
    for (let offset = 0; offset < daysInCurrent; offset += 1) {
      const candidates = [preferred - offset, preferred + offset];
      for (const c of candidates) {
        if (c >= 1 && c <= daysInCurrent && !used.has(c) && getDayOfWeek(year, monthIndex, c) !== 0) {
          return c;
        }
      }
    }
    return 1;
  };

  const used = new Set<number>(pastOrTodaySunday ? [pastOrTodaySunday] : []);

  const dTwoVeg = pickWeekday(Math.max(2, Math.min(todayDay - 1, 3)), used);
  used.add(dTwoVeg);
  put(year, monthIndex, dTwoVeg, 'veg', 2, 0, 'One person at office');

  const dSkipped = pickWeekday(Math.max(4, Math.min(todayDay, 5)), used);
  used.add(dSkipped);
  put(year, monthIndex, dSkipped, 'skipped', 0, 0, 'Family lunch out');

  const dOneVeg = pickWeekday(Math.max(6, Math.min(todayDay, 8)), used);
  used.add(dOneVeg);
  put(year, monthIndex, dOneVeg, 'veg', 1, 0, 'Only one meal needed');

  const dClosed = pickWeekday(Math.max(1, Math.min(todayDay - 1, 9)), used);
  used.add(dClosed);
  put(year, monthIndex, dClosed, 'kitchen_closed', 0, 0, 'Kitchen closed for holiday');

  // Seed previous month with a realistic completed cycle so month switching is rich
  const prevMonthKey = shiftMonthKey(formatMonthKey(year, monthIndex), -1);
  const prev = parseMonthKey(prevMonthKey);
  const prevDays = getDaysInMonth(prev.year, prev.monthIndex);
  const prevSundays: number[] = [];
  for (let d = 1; d <= prevDays; d += 1) {
    if (getDayOfWeek(prev.year, prev.monthIndex, d) === 0) prevSundays.push(d);
  }
  if (prevSundays[1]) put(prev.year, prev.monthIndex, prevSundays[1], 'non_veg', 0, 2, 'Sunday fish thali for two');
  if (prevSundays[3]) put(prev.year, prev.monthIndex, prevSundays[3], 'non_veg', 0, 2, 'Sunday mutton curry for two');
  put(prev.year, prev.monthIndex, 4, 'veg', 2, 0, 'Adjusted to two veg meals');
  put(prev.year, prev.monthIndex, 11, 'kitchen_closed', 0, 0, 'Tiffin kitchen closed');
  put(prev.year, prev.monthIndex, 18, 'skipped', 0, 0, 'Travel day');
  put(prev.year, prev.monthIndex, 24, 'veg', 1, 0, 'Single veg tiffin');

  return entries;
}
