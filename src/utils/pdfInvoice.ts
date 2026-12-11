import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { MonthlyBillRecord, MonthlyBillSummary, TiffinConfig } from '../types';
import {
  formatINRAscii,
  formatMonthLabel,
  formatShortDate,
  getDayCategoryLabel,
  getInvoiceNumber,
  sanitizeNote,
} from './billing';

export interface InvoiceOptions {
  customerName?: string;
  issuedDate?: string;
}

export interface InvoiceMetadata {
  invoiceNumber: string;
  fileName: string;
  serviceName: string;
  customerName: string;
  monthLabel: string;
  scopeLabel: string;
  issuedDate: string;
  statusLabel: string;
  paymentNote: string;
  grandTotalFormatted: string;
  baselineFormatted: string;
  diffFormatted: string;
}

export function buildInvoiceMetadata(
  summary: MonthlyBillSummary,
  config: TiffinConfig,
  billRecord: MonthlyBillRecord | null,
  options: InvoiceOptions = {},
): InvoiceMetadata {
  const invoiceNumber = getInvoiceNumber(summary.monthKey);
  const customerName = sanitizeNote(options.customerName ?? '') || 'Household Customer';
  const monthLabel = formatMonthLabel(summary.monthKey);
  const scopeLabel = summary.scope === 'to_date' ? 'To-Date Statement' : 'Full Month Statement';
  const issuedDate =
    options.issuedDate ??
    new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  const isSettled = billRecord?.status === 'settled';
  const diff = summary.netDifferenceFromBaseline;
  const diffFormatted =
    diff === 0
      ? 'Matches baseline'
      : diff > 0
        ? `+${formatINRAscii(diff)} vs baseline`
        : `${formatINRAscii(diff)} vs baseline`;

  return {
    invoiceNumber,
    fileName: `TiffinLedger-Invoice-${summary.monthKey}.pdf`,
    serviceName: config.serviceName,
    customerName,
    monthLabel,
    scopeLabel,
    issuedDate,
    statusLabel: isSettled ? 'SETTLED' : 'OPEN BALANCE',
    paymentNote: billRecord?.paymentNote ?? '',
    grandTotalFormatted: formatINRAscii(summary.grandTotal),
    baselineFormatted: formatINRAscii(summary.baselineTotal),
    diffFormatted,
  };
}

export function createMonthlyInvoiceDoc(
  summary: MonthlyBillSummary,
  config: TiffinConfig,
  billRecord: MonthlyBillRecord | null,
  options: InvoiceOptions = {},
): jsPDF {
  const meta = buildInvoiceMetadata(summary, config, billRecord, options);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;

  // Brand top stripe (Botanical pine green)
  doc.setFillColor(20, 83, 45);
  doc.rect(0, 0, pageWidth, 4, 'F');

  // Header left: Vendor / Kitchen details
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(17, 24, 39);
  doc.text(meta.serviceName, marginX, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(75, 85, 99);
  doc.text(
    `Daily Homestyle Tiffin Subscription  |  Veg: ${formatINRAscii(config.vegMealPrice)}/meal  |  Non-Veg: ${formatINRAscii(config.nonVegMealPrice)}/meal`,
    marginX,
    24,
  );

  // Header right: Invoice title & number
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(20, 83, 45);
  doc.text('MONTHLY BILL INVOICE', pageWidth - marginX, 15, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(75, 85, 99);
  doc.text(`Invoice #: ${meta.invoiceNumber}`, pageWidth - marginX, 20.5, { align: 'right' });
  doc.text(`Issued: ${meta.issuedDate}`, pageWidth - marginX, 25.5, { align: 'right' });

  // Hairline divider
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.4);
  doc.line(marginX, 30, pageWidth - marginX, 30);

  // Bill To & Billing Summary Box
  const infoY = 37;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text('BILL TO', marginX, infoY);
  doc.text('BILLING PERIOD', marginX + 68, infoY);
  doc.text('TOTAL PAYABLE', pageWidth - marginX, infoY, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(17, 24, 39);
  doc.text(meta.customerName, marginX, infoY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(meta.monthLabel, marginX + 68, infoY + 6);
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text(
    `${meta.scopeLabel} (${summary.countedDays} of ${summary.totalDaysInMonth} days)`,
    marginX + 68,
    infoY + 11,
  );

  // Right total block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(20, 83, 45);
  doc.text(meta.grandTotalFormatted, pageWidth - marginX, infoY + 6.5, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  if (billRecord?.status === 'settled') {
    doc.setTextColor(20, 83, 45);
  } else {
    doc.setTextColor(180, 83, 9);
  }
  doc.text(`Status: ${meta.statusLabel}`, pageWidth - marginX, infoY + 11.5, { align: 'right' });

  let nextY = infoY + 18;
  if (meta.paymentNote) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(75, 85, 99);
    doc.text(`Payment Ref: ${meta.paymentNote}`, marginX, nextY);
    nextY += 6;
  }

  // Itemized Summary Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 24, 39);
  doc.text('Itemized Meal Summary', marginX, nextY + 2);

  const offDays = summary.skippedDays + summary.kitchenClosedDays;
  const vegBreakdown = `${summary.standardVegDays} standard ${summary.standardVegDays === 1 ? 'day' : 'days'} (${config.defaultVegCount}/day), ${summary.adjustedVegDays} adjusted ${summary.adjustedVegDays === 1 ? 'day' : 'days'}${summary.mixedDays > 0 ? `, ${summary.mixedDays} mixed` : ''}`;
  const nonVegBreakdown = `${summary.nonVegDays} non-veg ${summary.nonVegDays === 1 ? 'day' : 'days'}${summary.mixedDays > 0 ? `, ${summary.mixedDays} mixed` : ''}`;
  const offBreakdown = `${summary.skippedDays} skipped, ${summary.kitchenClosedDays} kitchen closed`;

  autoTable(doc, {
    startY: nextY + 5,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    headStyles: {
      fillColor: [243, 244, 246],
      textColor: [55, 65, 81],
      fontStyle: 'bold',
      fontSize: 8.5,
      lineColor: [229, 231, 235],
      lineWidth: 0.2,
    },
    styles: {
      fontSize: 8.5,
      textColor: [17, 24, 39],
      cellPadding: 3,
      lineColor: [229, 231, 235],
      lineWidth: 0.2,
    },
    columnStyles: {
      0: { cellWidth: 42, fontStyle: 'bold' },
      1: { cellWidth: 'auto', textColor: [75, 85, 99] },
      2: { halign: 'right', cellWidth: 20 },
      3: { halign: 'right', cellWidth: 26 },
      4: { halign: 'right', cellWidth: 28, fontStyle: 'bold' },
    },
    head: [['Item', 'Breakdown', 'Qty', 'Unit Rate', 'Amount']],
    body: [
      [
        'Vegetarian Meals',
        vegBreakdown,
        String(summary.totalVegMeals),
        formatINRAscii(config.vegMealPrice),
        formatINRAscii(summary.totalVegCost),
      ],
      [
        'Non-Vegetarian Meals',
        nonVegBreakdown,
        String(summary.totalNonVegMeals),
        formatINRAscii(config.nonVegMealPrice),
        formatINRAscii(summary.totalNonVegCost),
      ],
      [
        'Skipped & Closed Days',
        offBreakdown,
        `${offDays} ${offDays === 1 ? 'day' : 'days'}`,
        'INR 0',
        'INR 0',
      ],
    ],
    foot: [
      [
        { content: 'Total Payable', colSpan: 4, styles: { halign: 'left', fontStyle: 'bold', fontSize: 9.5 } },
        { content: meta.grandTotalFormatted, styles: { halign: 'right', fontStyle: 'bold', fontSize: 10, textColor: [20, 83, 45] } },
      ],
    ],
    footStyles: {
      fillColor: [249, 250, 251],
      textColor: [17, 24, 39],
      lineColor: [17, 24, 39],
      lineWidth: 0.3,
    },
  });

  const afterSummaryY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 115;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(107, 114, 128);
  doc.text(
    `Standard baseline (${summary.countedDays} days x ${config.defaultVegCount} veg): ${meta.baselineFormatted} (${meta.diffFormatted})`,
    marginX,
    afterSummaryY + 5,
  );

  // Daily Delivery Ledger Table
  const ledgerStartY = afterSummaryY + 13;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 24, 39);
  doc.text('Daily Delivery Ledger', marginX, ledgerStartY);

  autoTable(doc, {
    startY: ledgerStartY + 3,
    margin: { left: marginX, right: marginX, bottom: 18 },
    theme: 'striped',
    headStyles: {
      fillColor: [20, 83, 45],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    alternateRowStyles: {
      fillColor: [248, 249, 250],
    },
    styles: {
      fontSize: 8,
      textColor: [17, 24, 39],
      cellPadding: 2.3,
    },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 34 },
      2: { halign: 'right', cellWidth: 14 },
      3: { halign: 'right', cellWidth: 18 },
      4: { cellWidth: 'auto', textColor: [75, 85, 99] },
      5: { halign: 'right', cellWidth: 24, fontStyle: 'bold' },
    },
    head: [['Date', 'Selection', 'Veg', 'Non-Veg', 'Note', 'Total']],
    body: summary.days.map((day) => [
      formatShortDate(day.dateKey),
      getDayCategoryLabel(day, config),
      String(day.vegCount),
      String(day.nonVegCount),
      day.note || '-',
      formatINRAscii(day.totalCost),
    ]),
  });

  // Page numbers & footer on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 13, marginX + contentWidth, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text(`${meta.serviceName}  ·  ${meta.invoiceNumber}`, marginX, pageHeight - 8);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - marginX, pageHeight - 8, { align: 'right' });
  }

  return doc;
}

export function downloadMonthlyInvoicePDF(
  summary: MonthlyBillSummary,
  config: TiffinConfig,
  billRecord: MonthlyBillRecord | null,
  options: InvoiceOptions = {},
): string {
  const meta = buildInvoiceMetadata(summary, config, billRecord, options);
  const doc = createMonthlyInvoiceDoc(summary, config, billRecord, options);
  doc.save(meta.fileName);
  return meta.fileName;
}
