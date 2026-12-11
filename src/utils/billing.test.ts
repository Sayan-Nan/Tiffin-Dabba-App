import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CONFIG,
  calculateMonthlyBill,
  createSeedEntries,
  formatBillAsCSV,
  formatBillForShare,
  formatINR,
  normalizeMealEntry,
  resolveDay,
} from './billing';
import type { MealEntry } from '../types';

test('default day resolves to 3 veg meals at INR 90 each (INR 270)', () => {
  const day = resolveDay('2026-12-03', undefined, DEFAULT_CONFIG, '2026-12-10');
  assert.equal(day.status, 'veg');
  assert.equal(day.vegCount, 3);
  assert.equal(day.nonVegCount, 0);
  assert.equal(day.totalCost, 270);
  assert.equal(day.isExplicit, false);
  assert.equal(day.isException, false);
});

test('Sunday 2 non-veg meals calculate to INR 270', () => {
  const entry = normalizeMealEntry({
    dateKey: '2026-12-06',
    status: 'non_veg',
    vegCount: 0,
    nonVegCount: 2,
    note: 'Sunday non-veg special',
  });
  const day = resolveDay('2026-12-06', entry, DEFAULT_CONFIG, '2026-12-10');
  assert.equal(day.isSunday, true);
  assert.equal(day.status, 'non_veg');
  assert.equal(day.vegCount, 0);
  assert.equal(day.nonVegCount, 2);
  assert.equal(day.totalCost, 270);
  assert.equal(day.isException, true);
});

test('adjusted veg orders (1 veg = 90, 2 veg = 180) and mixed orders calculate accurately', () => {
  const oneVeg = resolveDay(
    '2026-12-04',
    normalizeMealEntry({ dateKey: '2026-12-04', status: 'veg', vegCount: 1, nonVegCount: 0 }),
    DEFAULT_CONFIG,
    '2026-12-10',
  );
  assert.equal(oneVeg.totalCost, 90);
  assert.equal(oneVeg.isException, true);

  const twoVeg = resolveDay(
    '2026-12-05',
    normalizeMealEntry({ dateKey: '2026-12-05', status: 'veg', vegCount: 2, nonVegCount: 0 }),
    DEFAULT_CONFIG,
    '2026-12-10',
  );
  assert.equal(twoVeg.totalCost, 180);
  assert.equal(twoVeg.isException, true);

  const mixed = resolveDay(
    '2026-12-06',
    normalizeMealEntry({ dateKey: '2026-12-06', status: 'mixed', vegCount: 1, nonVegCount: 2 }),
    DEFAULT_CONFIG,
    '2026-12-10',
  );
  assert.equal(mixed.status, 'mixed');
  assert.equal(mixed.totalCost, 360); // 90 + 270
});

test('skipped and kitchen_closed force zero counts and zero cost', () => {
  const closed = normalizeMealEntry({
    dateKey: '2026-12-08',
    status: 'kitchen_closed',
    vegCount: 3,
    nonVegCount: 2,
    note: 'Holiday',
  });
  assert.equal(closed.vegCount, 0);
  assert.equal(closed.nonVegCount, 0);

  const resolvedClosed = resolveDay('2026-12-08', closed, DEFAULT_CONFIG, '2026-12-10');
  assert.equal(resolvedClosed.totalCost, 0);
  assert.equal(resolvedClosed.isException, true);
});

test('monthly bill accurately aggregates defaults and exceptions for full_month and to_date', () => {
  // December 2026 has 31 days. Standard baseline = 31 * 270 = 8370
  const entries: Record<string, MealEntry> = {
    '2026-12-02': normalizeMealEntry({ dateKey: '2026-12-02', status: 'veg', vegCount: 2, nonVegCount: 0 }), // -90
    '2026-12-04': normalizeMealEntry({ dateKey: '2026-12-04', status: 'veg', vegCount: 1, nonVegCount: 0 }), // -180
    '2026-12-06': normalizeMealEntry({ dateKey: '2026-12-06', status: 'non_veg', vegCount: 0, nonVegCount: 2 }), // 270 (0 diff)
    '2026-12-07': normalizeMealEntry({ dateKey: '2026-12-07', status: 'skipped', vegCount: 0, nonVegCount: 0 }), // -270
    '2026-12-09': normalizeMealEntry({ dateKey: '2026-12-09', status: 'kitchen_closed', vegCount: 0, nonVegCount: 0 }), // -270
  };

  // To-date on Dec 10 (10 days):
  // Baseline = 10 * 270 = 2700
  // Actual: 5 standard days (15 veg = 1350) + 2 veg (180) + 1 veg (90) + 2 non-veg (270) + skipped (0) + closed (0) = 1890
  const toDate = calculateMonthlyBill('2026-12', entries, DEFAULT_CONFIG, '2026-12-10', 'to_date');
  assert.equal(toDate.countedDays, 10);
  assert.equal(toDate.standardVegDays, 5);
  assert.equal(toDate.adjustedVegDays, 2);
  assert.equal(toDate.nonVegDays, 1);
  assert.equal(toDate.skippedDays, 1);
  assert.equal(toDate.kitchenClosedDays, 1);
  assert.equal(toDate.totalVegMeals, 18);
  assert.equal(toDate.totalNonVegMeals, 2);
  assert.equal(toDate.totalVegCost, 1620);
  assert.equal(toDate.totalNonVegCost, 270);
  assert.equal(toDate.grandTotal, 1890);
  assert.equal(toDate.baselineTotal, 2700);
  assert.equal(toDate.netDifferenceFromBaseline, -810);

  // Full month (31 days):
  // Baseline = 8370; diff = -810 => grandTotal = 7560
  const fullMonth = calculateMonthlyBill('2026-12', entries, DEFAULT_CONFIG, '2026-12-10', 'full_month');
  assert.equal(fullMonth.countedDays, 31);
  assert.equal(fullMonth.grandTotal, 7560);
  assert.equal(fullMonth.netDifferenceFromBaseline, -810);
});

test('INR formatting, shareable bill text, CSV export, and seed entries work cleanly', () => {
  assert.equal(formatINR(270), '₹270');
  assert.equal(formatINR(7560), '₹7,560');
  assert.equal(formatINR(-810), '-₹810');

  const seeds = createSeedEntries('2026-12-10');
  assert.ok(Object.keys(seeds).length >= 5);

  const summary = calculateMonthlyBill('2026-12', seeds, DEFAULT_CONFIG, '2026-12-10', 'full_month');
  const text = formatBillForShare(summary, DEFAULT_CONFIG);
  assert.match(text, /Home Kitchen Tiffin/);
  assert.match(text, /Total Payable:/);

  const csv = formatBillAsCSV(summary, DEFAULT_CONFIG);
  const csvLines = csv.trim().split('\n');
  assert.equal(csvLines.length, 33); // header + 31 days + TOTAL
});
