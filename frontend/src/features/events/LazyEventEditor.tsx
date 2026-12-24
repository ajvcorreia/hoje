import { Suspense } from 'react';
import { lazyWithReload } from '../../lib/lazyWithReload';
import type { EventEditorProps } from './EventEditor';
import { loadEventEditor } from './eventEditorLoader';

const Editor = lazyWithReload<EventEditorProps>(async () => (await loadEventEditor()).EventEditor);

/** The event editor, downloaded separately from the calendar (see `preloadEventEditor`). */
export function EventEditor(props: EventEditorProps) {
  return (
    <Suspense fallback={null}>
      <Editor {...props} />
    </Suspense>
  );
}
