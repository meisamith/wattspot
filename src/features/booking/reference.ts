export function bookingReference(bookingId: string): string {
  return `WS-${bookingId.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}
