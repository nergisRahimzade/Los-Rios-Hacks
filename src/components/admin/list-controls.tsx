import { useEffect, useRef, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Select, TextInput } from "@/components/ui/field";
import { statusLabel } from "@/components/ui/status-badge";
import { adminStatuses, sortOptions, type ListQuery } from "@/lib/admin/types";
import { schoolOptions } from "@/lib/validation/application-questions";
import { readQuery } from "@/lib/admin/list-query";

type ListControlsProps = {
  query: ListQuery;
  onChange: (query: ListQuery) => void;
};

/** Search, filters and sorting. Each change starts again from the first page. */
export function ListControls({ query, onChange }: ListControlsProps) {
  const form = useRef<HTMLFormElement>(null);

  // The browser's Back button and "Clear" change the search from outside this box.
  useEffect(() => {
    const input = form.current?.elements.namedItem("search");
    if (input instanceof HTMLInputElement) input.value = query.search;
  }, [query.search]);

  /** Reads every control, so text typed but not searched yet isn't lost when a filter changes. */
  function apply(changes?: Record<string, string>) {
    if (!form.current) return;
    const params = new URLSearchParams();
    new FormData(form.current).forEach((value, name) => params.set(name, String(value)));
    for (const [name, value] of Object.entries(changes ?? {})) params.set(name, value);
    onChange(readQuery(params));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    apply();
  }

  return (
    <form
      ref={form}
      role="search"
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-3"
    >
      <div className="flex max-w-xl flex-wrap items-end gap-2 sm:col-span-full">
        <div className="min-w-24 flex-1">
          <TextInput
            type="search"
            name="search"
            label="Name or email"
            autoComplete="off"
            defaultValue={query.search}
          />
        </div>
        <Button type="submit" variant="secondary" className="mb-1.5">
          Search
        </Button>
      </div>
      <Select
        name="status"
        label="Status"
        placeholder="All statuses"
        options={adminStatuses.map((value) => ({ value, label: statusLabel(value) }))}
        value={query.status ?? ""}
        onChange={(event) => apply({ status: event.target.value })}
      />
      <Select
        name="school"
        label="School"
        placeholder="All schools"
        options={schoolOptions}
        value={query.school ?? ""}
        onChange={(event) => apply({ school: event.target.value })}
      />
      <Select
        name="sort"
        label="Sort by"
        options={[...sortOptions]}
        placeholder={null}
        value={query.sort}
        onChange={(event) => apply({ sort: event.target.value })}
      />
    </form>
  );
}
