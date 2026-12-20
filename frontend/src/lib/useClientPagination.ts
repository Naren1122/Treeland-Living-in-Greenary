import { useState } from "react";

/** Client-side pagination state and slicing helper. */
export function useClientPagination<T>(items: readonly T[], pageSize: number) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleItems = items.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  return {
    page: safePage,
    setPage,
    totalPages,
    visibleItems,
  };
}
