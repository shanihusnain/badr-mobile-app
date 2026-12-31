/**
 * One-shot request for Home to open scrolled to the top. Set it just before
 * navigating to the Home tab; Home consumes it when it gains focus.
 * Same pattern as `dailyProgressSheetReturn`.
 */
let pending = false;

export function requestHomeScrollToTop(): void {
  pending = true;
}

export function consumeHomeScrollToTop(): boolean {
  const next = pending;
  pending = false;
  return next;
}
