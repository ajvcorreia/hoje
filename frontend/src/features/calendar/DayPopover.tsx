import { useEffect, useRef, useState } from 'react';
import type { Occurrence } from '../../api/types';
import { Popover } from '../../components/ui/Popover';
import { formatDayHeading } from '../../lib/dates';
import { useReorderEvents } from '../events/api';
import { DayEventList } from '../events/DayEventList';
import { QuickAdd } from '../events/QuickAdd';
import type { HolidayDay } from '../holidays/api';
import { HolidayList } from '../holidays/HolidayList';
import { TodoSection } from '../todos/TodoSection';

const stepButton =
  'inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center rounded-md text-text-muted hover:bg-surface-muted hover:text-text';

interface DayPopoverProps {
  date: string;
  anchor: HTMLElement;
  /** That day's visible occurrences. */
  occurrences: Occurrence[];
  /** That day's holidays, listed before the events. */
  holidays?: HolidayDay[];
  onClose(): void;
  /** Open the editor for an existing event. */
  onSelectEvent(eventId: string): void;
  /** Open the full editor for a new event on this date, with the title typed so far. */
  onAddWithDetails(date: string, title: string): void;
  /** Move to the day before (-1) or after (1): the two buttons, and Alt+Left / Alt+Right. */
  onStep?(step: -1 | 1): void;
}

/**
 * Popover opened by clicking a day: the date, that day's holidays and events and the
 * type-to-add field (focused immediately; Enter creates an all-day event and closes the popover).
 * With `onStep` it also walks to the neighbouring days without closing: plain arrow keys belong to
 * the text fields, so the shortcut is Alt+Left / Alt+Right.
 */
export function DayPopover({
  date,
  anchor,
  occurrences,
  holidays,
  onClose,
  onSelectEvent,
  onAddWithDetails,
  onStep,
}: DayPopoverProps) {
  const heading = formatDayHeading(date);
  const reorder = useReorderEvents();
  const [draft, setDraft] = useState('');
  const stepRef = useRef(onStep);
  useEffect(() => {
    stepRef.current = onStep;
  });
  const canStep = onStep !== undefined;
  useEffect(() => {
    if (!canStep) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      // Alt+Left is also the browser's Back: keep it for the days while the popover is open.
      event.preventDefault();
      stepRef.current?.(event.key === 'ArrowLeft' ? -1 : 1);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [canStep]);
  return (
    <Popover anchor={anchor} label={`Events on ${heading}`} onClose={onClose}>
      <div className="flex items-center gap-1">
        <h2 className="min-w-0 flex-1 text-sm font-semibold">{heading}</h2>
        {onStep ? (
          <>
            <button
              type="button"
              aria-label="Previous day"
              title="Previous day (Alt+Left)"
              onClick={() => onStep(-1)}
              className={stepButton}
            >
              <span aria-hidden="true">{'‹'}</span>
            </button>
            <button
              type="button"
              aria-label="Next day"
              title="Next day (Alt+Right)"
              onClick={() => onStep(1)}
              className={stepButton}
            >
              <span aria-hidden="true">{'›'}</span>
            </button>
          </>
        ) : null}
      </div>
      <div className="my-2 max-h-64 overflow-y-auto">
        <HolidayList holidays={holidays} />
        <DayEventList
          date={date}
          occurrences={occurrences}
          onSelect={onSelectEvent}
          onReorder={(ids) => reorder.mutate(ids)}
        />
      </div>
      <QuickAdd date={date} onCreated={onClose} onDraftChange={setDraft} />
      <button
        type="button"
        onClick={() => onAddWithDetails(date, draft)}
        className="mt-2 min-h-8 text-xs text-accent hover:underline"
      >
        Add with details
      </button>
      <div className="mt-2 border-t border-border pt-2">
        <TodoSection date={date} />
      </div>
    </Popover>
  );
}
