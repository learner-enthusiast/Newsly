/** One-off check for event handlers and effects. Components that render differently use `usePrefersReducedMotion`. */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
