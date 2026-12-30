/**
 * `setTimeout` for pollers that waits while the tab is hidden: a due callback
 * runs as soon as the tab is visible again. Background tabs therefore send no
 * requests, which lets the database go idle. Returns a cancel function.
 */
export function setVisibleTimeout(callback: () => void, ms: number): () => void {
  const onVisible = () => {
    if (document.visibilityState === "visible") {
      document.removeEventListener("visibilitychange", onVisible);
      callback();
    }
  };
  const timer = setTimeout(() => {
    if (document.visibilityState === "visible") {
      callback();
    } else {
      document.addEventListener("visibilitychange", onVisible);
    }
  }, ms);

  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisible);
  };
}
