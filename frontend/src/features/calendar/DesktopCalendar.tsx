import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Event as HojeEvent } from '../../api/types';
import { useAuthState } from '../../app/useAuthState';
import { btnSecondary } from '../../components/ui/classes';
import { addDaysIso } from '../../lib/dates';
import { describeError } from '../../lib/errors';
import { usePillsPosition } from '../../lib/pillsPosition';
import { usePillsWidth } from '../../lib/pillsWidth';
import { useTodoColumn } from '../../lib/todoColumn';
import { useToday } from '../../lib/useToday';
import { useCalendarCategories } from '../categories/api';
import { CategoryChips } from '../categories/CategoryChips';
import { occurrencesQuery, useOccurrences } from '../events/api';
import { preloadEventEditor } from '../events/eventEditorLoader';
import { EventEditor } from '../events/LazyEventEditor';
import { filterVisible, groupByDay } from '../events/occurrences';
import { useHolidayOverlay } from '../holidays/api';
import { useTodoDays } from '../todos/api';
import { ImportIcsButton } from '../settings/IcsImportDialog';
import { TodoColumn } from '../todos/TodoColumn';
import { AgendaView } from './AgendaView';
import { DayPopover } from './DayPopover';
import { MAX_YEAR, MIN_YEAR } from './layout';
import { MonthGrid, type ScrollRequest } from './MonthGrid';
import { SearchBox } from './SearchBox';
import { YearView } from './YearView';

type View = 'months' | 'year' | 'agenda';

const VIEWS: { id: View; label: string }[] = [
  { id: 'months', label: 'Months' },
  { id: 'year', label: 'Year' },
  { id: 'agenda', label: 'Agenda' },
];

const DEFAULT_WEEKEND = [6, 7];

type EditorState =
  { mode: 'create'; date: string; title: string } | { mode: 'edit'; eventId: string };

/** The calendar for screens >= 768 px: toolbar, the three views, day popover and editor. */
export function DesktopCalendar() {
  const today = useToday();
  const [pillsPosition] = usePillsPosition();
  const [pillsWidth] = usePillsWidth();
  const [todoColumn] = useTodoColumn();
  const [view, setView] = useState<View>('months');
  const [year, setYear] = useState(() => Number(today.slice(0, 4)));
  const [popover, setPopover] = useState<{ date: string; anchor: HTMLElement } | null>(null);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [scrollRequest, setScrollRequest] = useState<ScrollRequest | null>(() => ({
    month: Number(today.slice(5, 7)) - 1,
    nonce: 0,
  }));

  const { data: auth } = useAuthState();
  const weekendDays = auth?.user?.weekend_days ?? DEFAULT_WEEKEND;
  const { data: categories } = useCalendarCategories();
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const occurrences = useOccurrences(from, to);

  const visible = useMemo(
    () => filterVisible(occurrences.data, categories),
    [occurrences.data, categories],
  );
  const byDay = useMemo(() => groupByDay(visible, from, to), [visible, from, to]);
  const categoryList = categories ?? [];
  const holidays = useHolidayOverlay(year);
  const todos = useTodoDays();

  const openDay = useCallback((date: string, anchor: HTMLElement) => {
    setPopover({ date, anchor });
  }, []);
  const closePopover = useCallback(() => setPopover(null), []);

  // The years either side are fetched ahead, so stepping to one shows its events at once.
  const queryClient = useQueryClient();
  useEffect(() => {
    for (const y of [year - 1, year + 1]) {
      if (y < MIN_YEAR || y > MAX_YEAR) continue;
      void queryClient.prefetchQuery(occurrencesQuery(`${y}-01-01`, `${y}-12-31`));
    }
  }, [queryClient, year]);
  useEffect(() => preloadEventEditor(), []);

  // The arrow keys walked past January or December: show that year, on the month they landed in.
  const leaveYear = useCallback((date: string) => {
    setYear(Number(date.slice(0, 4)));
    setScrollRequest((r) => ({
      month: Number(date.slice(5, 7)) - 1,
      nonce: (r?.nonce ?? 0) + 1,
      instant: true,
    }));
  }, []);

  // The day popover moving to the day before or after (Alt+Left / Alt+Right).
  const sectionRef = useRef<HTMLElement>(null);
  const pendingPopover = useRef<string | null>(null);
  const showDay = useCallback((date: string) => {
    const cell = sectionRef.current?.querySelector<HTMLElement>(`[data-date="${date}"]`);
    if (!cell) return;
    if (typeof cell.scrollIntoView === 'function') {
      cell.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    setPopover({ date, anchor: cell });
  }, []);
  const stepPopover = (step: -1 | 1) => {
    if (!popover) return;
    const date = addDaysIso(popover.date, step);
    const targetYear = Number(date.slice(0, 4));
    if (targetYear < MIN_YEAR || targetYear > MAX_YEAR) return;
    if (targetYear === year) {
      showDay(date);
      return;
    }
    // Another year: its grid is drawn first, then the popover opens on the day (effect below).
    pendingPopover.current = date;
    setPopover(null);
    leaveYear(date);
  };
  useEffect(() => {
    const date = pendingPopover.current;
    if (!date || !date.startsWith(`${String(year).padStart(4, '0')}-`)) return;
    pendingPopover.current = null;
    showDay(date);
  }, [year, showDay]);

  const goToday = () => {
    setYear(Number(today.slice(0, 4)));
    setScrollRequest((r) => ({ month: Number(today.slice(5, 7)) - 1, nonce: (r?.nonce ?? 0) + 1 }));
    if (view !== 'months') setView('months');
  };

  // Moving back lands on December and moving forward on January, so the months run on from the
  // ones just left.
  const stepYear = (step: -1 | 1) => {
    setYear((y) => y + step);
    setScrollRequest((r) => ({
      month: step < 0 ? 11 : 0,
      nonce: (r?.nonce ?? 0) + 1,
      instant: true,
    }));
  };

  const pickSearchResult = (event: HojeEvent) => {
    setYear(Number(event.start_date.slice(0, 4)));
    setView('months');
    setScrollRequest((r) => ({
      month: Number(event.start_date.slice(5, 7)) - 1,
      nonce: (r?.nonce ?? 0) + 1,
    }));
    setEditor({ mode: 'edit', eventId: event.id });
  };

  const sidePills = (
    <CategoryChips
      column
      className="max-h-full shrink-0 self-start"
      style={{ width: `${pillsWidth}rem` }}
      occurrences={occurrences.data}
    />
  );

  return (
    <section
      ref={sectionRef}
      aria-labelledby="calendar-heading"
      className="flex min-h-0 flex-1 flex-col gap-2"
    >
      <h1 id="calendar-heading" className="sr-only">
        Calendar
      </h1>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div role="group" aria-label="View" className="flex rounded-md border border-border">
          {VIEWS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => setView(id)}
              className={`min-h-9 px-3 text-sm first:rounded-l-md last:rounded-r-md ${
                view === id ? 'bg-surface-muted font-medium' : 'text-text-muted hover:text-text'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            className={`${btnSecondary} px-2`}
            aria-label="Previous year"
            onClick={() => stepYear(-1)}
          >
            {'‹'}
          </button>
          <span className="min-w-12 text-center text-sm font-semibold tabular-nums">{year}</span>
          <button
            type="button"
            className={`${btnSecondary} px-2`}
            aria-label="Next year"
            onClick={() => stepYear(1)}
          >
            {'›'}
          </button>
          <button type="button" className={btnSecondary} onClick={goToday}>
            Today
          </button>
          <ImportIcsButton />
        </div>

        {pillsPosition === 'top' ? (
          <CategoryChips className="min-w-0 flex-1" occurrences={occurrences.data} />
        ) : null}
        <div className={pillsPosition === 'top' ? '' : 'ml-auto'}>
          <SearchBox onPick={pickSearchResult} />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 gap-2">
        {todoColumn === 'left' ? <TodoColumn today={today} /> : null}
        <div
          className={`flex min-h-0 min-w-0 flex-1 gap-2 ${
            pillsPosition === 'left' || pillsPosition === 'right' ? '' : 'flex-col'
          }`}
        >
          {pillsPosition === 'left' ? sidePills : null}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
            {occurrences.isError ? (
              <p role="alert" className="text-sm text-danger">
                {describeError(occurrences.error)}
              </p>
            ) : null}

            {view === 'months' ? (
              <MonthGrid
                year={year}
                occurrences={visible}
                categories={categoryList}
                weekendDays={weekendDays}
                today={today}
                onOpenDay={openDay}
                scrollRequest={scrollRequest}
                holidays={holidays}
                todos={todos}
                onLeaveYear={leaveYear}
              />
            ) : view === 'year' ? (
              <YearView
                year={year}
                occurrences={visible}
                categories={categoryList}
                today={today}
                onOpenDay={openDay}
                holidays={holidays}
                todos={todos}
              />
            ) : (
              <AgendaView
                today={today}
                onSelectEvent={(eventId) => setEditor({ mode: 'edit', eventId })}
              />
            )}
          </div>
          {pillsPosition === 'right' ? sidePills : null}
          {pillsPosition === 'bottom' ? (
            <CategoryChips className="shrink-0" occurrences={occurrences.data} />
          ) : null}
        </div>
        {todoColumn === 'right' ? <TodoColumn today={today} /> : null}
      </div>

      {popover ? (
        <DayPopover
          key={popover.date}
          date={popover.date}
          anchor={popover.anchor}
          occurrences={byDay.get(popover.date) ?? []}
          holidays={holidays.get(popover.date)}
          onClose={closePopover}
          onStep={stepPopover}
          onSelectEvent={(eventId) => {
            setPopover(null);
            setEditor({ mode: 'edit', eventId });
          }}
          onAddWithDetails={(date, title) => {
            setPopover(null);
            setEditor({ mode: 'create', date, title });
          }}
        />
      ) : null}

      {editor ? (
        <EventEditor
          mode={editor.mode}
          eventId={editor.mode === 'edit' ? editor.eventId : undefined}
          initialDate={editor.mode === 'create' ? editor.date : undefined}
          initialTitle={editor.mode === 'create' ? editor.title : undefined}
          onClose={() => setEditor(null)}
        />
      ) : null}
    </section>
  );
}
