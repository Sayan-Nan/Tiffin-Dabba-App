import { useMemo, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import type { ResolvedDay, TiffinConfig } from '../types';
import {
  formatINR,
  formatShortDate,
  getDayCategoryLabel,
  getDayShortLabel,
} from '../utils/billing';

type LogFilter = 'all' | 'exceptions' | 'non_veg' | 'off';

interface DailyLogViewProps {
  days: ResolvedDay[];
  config: TiffinConfig;
  onEditDay: (dateKey: string) => void;
}

export function DailyLogView({ days, config, onEditDay }: DailyLogViewProps) {
  const [filter, setFilter] = useState<LogFilter>('all');
  const [search, setSearch] = useState('');

  const filteredDays = useMemo(() => {
    const query = search.trim().toLowerCase();
    return days.filter((day) => {
      if (filter === 'exceptions' && !day.isException) return false;
      if (filter === 'non_veg' && day.status !== 'non_veg' && day.status !== 'mixed') return false;
      if (filter === 'off' && day.status !== 'skipped' && day.status !== 'kitchen_closed') {
        return false;
      }

      if (!query) return true;
      const haystack = [
        day.dateKey,
        formatShortDate(day.dateKey),
        getDayShortLabel(day),
        getDayCategoryLabel(day, config),
        day.note,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [days, filter, search, config]);

  const counts = useMemo(() => {
    return {
      all: days.length,
      exceptions: days.filter((d) => d.isException).length,
      non_veg: days.filter((d) => d.status === 'non_veg' || d.status === 'mixed').length,
      off: days.filter((d) => d.status === 'skipped' || d.status === 'kitchen_closed').length,
    };
  }, [days]);

  const filterOptions: { id: LogFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All Days', count: counts.all },
    { id: 'exceptions', label: 'Exceptions', count: counts.exceptions },
    { id: 'non_veg', label: 'Non-Veg', count: counts.non_veg },
    { id: 'off', label: 'Off Days', count: counts.off },
  ];

  return (
    <section
      aria-label="Daily meal log"
      className="bg-white dark:bg-[#111827] border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden"
    >
      {/* Filter & Search Bar */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filter daily entries"
          className="flex items-center gap-1 p-1 bg-gray-100 dark:bg-gray-900 rounded-lg overflow-x-auto"
        >
          {filterOptions.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                aria-pressed={active}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-xs'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                {opt.label} ({opt.count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <label htmlFor="log-search" className="sr-only">
            Search daily meal entries
          </label>
          <Search
            className="w-4 h-4 text-gray-400 dark:text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="log-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search date, dish, or note..."
            className="w-full pl-9 pr-3 py-2 min-h-[40px] text-sm bg-gray-50 dark:bg-[#0E1520] border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:bg-white dark:focus:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-[#14532D]/20 dark:focus:ring-[#4ADE80]/25 focus:border-[#14532D] dark:focus:border-[#4ADE80]"
          />
        </div>
      </div>

      {/* Empty State */}
      {filteredDays.length === 0 ? (
        <div className="p-10 text-center space-y-3">
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
            No meal days match this filter
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Try clearing your search or switching back to All Days.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSearch('');
            }}
            className="px-4 py-2 min-h-[40px] text-xs font-medium text-[#14532D] dark:text-[#4ADE80] border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg transition-colors"
          >
            Show All Days
          </button>
        </div>
      ) : (
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {filteredDays.map((day) => (
            <button
              key={day.dateKey}
              type="button"
              onClick={() => onEditDay(day.dateKey)}
              className="w-full text-left px-4 sm:px-5 py-3.5 min-h-[60px] hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors flex items-center justify-between gap-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {formatShortDate(day.dateKey)}
                  </span>
                  <span className="text-gray-300 dark:text-gray-600" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={`text-sm font-medium ${
                      day.status === 'non_veg' || day.status === 'mixed'
                        ? 'text-[#B45309] dark:text-amber-400'
                        : day.status === 'skipped' || day.status === 'kitchen_closed'
                          ? 'text-gray-500 dark:text-gray-400'
                          : day.isException
                            ? 'text-[#14532D] dark:text-[#4ADE80]'
                            : 'text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {getDayShortLabel(day)}
                  </span>
                  {day.isToday && (
                    <>
                      <span className="text-gray-300 dark:text-gray-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs font-semibold text-[#14532D] dark:text-[#4ADE80]">
                        Today
                      </span>
                    </>
                  )}
                  {day.isFuture && (
                    <>
                      <span className="text-gray-300 dark:text-gray-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-gray-400 dark:text-gray-500">Scheduled</span>
                    </>
                  )}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                  {day.note || getDayCategoryLabel(day, config)}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono tabular-nums text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {formatINR(day.totalCost)}
                </span>
                <ChevronRight className="w-4 h-4 text-gray-400 dark:text-gray-500" aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
