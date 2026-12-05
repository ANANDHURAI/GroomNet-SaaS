import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MoreHorizontal,
} from 'lucide-react';

const Pagination = ({
  currentPage,
  totalPages,
  totalCount,
  pageSize,
  onPageChange,
  onPageSizeChange,
  loading = false,
  itemLabel = 'items',
  pageSizeOptions = [5, 10, 20, 50],
}) => {
  const getPageNumbers = () => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pages = [1];

    if (currentPage > 3) {
      pages.push('...');
    }

    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (currentPage < totalPages - 2) {
      pages.push('...');
    }

    pages.push(totalPages);
    return pages;
  };

  if (totalCount === 0) return null;

  const startRecord = (currentPage - 1) * pageSize + 1;
  const endRecord = Math.min(currentPage * pageSize, totalCount);
  const isFirstPage = currentPage <= 1;
  const isLastPage = currentPage >= totalPages;

  return (
    <nav
      aria-label="Pagination"
      className="mx-auto mt-8 mb-6 w-full max-w-6xl rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-[0_8px_30px_rgb(15,23,42,0.04)] sm:px-6 sm:py-4"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        {/* Summary */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-slate-600 sm:text-sm md:justify-start">
          <span>Showing</span>
          <span className="rounded-lg bg-purple-50 px-2.5 py-1 font-semibold tabular-nums text-purple-700 ring-1 ring-purple-200/70">
            {startRecord}–{endRecord}
          </span>
          <span>of</span>
          <span className="font-semibold tabular-nums text-slate-900">
            {totalCount}
          </span>
          <span>{itemLabel}</span>
        </div>

        {/* Navigation Controls */}
        <div className="flex items-center justify-center gap-1 sm:gap-1.5">
          {/* First Page (md+) */}
          <button
            type="button"
            onClick={() => onPageChange(1)}
            disabled={isFirstPage || loading}
            aria-label="First page"
            className="hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 text-slate-600 transition-all hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700 active:scale-95 disabled:cursor-not-allowed disabled:border-slate-100 disabled:bg-slate-50 disabled:text-slate-300 md:flex"
          >
            <ChevronsLeft size={16} />
          </button>

          {/* Previous */}
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={isFirstPage || loading}
            aria-label="Previous page"
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-2xs transition-all hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700 active:scale-95 disabled:cursor-not-allowed disabled:border-slate-100 disabled:bg-slate-50 disabled:text-slate-300 sm:px-3.5 sm:text-sm"
          >
            <ChevronLeft size={16} />
            <span>Prev</span>
          </button>

          {/* Page Numbers */}
          <div className="flex items-center gap-1">
            {getPageNumbers().map((page, idx) =>
              page === '...' ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="flex h-9 w-7 items-center justify-center text-slate-400 sm:w-8"
                >
                  <MoreHorizontal size={16} />
                </span>
              ) : (
                <button
                  key={page}
                  type="button"
                  onClick={() => onPageChange(page)}
                  disabled={loading}
                  aria-label={`Go to page ${page}`}
                  aria-current={currentPage === page ? 'page' : undefined}
                  className={`h-9 min-w-[2.25rem] rounded-xl px-2.5 text-xs font-semibold tabular-nums transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm ${
                    currentPage === page
                      ? 'bg-gradient-to-r from-purple-600 via-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/30 ring-1 ring-purple-500/40'
                      : 'border border-transparent bg-slate-50/80 text-slate-700 hover:border-purple-200 hover:bg-purple-50 hover:text-purple-700'
                  }`}
                >
                  {page}
                </button>
              )
            )}
          </div>

          {/* Next */}
          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={isLastPage || loading}
            aria-label="Next page"
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-2xs transition-all hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700 active:scale-95 disabled:cursor-not-allowed disabled:border-slate-100 disabled:bg-slate-50 disabled:text-slate-300 sm:px-3.5 sm:text-sm"
          >
            <span>Next</span>
            <ChevronRight size={16} />
          </button>

          {/* Last Page (md+) */}
          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            disabled={isLastPage || loading}
            aria-label="Last page"
            className="hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 text-slate-600 transition-all hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700 active:scale-95 disabled:cursor-not-allowed disabled:border-slate-100 disabled:bg-slate-50 disabled:text-slate-300 md:flex"
          >
            <ChevronsRight size={16} />
          </button>
        </div>

        {/* Page Size & Mobile Page Indicator */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600 sm:text-sm md:justify-end md:gap-2.5 md:border-t-0 md:pt-0">
          <span className="font-medium text-slate-500 md:hidden">
            Page {currentPage} of {totalPages}
          </span>

          <div className="flex items-center gap-2">
            <label
              htmlFor="pagination-page-size"
              className="whitespace-nowrap text-slate-600"
            >
              Per page
            </label>
            <select
              id="pagination-page-size"
              value={pageSize}
              disabled={loading}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold tabular-nums text-slate-800 shadow-2xs outline-none transition-all hover:border-purple-300 hover:bg-white focus:border-purple-500 focus:bg-white focus:ring-3 focus:ring-purple-500/15 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Pagination;