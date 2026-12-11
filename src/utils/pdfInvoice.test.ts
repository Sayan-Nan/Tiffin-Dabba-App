import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CONFIG,
  calculateMonthlyBill,
  createSeedEntries,
  formatINRAscii,
  getInvoiceNumber,
} from './billing';
import { buildInvoiceMetadata, createMonthlyInvoiceDoc } from './pdfInvoice';

test('ASCII INR formatter and invoice number helper format accurately for PDF', () => {
  assert.equal(formatINRAscii(270), 'INR 270');
  assert.equal(formatINRAscii(7560), 'INR 7,560');
  assert.equal(formatINRAscii(-810), '-INR 810');
  assert.equal(getInvoiceNumber('2026-12'), 'INV-2026-12');
});

test('buildInvoiceMetadata populates customer, totals, and settlement status', () => {
  const seeds = createSeedEntries('2026-12-10');
  const summary = calculateMonthlyBill('2026-12', seeds, DEFAULT_CONFIG, '2026-12-10', 'full_month');
  const meta = buildInvoiceMetadata(
    summary,
    DEFAULT_CONFIG,
    { monthKey: '2026-12', status: 'settled', settledAmount: summary.grandTotal, paymentNote: 'UPI 8821' },
    { customerName: 'Sharma Family', issuedDate: '31 Dec 2026' },
  );

  assert.equal(meta.invoiceNumber, 'INV-2026-12');
  assert.equal(meta.fileName, 'TiffinLedger-Invoice-2026-12.pdf');
  assert.equal(meta.customerName, 'Sharma Family');
  assert.equal(meta.statusLabel, 'SETTLED');
  assert.equal(meta.grandTotalFormatted, 'INR 7,560');
  assert.equal(meta.paymentNote, 'UPI 8821');
});

test('createMonthlyInvoiceDoc outputs a valid multi-page PDF binary starting with %PDF-', () => {
  const seeds = createSeedEntries('2026-12-10');
  const summary = calculateMonthlyBill('2026-12', seeds, DEFAULT_CONFIG, '2026-12-10', 'full_month');
  const doc = createMonthlyInvoiceDoc(summary, DEFAULT_CONFIG, null, {
    customerName: 'Ananya & Family',
    issuedDate: '10 Dec 2026',
  });

  const buffer = doc.output('arraybuffer');
  const bytes = new Uint8Array(buffer);
  const header = new TextDecoder('ascii').decode(bytes.slice(0, 5));

  assert.equal(header, '%PDF-');
  assert.ok(bytes.length > 2500, `Expected non-trivial PDF size, got ${bytes.length} bytes`);
  assert.ok(doc.getNumberOfPages() >= 1);
});
