import { schoolOptions } from "@/lib/validation/application-questions";
import { adminStatuses, sortOptions, type ListQuery } from "./types";

/** Reads the search, filters, sorting and page from the address, skipping anything unknown. */
export function readQuery(params: URLSearchParams): ListQuery {
  const page = Number(params.get("page"));
  return {
    search: params.get("search")?.trim() ?? "",
    status: adminStatuses.find((status) => status === params.get("status")),
    school: schoolOptions.find((school) => school.value === params.get("school"))?.value,
    sort: sortOptions.find((sort) => sort.value === params.get("sort"))?.value ?? "newest",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

/**
 * The first setting with a value that `readQuery` would skip, or null. The API refuses those: a
 * mistyped filter must not quietly list everyone.
 */
export function findQueryProblem(params: URLSearchParams) {
  const query = readQuery(params);
  return (
    (["status", "school", "sort", "page"] as const).find((name) => {
      const value = params.get(name);
      return value && value !== String(query[name]);
    }) ?? null
  );
}

/** The address for a query, leaving out whatever is at its usual value. */
export function writeQuery({ search, status, school, sort, page }: ListQuery) {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (status) params.set("status", status);
  if (school) params.set("school", school);
  if (sort !== "newest") params.set("sort", sort);
  if (page > 1) params.set("page", String(page));
  return `?${params}`;
}

/** A link to another admin page that keeps the list's query. */
export function withQuery(path: string, query: ListQuery) {
  const search = writeQuery(query);
  return search === "?" ? path : path + search;
}
