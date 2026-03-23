/**
 * Transform query param for NATS transport.
 *
 * - Valid UUID string → string (filter by value)
 * - "null" string    → "null" (service layer converts to IS NULL)
 * - null value       → "null" (same — chain-level)
 * - "" or absent     → undefined (skip filter)
 */
export function parseOptionalId(value: string | undefined | null): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (value === null || value === 'null') return 'null';
  return value;
}
