import { lazy, type ComponentType } from 'react';

const RELOADED_KEY = 'hoje.chunkReloaded';

/**
 * `React.lazy` for a part of the app that is downloaded when first needed. After an upgrade the
 * page still open in a tab asks for files the server no longer has; the first such failure
 * reloads the page once (which fetches the new version), any later one is reported as usual.
 */
export function lazyWithReload<P>(load: () => Promise<ComponentType<P>>) {
  return lazy(async () => {
    try {
      const component = await load();
      try {
        window.sessionStorage.removeItem(RELOADED_KEY);
      } catch {
        // Storage unavailable: nothing to clear.
      }
      return { default: component };
    } catch (error) {
      let reloaded = true;
      try {
        reloaded = window.sessionStorage.getItem(RELOADED_KEY) === '1';
        if (!reloaded) window.sessionStorage.setItem(RELOADED_KEY, '1');
      } catch {
        // Storage unavailable: do not risk a reload loop.
      }
      if (reloaded) throw error;
      window.location.reload();
      // Never settles: the page is about to be replaced.
      return new Promise<never>(() => {});
    }
  });
}
