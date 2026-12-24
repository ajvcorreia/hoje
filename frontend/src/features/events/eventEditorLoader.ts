/** Downloads the event editor (a separate file from the calendar); repeat calls reuse it. */
export const loadEventEditor = () => import('./EventEditor');

/** Fetches the editor ahead of its first use, so opening it never waits for a download. */
export function preloadEventEditor() {
  void loadEventEditor().catch(() => {
    // Offline or mid-upgrade: opening the editor tries again and reports it.
  });
}
