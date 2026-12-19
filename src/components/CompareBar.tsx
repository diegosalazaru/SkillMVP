"use client";

import Link from "next/link";
import { useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useCompareSelection } from "@/contexts/CompareSelectionContext";
import { courses } from "@/lib/catalog-adapter";

export const getCompareSelectionHref = (ids: readonly string[]) =>
  ids.length === 2 && ids[0] && ids[1] && ids[0] !== ids[1]
    ? `/compare?ids=${ids.map(encodeURIComponent).join(",")}`
    : "/compare";

export const CompareNavigationLink = ({ className }: { className: string }) => {
  const { selectedIds } = useCompareSelection();
  return <Link id="compare-navigation-link" href={getCompareSelectionHref(selectedIds)} className={className}>Compare</Link>;
};

export const CompareBar = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { selectedIds, toggle, clear, notice, isReturningSelection } =
    useCompareSelection();
  const removeButtons = useRef(new Map<string, HTMLButtonElement>());
  const enabled = selectedIds.length === 2;
  const visibleCount = Math.min(selectedIds.length, 2);
  const selectedCourses = selectedIds.map((id) => ({
    id,
    title: courses.find((course) => course.id === id)?.title ?? id
  }));

  const showTray = selectedIds.length > 0 && pathname !== "/compare";
  const countMessage = visibleCount === 0
    ? "No courses selected."
    : `${visibleCount} of 2 courses selected.`;
  const clearAndRestoreFocus = () => {
    document.getElementById("compare-navigation-link")?.focus();
    clear();
  };
  const removeAndRestoreFocus = (id: string) => {
    const otherId = selectedIds.find((selectedId) => selectedId !== id);
    const next = otherId ? removeButtons.current.get(otherId) : null;
    (next ?? document.getElementById("compare-navigation-link"))?.focus();
    toggle(id);
  };

  return (
    <>
      <p role="status" className="sr-only">{countMessage}{notice ? ` ${notice}` : ""}</p>
      {showTray ? (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-700 bg-slate-950/95 shadow-[0_-18px_50px_rgba(15,23,42,0.22)] backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4 lg:px-8">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">
                {isReturningSelection
                  ? "Saved selection from a previous visit"
                  : `${visibleCount} of 2 courses selected`}
              </p>
              <ul className="mt-1 space-y-0.5 text-xs text-slate-300">
                {selectedCourses.map(({ id, title }) => (
                  <li key={id} className="flex min-w-0 items-center gap-2 sm:max-w-xl">
                    <span className="min-w-0 flex-1 truncate">{title}</span>
                    <button type="button" onClick={() => removeAndRestoreFocus(id)}
                      ref={(button) => {
                        if (button) removeButtons.current.set(id, button);
                        else removeButtons.current.delete(id);
                      }}
                      aria-label={`Remove ${title} from comparison`}
                      className="min-h-8 shrink-0 rounded px-2 font-semibold text-slate-200 underline underline-offset-2 hover:text-white">
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
              {visibleCount === 1 ? (
                <p className="mt-1 text-xs text-slate-400">Select 1 more course to compare.</p>
          ) : null}
          {notice ? <p className="mt-2 text-xs font-semibold text-amber-300">{notice}</p> : null}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-3">
          <button
            type="button"
            onClick={clearAndRestoreFocus}
            className="min-h-11 rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-900"
          >
            Clear selection
          </button>
          <button
            type="button"
            disabled={!enabled}
            onClick={() => {
              if (enabled) router.push(getCompareSelectionHref(selectedIds));
            }}
            className={`min-h-11 rounded-xl px-4 py-2 text-sm font-semibold transition sm:px-5 ${
              enabled ? "bg-blue-600 text-white shadow-sm hover:bg-blue-500" : "bg-slate-800 text-slate-500"
            }`}
          >
            Compare courses
          </button>
        </div>
      </div>
    </div>
      ) : null}
    </>
  );
};
