export type MealStatus = 'veg' | 'non_veg' | 'mixed' | 'skipped' | 'kitchen_closed';

export interface TiffinConfig {
  serviceName: string;
  vegMealPrice: number;
  nonVegMealPrice: number;
  defaultVegCount: number;
  defaultNonVegSundayCount: number;
}

export interface MealEntry {
  dateKey: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  status: MealStatus;
  vegCount: number;
  nonVegCount: number;
  note: string;
}

export type BillSettlementStatus = 'open' | 'settled';

export interface MonthlyBillRecord {
  monthKey: string; // YYYY-MM
  status: BillSettlementStatus;
  settledAmount: number;
  paymentNote: string;
}

export type BillScope = 'to_date' | 'full_month';

export interface ResolvedDay {
  dateKey: string;
  monthKey: string;
  dayOfMonth: number;
  dayOfWeek: number; // 0 = Sun, 6 = Sat
  isSunday: boolean;
  isToday: boolean;
  isFuture: boolean;
  isExplicit: boolean;
  isException: boolean;
  status: MealStatus;
  vegCount: number;
  nonVegCount: number;
  vegCost: number;
  nonVegCost: number;
  totalCost: number;
  note: string;
}

export interface MonthlyBillSummary {
  monthKey: string;
  scope: BillScope;
  totalDaysInMonth: number;
  countedDays: number;
  standardVegDays: number;
  adjustedVegDays: number;
  nonVegDays: number;
  mixedDays: number;
  skippedDays: number;
  kitchenClosedDays: number;
  exceptionCount: number;
  totalVegMeals: number;
  totalNonVegMeals: number;
  totalVegCost: number;
  totalNonVegCost: number;
  grandTotal: number;
  baselineTotal: number;
  netDifferenceFromBaseline: number;
  days: ResolvedDay[];
}

export type AppView = 'calendar' | 'log' | 'bill' | 'rates';
