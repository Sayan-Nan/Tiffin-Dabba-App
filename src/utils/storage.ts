import type { MealEntry, MonthlyBillRecord, TiffinConfig } from '../types';
import {
  DEFAULT_CONFIG,
  clampCount,
  clampPrice,
  createSeedEntries,
  normalizeMealEntry,
  sanitizeNote,
  sanitizeServiceName,
} from './billing';

const STORAGE_KEYS = {
  config: 'tiffinledger:v1:config',
  entries: 'tiffinledger:v1:entries',
  bills: 'tiffinledger:v1:bills',
  seeded: 'tiffinledger:v1:seeded',
} as const;

export interface LocalWorkspaceState {
  config: TiffinConfig;
  entries: Record<string, MealEntry>;
  bills: Record<string, MonthlyBillRecord>;
}

export function loadLocalWorkspace(todayKey: string): LocalWorkspaceState {
  try {
    const rawConfig = localStorage.getItem(STORAGE_KEYS.config);
    const rawEntries = localStorage.getItem(STORAGE_KEYS.entries);
    const rawBills = localStorage.getItem(STORAGE_KEYS.bills);
    const hasSeeded = localStorage.getItem(STORAGE_KEYS.seeded) === 'true';

    let config: TiffinConfig = { ...DEFAULT_CONFIG };
    if (rawConfig) {
      const parsed = JSON.parse(rawConfig) as Partial<TiffinConfig>;
      config = {
        serviceName: sanitizeServiceName(parsed.serviceName ?? DEFAULT_CONFIG.serviceName),
        vegMealPrice: clampPrice(parsed.vegMealPrice ?? DEFAULT_CONFIG.vegMealPrice),
        nonVegMealPrice: clampPrice(parsed.nonVegMealPrice ?? DEFAULT_CONFIG.nonVegMealPrice),
        defaultVegCount: clampCount(parsed.defaultVegCount ?? DEFAULT_CONFIG.defaultVegCount),
        defaultNonVegSundayCount: clampCount(
          parsed.defaultNonVegSundayCount ?? DEFAULT_CONFIG.defaultNonVegSundayCount,
        ),
      };
    }

    let entries: Record<string, MealEntry> = {};
    if (rawEntries) {
      const parsed = JSON.parse(rawEntries) as Record<string, MealEntry>;
      for (const [key, value] of Object.entries(parsed)) {
        if (value && typeof value === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(key)) {
          entries[key] = normalizeMealEntry({
            dateKey: key,
            status: value.status,
            vegCount: value.vegCount,
            nonVegCount: value.nonVegCount,
            note: value.note,
          });
        }
      }
    } else if (!hasSeeded) {
      entries = createSeedEntries(todayKey);
      localStorage.setItem(STORAGE_KEYS.entries, JSON.stringify(entries));
      localStorage.setItem(STORAGE_KEYS.seeded, 'true');
    }

    const bills: Record<string, MonthlyBillRecord> = {};
    if (rawBills) {
      const parsed = JSON.parse(rawBills) as Record<string, MonthlyBillRecord>;
      for (const [key, value] of Object.entries(parsed)) {
        if (value && typeof value === 'object' && /^\d{4}-\d{2}$/.test(key)) {
          bills[key] = {
            monthKey: key,
            status: value.status === 'settled' ? 'settled' : 'open',
            settledAmount: Number(value.settledAmount ?? 0),
            paymentNote: sanitizeNote(String(value.paymentNote ?? '')),
          };
        }
      }
    }

    return { config, entries, bills };
  } catch {
    return {
      config: { ...DEFAULT_CONFIG },
      entries: createSeedEntries(todayKey),
      bills: {},
    };
  }
}

export function saveLocalConfig(config: TiffinConfig): void {
  try {
    localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config));
  } catch {
    // Ignore quota errors in restricted contexts
  }
}

export function saveLocalEntries(entries: Record<string, MealEntry>): void {
  try {
    localStorage.setItem(STORAGE_KEYS.entries, JSON.stringify(entries));
    localStorage.setItem(STORAGE_KEYS.seeded, 'true');
  } catch {
    // Ignore quota errors
  }
}

export function saveLocalBills(bills: Record<string, MonthlyBillRecord>): void {
  try {
    localStorage.setItem(STORAGE_KEYS.bills, JSON.stringify(bills));
  } catch {
    // Ignore quota errors
  }
}

export function resetLocalWorkspaceToDemo(todayKey: string): LocalWorkspaceState {
  const fresh: LocalWorkspaceState = {
    config: { ...DEFAULT_CONFIG },
    entries: createSeedEntries(todayKey),
    bills: {},
  };
  saveLocalConfig(fresh.config);
  saveLocalEntries(fresh.entries);
  saveLocalBills(fresh.bills);
  return fresh;
}
