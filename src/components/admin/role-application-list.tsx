"use client";

import { useCallback, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { matchesWords } from "@/lib/admin/list";
import { count } from "@/lib/count";
import { roleApplications } from "@/lib/roles";
import type { StoredRoleApplication } from "@/lib/roles/types";
import { shortDateTimeLabel } from "@/lib/sacramento-time";
import { useLatest } from "@/lib/use-latest";
import { useOnShow } from "@/lib/use-on-show";
import type { RoleId } from "@/lib/validation/role-application";

const nouns: Record<RoleId, string> = {
  sponsor: "sponsor application",
  mentor: "mentor application",
  judge: "judge application",
};

function Card({ item }: { item: StoredRoleApplication }) {
  return (
    <li className="rounded-2xl border-2 border-night/20 bg-white px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="font-display text-xl font-black wrap-anywhere">{item.name}</h2>
        <p className="text-base">{shortDateTimeLabel(item.sentAt)}</p>
      </div>
      {item.company && <p className="font-semibold wrap-anywhere">{item.company}</p>}
      <a
        href={`mailto:${item.email}`}
        className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-4 wrap-anywhere"
      >
        {item.email}
      </a>
      {item.linkedin && (
        <a
          href={item.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-4 inline-flex min-h-11 items-center underline decoration-2 underline-offset-4"
        >
          LinkedIn<span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
      {item.message ? (
        <p className="mt-1 whitespace-pre-line wrap-anywhere">{item.message}</p>
      ) : (
        <p className="mt-1 italic">No message.</p>
      )}
    </li>
  );
}

/** Every application for one role, newest first, with a search by name, email or company. */
export function RoleApplicationList({ role }: { role: RoleId }) {
  const [items, setItems] = useState<StoredRoleApplication[]>();
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const begin = useLatest();

  const load = useCallback(async () => {
    const isLatest = begin();
    const loaded = await roleApplications.list(role).catch(() => undefined);
    if (!isLatest()) return;
    if (loaded) setItems(loaded);
    setFailed(!loaded);
  }, [begin, role]);

  useOnShow(load);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("search") as HTMLInputElement;
    setSearch(input.value.trim());
  }

  if (failed && !items) {
    return (
      <div role="alert">
        <p className="font-semibold text-ember">
          The applications didn’t load. Check your connection and try again.
        </p>
        <Button className="mt-4" onClick={load}>
          Try again
        </Button>
      </div>
    );
  }
  if (!items) {
    return (
      <p role="status" className="flex items-center gap-3">
        <Spinner /> Loading applications…
      </p>
    );
  }

  const found = items.filter((item) =>
    matchesWords(`${item.name} ${item.email} ${item.company}`, search),
  );

  return (
    <>
      <form role="search" onSubmit={handleSubmit} className="flex max-w-xl flex-wrap items-end gap-2">
        <div className="min-w-24 flex-1">
          <TextInput
            type="search"
            name="search"
            label={role === "sponsor" ? "Name, email or company" : "Name or email"}
            autoComplete="off"
          />
        </div>
        <Button type="submit" variant="secondary" className="mb-1.5">
          Search
        </Button>
      </form>
      <p role="status" className="mt-6 mb-3 font-semibold">
        {search
          ? `${count(found.length, nouns[role])} match, of ${items.length}.`
          : `${count(items.length, nouns[role])}.`}
      </p>
      {found.length > 0 && (
        <ul className="flex flex-col gap-3">
          {found.map((item) => (
            <Card key={item.id} item={item} />
          ))}
        </ul>
      )}
    </>
  );
}
