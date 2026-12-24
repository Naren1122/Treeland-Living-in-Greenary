export { cn } from "cn";

/** Format an ISO timestamp (or Date) for a `<input type="datetime-local">` control. */
export function toLocalDateTimeInput(
  value: string | Date | null | undefined
): string {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
