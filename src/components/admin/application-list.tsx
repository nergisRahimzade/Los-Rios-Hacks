"use client";

import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { count } from "@/lib/count";
import { cx } from "@/lib/cx";
import type { ApplicationList as List, ListQuery } from "@/lib/admin/types";
import { DecisionTable } from "./decision-table";
import { ExportLinks } from "./export-links";
import { ListControls } from "./list-controls";
import { readQuery, writeQuery } from "@/lib/admin/list-query";
import { ReleasePanel } from "./release-panel";
import { useApplicationList } from "./use-application-list";

function describe({ rows, total, page, pageSize }: List) {
  if (total === 0) return "No applications match.";
  const first = (page - 1) * pageSize + 1;
  return `Showing ${first} to ${first + rows.length - 1} of ${total}`;
}

/** Every submitted application, with search, filters, sorting and pages kept in the address. */
export function ApplicationList() {
  const query = readQuery(new URLSearchParams(useSearchParams()));
  const { list, loading, outdated, failed, reload } = useApplicationList(query);
  const results = useRef<HTMLParagraphElement>(null);

  const isFiltered = Boolean(query.search || query.status || query.school);
  const pages = list ? Math.max(1, Math.ceil(list.total / list.pageSize)) : 1;

  function show(next: ListQuery) {
    if (writeQuery(next) !== writeQuery(query)) {
      window.history.pushState(null, "", writeQuery(next));
    }
  }

  function openPage(page: number) {
    show({ ...query, page });
    results.current?.focus();
  }

  return (
    <>
      {list && (
        <>
          <p>
            {count(list.submitted, "application")} submitted. {count(list.drafts, "draft")} not
            submitted yet.
          </p>
          <ReleasePanel list={list} loading={loading} onReload={reload} />
        </>
      )}
      <ListControls query={query} onChange={show} />
      <ExportLinks query={query} />

      <div className="mt-6 flex min-h-12 flex-wrap items-center gap-x-4">
        <p ref={results} tabIndex={-1} role="status" className="scroll-mt-32 font-semibold outline-none">
          {loading ? "Loading applications…" : list && !(failed && outdated) ? describe(list) : ""}
        </p>
        {loading && <Spinner />}
        {isFiltered && (
          <Button
            variant="quiet"
            onClick={() => show({ search: "", sort: query.sort, page: 1 })}
          >
            Clear search and filters
          </Button>
        )}
      </div>

      {failed && (
        <div role="alert" className="mt-2">
          <p className="font-semibold text-ember">
            The latest applications didn’t load. Check your connection and try again.
          </p>
          <Button className="mt-4" onClick={reload}>
            Try again
          </Button>
        </div>
      )}
      {list && !(failed && outdated) && (
        <div aria-busy={loading} className={cx("transition-opacity", loading && "opacity-50")}>
          {/* A new key drops the ticks, so no one is decided on after leaving the screen. */}
          <DecisionTable
            key={writeQuery(query)}
            rows={list.rows}
            query={query}
            onDecided={reload}
          />
          {pages > 1 && (
            <nav aria-label="Pages" className="mt-6 flex flex-wrap items-center gap-4">
              <Button
                variant="secondary"
                disabled={list.page === 1}
                onClick={() => openPage(list.page - 1)}
              >
                Previous
              </Button>
              <p>
                Page {list.page} of {pages}
              </p>
              <Button
                variant="secondary"
                disabled={list.page === pages}
                onClick={() => openPage(list.page + 1)}
              >
                Next
              </Button>
            </nav>
          )}
        </div>
      )}
    </>
  );
}
