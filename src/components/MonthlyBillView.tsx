import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, FileDown, Printer } from 'lucide-react';
import type { MonthlyBillRecord, MonthlyBillSummary, TiffinConfig } from '../types';
import {
  formatBillAsCSV,
  formatBillForShare,
  formatINR,
  formatMonthLabel,
  formatShortDate,
  getDayCategoryLabel,
  getInvoiceNumber,
} from '../utils/billing';
import { downloadMonthlyInvoicePDF } from '../utils/pdfInvoice';
import { loadCustomerName, saveCustomerName } from '../utils/theme';

interface MonthlyBillViewProps {
  summary: MonthlyBillSummary;
  config: TiffinConfig;
  billRecord: MonthlyBillRecord | null;
  onUpdateBillRecord: (record: MonthlyBillRecord) => void;
  onEditDay: (dateKey: string) => void;
}

export function MonthlyBillView({
  summary,
  config,
  billRecord,
  onUpdateBillRecord,
  onEditDay,
}: MonthlyBillViewProps) {
  const [copied, setCopied] = useState(false);
  const [pdfSaved, setPdfSaved] = useState(false);
  const [paymentNote, setPaymentNote] = useState(billRecord?.paymentNote ?? '');
  const [customerName, setCustomerName] = useState<string>(() => loadCustomerName());

  useEffect(() => {
    setPaymentNote(billRecord?.paymentNote ?? '');
  }, [summary.monthKey, billRecord?.paymentNote]);

  const isSettled = billRecord?.status === 'settled';
  const offDays = summary.skippedDays + summary.kitchenClosedDays;
  const invoiceNumber = getInvoiceNumber(summary.monthKey);
  const issuedDate = useMemo(
    () =>
      new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    [],
  );
  const displayCustomerName = customerName.trim() || 'Household Customer';

  const handleCustomerNameChange = (value: string) => {
    setCustomerName(value);
    saveCustomerName(value);
  };

  const handleDownloadPDF = () => {
    downloadMonthlyInvoicePDF(summary, config, billRecord, {
      customerName: displayCustomerName,
      issuedDate,
    });
    setPdfSaved(true);
    window.setTimeout(() => setPdfSaved(false), 2500);
  };

  const handleCopyBill = async () => {
    const text = formatBillForShare(summary, config);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadCSV = () => {
    const csv = formatBillAsCSV(summary, config);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tiffin-bill-${summary.monthKey}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleToggleSettled = () => {
    onUpdateBillRecord({
      monthKey: summary.monthKey,
      status: isSettled ? 'open' : 'settled',
      settledAmount: summary.grandTotal,
      paymentNote: paymentNote.trim(),
    });
  };

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="no-print flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="text-sm text-gray-600 dark:text-gray-400">
          <span className="font-semibold text-gray-900 dark:text-gray-100">
            {summary.scope === 'to_date' ? 'To-Date Statement' : 'Full Month Final Statement'}
          </span>
          <span className="mx-2 text-gray-300 dark:text-gray-700" aria-hidden="true">·</span>
          <span className="tabular-nums">
            {summary.countedDays} {summary.countedDays === 1 ? 'day' : 'days'} included
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPDF}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] text-xs sm:text-sm font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-[#15803D] dark:hover:bg-[#16A34A] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {pdfSaved ? (
              <Check className="w-4 h-4" aria-hidden="true" />
            ) : (
              <FileDown className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{pdfSaved ? 'PDF Saved' : 'Download PDF Invoice'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4 text-gray-500 dark:text-gray-400" aria-hidden="true" />
            <span>Print Invoice</span>
          </button>

          <button
            type="button"
            onClick={handleCopyBill}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="w-4 h-4 text-[#14532D] dark:text-[#4ADE80]" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4 text-gray-500 dark:text-gray-400" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied Bill' : 'Copy WhatsApp'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 text-gray-500 dark:text-gray-400" aria-hidden="true" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Customer Name Customization Bar (for PDF & Print Invoice) */}
      <div className="no-print bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 rounded-xl px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <label
            htmlFor="customer-name"
            className="block text-xs font-semibold text-gray-900 dark:text-gray-100"
          >
            Bill To (Customer name on PDF & printed invoice)
          </label>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Included automatically when you download or print the invoice.
          </p>
        </div>
        <input
          id="customer-name"
          type="text"
          maxLength={80}
          value={customerName}
          onChange={(e) => handleCustomerNameChange(e.target.value)}
          placeholder="Household Customer"
          className="w-full sm:w-72 px-3 py-2 min-h-[40px] text-sm bg-gray-50 dark:bg-[#0E1520] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:bg-white dark:focus:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 dark:focus:ring-[#4ADE80]/25 focus:border-[#14532D] dark:focus:border-[#4ADE80]"
        />
      </div>

      {/* Printable Statement Sheet */}
      <article className="print-invoice bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
        {/* Top Brand Accent Stripe */}
        <div className="h-1.5 bg-[#14532D] dark:bg-[#15803D]" aria-hidden="true" />

        {/* Statement Header */}
        <div className="p-6 sm:p-8 border-b border-gray-200 dark:border-gray-800 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
            <div className="space-y-1">
              <p className="text-xs font-semibold tracking-wide text-[#14532D] dark:text-[#4ADE80]">
                MONTHLY BILL INVOICE
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">
                {config.serviceName}
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                Veg: {formatINR(config.vegMealPrice)}/meal · Non-Veg: {formatINR(config.nonVegMealPrice)}/meal
              </p>
            </div>

            <div className="sm:text-right space-y-1">
              <p className="text-xs font-mono tabular-nums text-gray-500 dark:text-gray-400">
                Invoice #{invoiceNumber} · Issued {issuedDate}
              </p>
              <p
                data-testid="bill-grand-total"
                className="font-mono tabular-nums text-3xl sm:text-4xl font-bold text-gray-900 dark:text-gray-100"
              >
                {formatINR(summary.grandTotal)}
              </p>
              <p className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {isSettled ? 'Status: Settled' : 'Status: Open Balance'}
              </p>
            </div>
          </div>

          {/* Invoice Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-gray-100 dark:border-gray-800 text-sm">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Bill To</p>
              <p
                data-testid="invoice-bill-to"
                className="font-semibold text-gray-900 dark:text-gray-100 mt-0.5"
              >
                {displayCustomerName}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Billing Period</p>
              <p className="font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                {formatMonthLabel(summary.monthKey)}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {summary.countedDays} of {summary.totalDaysInMonth} days ({summary.scope === 'to_date' ? 'To Date' : 'Full Month'})
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Standard Baseline</p>
              <p className="font-mono tabular-nums font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                {formatINR(summary.baselineTotal)}
              </p>
              <p className="text-xs font-mono tabular-nums text-gray-500 dark:text-gray-400">
                {summary.netDifferenceFromBaseline >= 0 ? '+' : ''}
                {formatINR(summary.netDifferenceFromBaseline)} vs standard
              </p>
            </div>
          </div>

          {billRecord?.paymentNote && (
            <p className="text-xs text-gray-600 dark:text-gray-400 pt-2">
              <span className="font-semibold text-gray-800 dark:text-gray-200">Payment Reference:</span>{' '}
              {billRecord.paymentNote}
            </p>
          )}
        </div>

        {/* Itemized Cost Summary */}
        <div className="p-6 sm:p-8 border-b border-gray-200 dark:border-gray-800 space-y-4">
          <h3 className="font-display text-base font-semibold text-gray-900 dark:text-gray-100">
            Itemized meal calculation
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                  <th className="py-2.5 text-left font-medium">Item</th>
                  <th className="py-2.5 text-left font-medium">Breakdown</th>
                  <th className="py-2.5 text-right font-medium">Qty</th>
                  <th className="py-2.5 text-right font-medium">Unit Rate</th>
                  <th className="py-2.5 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                <tr>
                  <td className="py-3 font-medium text-gray-900 dark:text-gray-100">Vegetarian Meals</td>
                  <td className="py-3 text-gray-600 dark:text-gray-400">
                    {summary.standardVegDays} standard {summary.standardVegDays === 1 ? 'day' : 'days'} ({config.defaultVegCount}/day) ·{' '}
                    {summary.adjustedVegDays} adjusted {summary.adjustedVegDays === 1 ? 'day' : 'days'}
                    {summary.mixedDays > 0 ? ` · ${summary.mixedDays} mixed` : ''}
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums text-gray-900 dark:text-gray-100">
                    {summary.totalVegMeals}
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums text-gray-600 dark:text-gray-400">
                    {formatINR(config.vegMealPrice)}
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums font-semibold text-gray-900 dark:text-gray-100">
                    {formatINR(summary.totalVegCost)}
                  </td>
                </tr>

                <tr>
                  <td className="py-3 font-medium text-gray-900 dark:text-gray-100">Non-Vegetarian Meals</td>
                  <td className="py-3 text-gray-600 dark:text-gray-400">
                    {summary.nonVegDays} non-veg {summary.nonVegDays === 1 ? 'day' : 'days'}
                    {summary.mixedDays > 0 ? ` · ${summary.mixedDays} mixed` : ''}
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums text-gray-900 dark:text-gray-100">
                    {summary.totalNonVegMeals}
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums text-gray-600 dark:text-gray-400">
                    {formatINR(config.nonVegMealPrice)}
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums font-semibold text-gray-900 dark:text-gray-100">
                    {formatINR(summary.totalNonVegCost)}
                  </td>
                </tr>

                <tr>
                  <td className="py-3 font-medium text-gray-700 dark:text-gray-300">Skipped & Closed Days</td>
                  <td className="py-3 text-gray-500 dark:text-gray-400">
                    {summary.skippedDays} skipped · {summary.kitchenClosedDays} kitchen closed
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums text-gray-500 dark:text-gray-400">
                    {offDays} {offDays === 1 ? 'day' : 'days'}
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums text-gray-500 dark:text-gray-400">₹0</td>
                  <td className="py-3 text-right font-mono tabular-nums text-gray-500 dark:text-gray-400">₹0</td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-gray-900 dark:border-gray-200">
                  <td colSpan={4} className="py-3.5 font-display font-bold text-base text-gray-900 dark:text-gray-100">
                    Total Payable
                  </td>
                  <td className="py-3.5 text-right font-mono tabular-nums font-bold text-lg text-[#14532D] dark:text-[#4ADE80]">
                    {formatINR(summary.grandTotal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Settlement Action Strip */}
        <div className="no-print px-6 sm:px-8 py-5 bg-gray-50 dark:bg-[#0E1520] border-b border-gray-200 dark:border-gray-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1 max-w-md space-y-1.5">
            <label htmlFor="payment-note" className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
              Payment reference (optional)
            </label>
            <input
              id="payment-note"
              type="text"
              maxLength={200}
              value={paymentNote}
              onChange={(e) => setPaymentNote(e.target.value)}
              disabled={isSettled}
              placeholder="e.g., Paid via UPI / Cash to aunty on 1st"
              className="w-full px-3 py-2 min-h-[40px] text-sm bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 disabled:bg-gray-100 dark:disabled:bg-gray-900 disabled:text-gray-500 dark:disabled:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 dark:focus:ring-[#4ADE80]/25 focus:border-[#14532D] dark:focus:border-[#4ADE80]"
            />
          </div>

          <button
            type="button"
            onClick={handleToggleSettled}
            className={`px-4 py-2.5 min-h-[42px] text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              isSettled
                ? 'bg-white dark:bg-[#111827] border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800'
                : 'bg-[#14532D] dark:bg-[#15803D] text-white hover:bg-[#166534] dark:hover:bg-[#16A34A]'
            }`}
          >
            {isSettled ? 'Reopen Month Bill' : 'Mark Month Settled'}
          </button>
        </div>

        {/* Full Daily Ledger */}
        <div className="p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-gray-900 dark:text-gray-100">
              Daily delivery ledger
            </h3>
            <span className="text-xs text-gray-500 dark:text-gray-400 no-print">
              Click any row to edit that day
            </span>
          </div>

          {summary.days.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 py-4">
              No days elapsed yet in this period. Switch to Full Month to preview projected charges.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                    <th className="py-2 text-left font-medium">Date</th>
                    <th className="py-2 text-left font-medium">Selection</th>
                    <th className="py-2 text-right font-medium">Veg</th>
                    <th className="py-2 text-right font-medium">Non-Veg</th>
                    <th className="py-2 text-left font-medium pl-4 hidden sm:table-cell">Note</th>
                    <th className="py-2 text-right font-medium">Day Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {summary.days.map((day) => (
                    <tr
                      key={day.dateKey}
                      className={`${
                        day.isException ? 'bg-gray-50/70 dark:bg-gray-900/50' : ''
                      } hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors`}
                    >
                      <td className="py-2.5 pr-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onEditDay(day.dateKey)}
                          className="text-left font-medium text-gray-900 dark:text-gray-100 hover:text-[#14532D] dark:hover:text-[#4ADE80] hover:underline"
                        >
                          {formatShortDate(day.dateKey)}
                        </button>
                      </td>
                      <td className="py-2.5 pr-2 whitespace-nowrap text-gray-700 dark:text-gray-300">
                        <span
                          className={
                            day.status === 'non_veg' || day.status === 'mixed'
                              ? 'text-[#B45309] dark:text-amber-400 font-medium'
                              : day.status === 'skipped' || day.status === 'kitchen_closed'
                                ? 'text-gray-500 dark:text-gray-400'
                                : day.isException
                                  ? 'text-[#14532D] dark:text-[#4ADE80] font-medium'
                                  : 'text-gray-700 dark:text-gray-300'
                          }
                        >
                          {getDayCategoryLabel(day, config)}
                        </span>
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-gray-700 dark:text-gray-300">
                        {day.vegCount}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-gray-700 dark:text-gray-300">
                        {day.nonVegCount}
                      </td>
                      <td className="py-2.5 pl-4 text-xs text-gray-500 dark:text-gray-400 max-w-[240px] truncate hidden sm:table-cell">
                        {day.note || '—'}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {formatINR(day.totalCost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
