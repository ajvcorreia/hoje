import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearMeasureCache } from './fitWidth';
import { storePillsPosition } from '../../lib/pillsPosition';
import { storePillsWidth } from '../../lib/pillsWidth';
import { storeStrikePast } from '../../lib/strikePast';
import { storeWeekNumbers } from '../../lib/weekNumbers';
import { ME, authState, mockApi, renderApp } from '../../test/utils';

const WORK = 'aaaaaaaa-0000-0000-0000-000000000001';
const HOME = 'aaaaaaaa-0000-0000-0000-000000000002';

const CATEGORIES = [
  {
    id: WORK,
    name: 'Work',
    colour: 'teal',
    icon: null,
    sort_order: 0,
    is_leave: false,
    hidden: false,
    version: 1,
  },
  {
    id: HOME,
    name: 'Home',
    colour: 'pink',
    icon: null,
    sort_order: 1,
    is_leave: false,
    hidden: false,
    version: 3,
  },
];

function makeEvent(id: string, title: string, start: string, end = start, extra = {}) {
  return {
    id,
    category_id: WORK,
    title,
    notes: null,
    start_date: start,
    end_date: end,
    all_day: true,
    start_time: null,
    end_time: null,
    timezone: 'Europe/Lisbon',
    repeat: 'none',
    repeat_until: null,
    counts_as_leave: false,
    label_vertical: false,
    label_every_day: false,
    day_order: 0,
    reminders: [],
    version: 1,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...extra,
  };
}

const occurrence = (event: ReturnType<typeof makeEvent>) => ({
  event_id: event.id,
  occurrence_start: event.start_date,
  occurrence_end: event.end_date,
  event,
});

function baseRoutes(events: ReturnType<typeof makeEvent>[] = []) {
  return {
    'GET /api/v1/auth/state': authState({ user: { ...ME, last_category_id: WORK } }),
    'GET /api/v1/categories': CATEGORIES,
    'GET /api/v1/events': { occurrences: events.map(occurrence) },
  };
}

async function gridReady() {
  await waitFor(() => expect(document.querySelector('[data-month="11"]')).not.toBeNull());
}

function cell(date: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(`[data-date="${date}"]`);
  if (!el) throw new Error(`no cell for ${date}`);
  return el;
}

beforeEach(() => {
  // Only Date is faked so timers, promises and Testing Library polling keep working.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 5, 15, 12) });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('month grid', () => {
  it('renders 12 months with day 1 on its weekday row', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    for (let m = 0; m < 12; m += 1) {
      const name = new Date(2026, m, 1).toLocaleString('en-US', { month: 'long' });
      expect(document.querySelector(`[aria-label="${name} 2026"]`)).not.toBeNull();
    }
    // Monday-first rows: Thu 1 Jan 2026 -> row 3, Sun 1 Feb -> row 6, Mon 1 Jun -> row 0.
    expect(cell('2026-01-01')).toHaveAttribute('data-row', '3');
    expect(cell('2026-02-01')).toHaveAttribute('data-row', '6');
    expect(cell('2026-06-01')).toHaveAttribute('data-row', '0');
    expect(cell('2026-01-31')).toHaveAttribute('data-row', '33');
    expect(document.querySelectorAll('[data-month="1"] [data-date]')).toHaveLength(28);
    expect(document.querySelectorAll('[data-month="0"] .cal-empty')).toHaveLength(37 - 31);
  });

  it('marks the first and last day of each month, for its rounded corners', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    expect(cell('2026-02-01')).toHaveAttribute('data-first');
    expect(cell('2026-02-28')).toHaveAttribute('data-last');
    expect(cell('2026-02-14')).not.toHaveAttribute('data-first');
    expect(cell('2026-02-14')).not.toHaveAttribute('data-last');
  });

  it('keeps vertical events in per-day pieces by default', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    expect(document.querySelector('.cal-grid')).not.toHaveAttribute('data-join-vertical');
  });

  it('joins vertical events into one box when the account says so', async () => {
    mockApi({
      ...baseRoutes(),
      'GET /api/v1/auth/state': authState({
        user: { ...ME, last_category_id: WORK, join_vertical_events: true },
      }),
    });
    renderApp();
    await gridReady();
    await waitFor(() =>
      expect(document.querySelector('.cal-grid')).toHaveAttribute('data-join-vertical'),
    );
  });

  it('highlights the weekday of the hovered row and clears it on leave', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    const grid = document.querySelector('.cal-grid') as HTMLElement;
    expect(grid).not.toHaveAttribute('data-hover-row');
    fireEvent.pointerOver(cell('2026-01-01'));
    expect(grid).toHaveAttribute('data-hover-row', '3');
    // The gutter label of that row carries the same row index the CSS keys on.
    expect(document.querySelector('.cal-wd[data-row="3"]')).not.toBeNull();
    fireEvent.pointerOver(cell('2026-02-01'));
    expect(grid).toHaveAttribute('data-hover-row', '6');
    fireEvent.pointerLeave(document.querySelector('.cal-scroll') as HTMLElement);
    expect(grid).not.toHaveAttribute('data-hover-row');
  });

  it('highlights the row of the focused day', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    const grid = document.querySelector('.cal-grid') as HTMLElement;
    fireEvent.focus(cell('2026-06-01'));
    expect(grid).toHaveAttribute('data-hover-row', '0');
    fireEvent.blur(cell('2026-06-01'));
    expect(grid).not.toHaveAttribute('data-hover-row');
  });

  it('shades weekend rows from the user settings', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    expect(cell('2026-01-03')).toHaveAttribute('data-weekend', 'true'); // Saturday
    expect(cell('2026-01-04')).toHaveAttribute('data-weekend', 'true'); // Sunday
    expect(cell('2026-01-05')).not.toHaveAttribute('data-weekend'); // Monday
    // The whole row, including empty cells of other months, is shaded.
    const emptyOnSundayRow = document.querySelector('[data-month="0"] .cal-empty[data-row="34"]');
    expect(emptyOnSundayRow).toHaveAttribute('data-weekend', 'true');
    expect(cell('2026-06-15')).toHaveAttribute('data-today', 'true');
  });

  it('opens a popover with focus in the type-to-add field and creates an all-day event', async () => {
    const api = mockApi({
      ...baseRoutes(),
      'POST /api/v1/events': (call) => ({
        event: makeEvent('new-1', (call.body as { title: string }).title, '2026-01-01'),
        leave_impact: [],
      }),
    });
    renderApp();
    await gridReady();
    await userEvent.click(cell('2026-01-01'));

    const popover = await screen.findByRole('dialog', {
      hidden: true,
      name: /Events on Thursday 1 January/,
    });
    const input = within(popover).getByLabelText('Add an event');
    expect(input).toHaveFocus();
    expect(within(popover).getByText('No events')).toBeInTheDocument();

    await userEvent.type(input, 'Dentist{Enter}');
    await waitFor(() => expect(api.callsTo('POST', '/api/v1/events')).toHaveLength(1));
    expect(api.callsTo('POST', '/api/v1/events')[0]?.body).toEqual({
      title: 'Dentist',
      start_date: '2026-01-01',
      end_date: '2026-01-01',
      all_day: true,
    });
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { hidden: true })).not.toBeInTheDocument(),
    );
  });

  it('closes the popover with Escape', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    await userEvent.click(cell('2026-01-01'));
    await screen.findByRole('dialog', { hidden: true });
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { hidden: true })).not.toBeInTheDocument();
    expect(cell('2026-01-01')).toHaveFocus();
  });

  it('moves focus between day cells with the arrow keys', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    cell('2026-01-05').focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(cell('2026-01-06')).toHaveFocus();
    expect(cell('2026-01-06')).toHaveAttribute('tabindex', '0');
    expect(cell('2026-01-05')).toHaveAttribute('tabindex', '-1');
    await userEvent.keyboard('{ArrowRight}');
    expect(cell('2026-02-03')).toHaveFocus();
  });

  it('carries on into the next month and the next year with the arrow keys', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    cell('2026-01-31').focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(cell('2026-02-01')).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(cell('2026-01-31')).toHaveFocus();

    cell('2026-12-31').focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(cell('2027-01-01')).toHaveFocus());
    expect(screen.getByRole('group', { name: 'Calendar 2027' })).toBeInTheDocument();
    await userEvent.keyboard('{ArrowUp}');
    await waitFor(() => expect(cell('2026-12-31')).toHaveFocus());
  });

  it('lands on the highlighted day when an arrow key is pressed elsewhere on the page', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    screen.getByRole('button', { name: 'Today' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    const landed = document.activeElement as HTMLElement;
    expect(landed).toHaveAttribute('data-date');
    expect(landed).toHaveAttribute('tabindex', '0');
    // Typing in a field keeps the arrow keys.
    const search = screen.getByLabelText('Search events');
    search.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(search).toHaveFocus();
  });

  it('walks to the neighbouring days from the day popover', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    await userEvent.click(cell('2026-01-05'));
    await waitFor(() => expect(document.getElementById('quick-add-2026-01-05')).toHaveFocus());
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await waitFor(() => expect(document.getElementById('quick-add-2026-01-06')).toHaveFocus());
    expect(document.getElementById('quick-add-2026-01-05')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Previous day' }));
    await waitFor(() => expect(document.getElementById('quick-add-2026-01-05')).toHaveFocus());
  });

  it('lays two events side by side in one row and adds +1 for a third', async () => {
    mockApi(
      baseRoutes([
        makeEvent('e1', 'Alpha', '2026-03-10'),
        makeEvent('e2', 'Beta', '2026-03-10'),
        makeEvent('e3', 'Gamma', '2026-03-11'),
        makeEvent('e4', 'Delta', '2026-03-11'),
        makeEvent('e5', 'Epsilon', '2026-03-11'),
        makeEvent('e6', 'Solo', '2026-03-12'),
      ]),
    );
    renderApp();
    await waitFor(() => expect(within(cell('2026-03-12')).getByText('Solo')).toBeInTheDocument());

    const lanes = (date: string) =>
      Array.from(cell(date).querySelectorAll<HTMLElement>('.cal-ev')).map((l) => l.dataset.slot);
    expect(lanes('2026-03-10')).toEqual(['0', '1']);
    expect(within(cell('2026-03-10')).queryByText(/^\+\d/)).not.toBeInTheDocument();

    expect(lanes('2026-03-11')).toEqual(['0', '1']);
    expect(within(cell('2026-03-11')).getByText('+1')).toBeInTheDocument();
    // Each day has its own tracks: day number + one per event (the chip is another track).
    const tracks = (date: string) => cell(date).style.gridTemplateColumns.split(' minmax').length;
    expect(tracks('2026-03-10')).toBe(3);
    expect(tracks('2026-03-11')).toBe(3);

    // A lone event is a single track filling the whole area.
    expect(lanes('2026-03-12')).toEqual(['0']);
    expect(tracks('2026-03-12')).toBe(2);
  });

  it('draws a multi-day event as a block with one title per month column', async () => {
    mockApi(baseRoutes([makeEvent('trip', 'Trip', '2026-03-30', '2026-04-02')]));
    renderApp();
    await waitFor(() => expect(within(cell('2026-03-30')).getByText('Trip')).toBeInTheDocument());
    expect(within(cell('2026-03-31')).queryByText('Trip')).not.toBeInTheDocument();
    expect(cell('2026-03-31').querySelector('.cal-ev')).not.toBeNull();
    expect(within(cell('2026-04-01')).getByText('Trip')).toBeInTheDocument();
    expect(within(cell('2026-04-02')).queryByText('Trip')).not.toBeInTheDocument();
    expect(cell('2026-03-30').querySelector('.cal-ev')).toHaveAttribute('data-join-next', 'true');
    expect(cell('2026-04-02').querySelector('.cal-ev')).not.toHaveAttribute('data-join-next');
    // Only the bar's ends are rounded: inner days join the day before and after.
    expect(cell('2026-03-30').querySelector('.cal-ev')).not.toHaveAttribute('data-join-prev');
    expect(cell('2026-03-31').querySelector('.cal-ev')).toHaveAttribute('data-join-prev', 'true');
    expect(cell('2026-04-02').querySelector('.cal-ev')).toHaveAttribute('data-join-prev', 'true');
  });
});

describe('moving between years', () => {
  // jsdom has no layout: give each month column a 100 px width in a 300 px viewport, and keep the
  // scroll position the grid sets.
  const props = ['offsetLeft', 'offsetWidth', 'clientWidth', 'scrollWidth', 'scrollLeft'] as const;
  const saved = props.map((name) => Object.getOwnPropertyDescriptor(HTMLElement.prototype, name));
  const scroll = new WeakMap<HTMLElement, number>();
  beforeEach(() => {
    const define = (name: string, get: (el: HTMLElement) => number) =>
      Object.defineProperty(HTMLElement.prototype, name, {
        configurable: true,
        get(this: HTMLElement) {
          return get(this);
        },
      });
    define('offsetLeft', (el) => Number(el.dataset.month ?? 0) * 100);
    define('offsetWidth', () => 100);
    define('clientWidth', () => 300);
    define('scrollWidth', () => 1200);
    Object.defineProperty(HTMLElement.prototype, 'scrollLeft', {
      configurable: true,
      get(this: HTMLElement) {
        return scroll.get(this) ?? 0;
      },
      set(this: HTMLElement, value: number) {
        scroll.set(this, value);
      },
    });
  });
  afterEach(() => {
    props.forEach((name, i) => {
      const descriptor = saved[i];
      if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor);
      else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
    });
  });

  const scroller = () => {
    const column = document.querySelector<HTMLElement>('[data-month="0"]');
    let el = column?.parentElement ?? null;
    while (el && scroll.get(el) === undefined) el = el.parentElement;
    return el;
  };

  it('lands on December of the previous year and January of the next', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    // Today is June: centred.
    await waitFor(() => expect(scroller()?.scrollLeft).toBe(400));
    await userEvent.click(screen.getByRole('button', { name: 'Previous year' }));
    expect(await screen.findByText('2025')).toBeInTheDocument();
    await waitFor(() => expect(scroller()?.scrollLeft).toBe(900));
    await userEvent.click(screen.getByRole('button', { name: 'Next year' }));
    expect(await screen.findByText('2026')).toBeInTheDocument();
    await waitFor(() => expect(scroller()?.scrollLeft).toBe(0));
  });
});

describe('event editor', () => {
  it('keeps the More section collapsed until opened', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    await userEvent.click(cell('2026-01-01'));
    await userEvent.click(
      await screen.findByRole('button', { hidden: true, name: 'Add with details' }),
    );

    const dialog = await screen.findByRole('dialog', { hidden: true, name: 'New event' });
    expect(within(dialog).getByLabelText('Title')).toHaveFocus();
    // The last used category is preselected.
    expect(within(dialog).getByLabelText('Category')).toHaveValue(WORK);
    const more = within(dialog).getByRole('button', { name: 'More' });
    expect(more).toHaveAttribute('aria-expanded', 'false');
    expect(within(dialog).queryByLabelText('Start date')).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText('Reminder')).not.toBeInTheDocument();

    await userEvent.click(more);
    expect(within(dialog).getByLabelText('Start date')).toHaveValue('2026-01-01');
    expect(within(dialog).getByLabelText('Reminder')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Repeat')).toBeInTheDocument();
  });

  it('carries the title typed in the quick-add field into the full editor', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    await userEvent.click(cell('2026-01-01'));
    await userEvent.type(await screen.findByLabelText('Add an event'), 'Dentist');
    await userEvent.click(
      await screen.findByRole('button', { hidden: true, name: 'Add with details' }),
    );

    const dialog = await screen.findByRole('dialog', { hidden: true, name: 'New event' });
    expect(within(dialog).getByLabelText('Title')).toHaveValue('Dentist');
  });

  it('deletes with an undo toast; Undo restores the event', async () => {
    const event = makeEvent('ev-1', 'Dentist', '2026-01-08');
    const api = mockApi({
      ...baseRoutes([event]),
      'GET /api/v1/events/ev-1': event,
      'DELETE /api/v1/events/ev-1': null,
      'POST /api/v1/events/ev-1/restore': event,
    });
    renderApp();
    await waitFor(() =>
      expect(within(cell('2026-01-08')).getByText('Dentist')).toBeInTheDocument(),
    );
    await userEvent.click(cell('2026-01-08'));
    const popover = await screen.findByRole('dialog', { hidden: true, name: /Events on/ });
    expect(within(popover).getByText('Work')).toBeInTheDocument(); // category name, not just colour
    await userEvent.click(within(popover).getByRole('button', { name: /Dentist/ }));

    const editor = await screen.findByRole('dialog', { hidden: true, name: 'Edit event' });
    await within(editor).findByDisplayValue('Dentist');
    await userEvent.click(within(editor).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(api.callsTo('DELETE', '/api/v1/events/ev-1')).toHaveLength(1));
    expect(await screen.findByText('Event deleted')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { hidden: true, name: 'Undo' }));
    await waitFor(() => expect(api.callsTo('POST', '/api/v1/events/ev-1/restore')).toHaveLength(1));
  });

  it.each([
    [true, 'a birthday kept in sync with FelizAnniv says so in its editor'],
    [false, 'an ordinary event does not'],
  ])('felizanniv=%s: %s', async (linked) => {
    const event = makeEvent('ev-fa', "Ana's birthday", '2026-01-12', '2026-01-12', {
      felizanniv: linked,
    });
    mockApi({ ...baseRoutes([event]), 'GET /api/v1/events/ev-fa': event });
    renderApp();
    await waitFor(() =>
      expect(within(cell('2026-01-12')).getByText("Ana's birthday")).toBeInTheDocument(),
    );
    await userEvent.click(cell('2026-01-12'));
    const popover = await screen.findByRole('dialog', { hidden: true, name: /Events on/ });
    await userEvent.click(within(popover).getByRole('button', { name: /Ana's birthday/ }));
    const editor = await screen.findByRole('dialog', { hidden: true, name: 'Edit event' });
    await within(editor).findByDisplayValue("Ana's birthday");
    const note = within(editor).queryByText(/Synced with FelizAnniv/);
    if (linked) expect(note).toBeInTheDocument();
    else expect(note).not.toBeInTheDocument();
  });

  it('shows the conflict notice on 409 and can reload the server copy', async () => {
    const event = makeEvent('ev-2', 'Review', '2026-01-09');
    const current = { ...event, title: 'Review (moved)', version: 2 };
    const api = mockApi({
      ...baseRoutes([event]),
      'GET /api/v1/events/ev-2': event,
      'PATCH /api/v1/events/ev-2': () =>
        new Response(
          JSON.stringify({ title: 'Conflict', status: 409, detail: 'Version mismatch', current }),
          { status: 409, headers: { 'content-type': 'application/problem+json' } },
        ),
    });
    renderApp();
    await waitFor(() => expect(within(cell('2026-01-09')).getByText('Review')).toBeInTheDocument());
    await userEvent.click(cell('2026-01-09'));
    await userEvent.click(await screen.findByRole('button', { hidden: true, name: /Review/ }));

    const editor = await screen.findByRole('dialog', { hidden: true, name: 'Edit event' });
    const title = await within(editor).findByDisplayValue('Review');
    await userEvent.type(title, ' edited');
    await userEvent.click(within(editor).getByRole('button', { name: 'Save' }));

    expect(
      await within(editor).findByText('This event was changed elsewhere.'),
    ).toBeInTheDocument();
    expect(api.callsTo('PATCH', '/api/v1/events/ev-2')[0]?.body).toMatchObject({
      title: 'Review edited',
      version: 1,
    });

    await userEvent.click(within(editor).getByRole('button', { name: 'Reload' }));
    expect(within(editor).getByDisplayValue('Review (moved)')).toBeInTheDocument();
    expect(within(editor).queryByText('This event was changed elsewhere.')).not.toBeInTheDocument();
  });
});

describe('category chips', () => {
  it('toggle the hidden flag through PATCH /categories', async () => {
    // Stateful like the real server: the refetch after the mutation must see the change.
    let categories = [...CATEGORIES];
    const api = mockApi({
      ...baseRoutes(),
      'GET /api/v1/categories': () => categories,
      'PATCH /api/v1/categories/aaaaaaaa-0000-0000-0000-000000000002': (call) => {
        const updated = { ...CATEGORIES[1]!, ...(call.body as object), version: 4 };
        categories = categories.map((c) => (c.id === updated.id ? updated : c));
        return updated;
      },
    });
    renderApp();
    const chips = await screen.findByRole('group', { hidden: true, name: 'Show categories' });
    const home = await within(chips).findByRole('button', { name: /^Home/ });
    expect(home).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(home);
    await waitFor(() =>
      expect(
        api.callsTo('PATCH', '/api/v1/categories/aaaaaaaa-0000-0000-0000-000000000002'),
      ).toHaveLength(1),
    );
    expect(
      api.callsTo('PATCH', '/api/v1/categories/aaaaaaaa-0000-0000-0000-000000000002')[0]?.body,
    ).toEqual({ hidden: true, version: 3 });
    await waitFor(() => expect(home).toHaveAttribute('aria-pressed', 'false'));
  });

  it('hides events of a hidden category', async () => {
    const hidden = [CATEGORIES[0], { ...CATEGORIES[1], hidden: true }];
    mockApi({
      ...baseRoutes([
        makeEvent('w', 'Work thing', '2026-03-10'),
        makeEvent('h', 'Home thing', '2026-03-11', '2026-03-11', { category_id: HOME }),
      ]),
      'GET /api/v1/categories': hidden,
    });
    renderApp();
    await waitFor(() =>
      expect(within(cell('2026-03-10')).getByText('Work thing')).toBeInTheDocument(),
    );
    expect(screen.queryByText('Home thing')).not.toBeInTheDocument();
  });
});

describe('views', () => {
  it('switches to the year view and the agenda', async () => {
    mockApi(
      baseRoutes([makeEvent('a', 'Alpha', '2026-07-01'), makeEvent('b', 'Beta', '2026-07-01')]),
    );
    renderApp();
    await gridReady();
    await userEvent.click(screen.getByRole('button', { hidden: true, name: 'Year' }));
    const july = await screen.findByRole('region', { hidden: true, name: 'July 2026' });
    await waitFor(() =>
      expect(
        within(july).getByRole('button', { name: /Wednesday 1 July 2026, 2 events/ }),
      ).toBeInTheDocument(),
    );
    await userEvent.click(screen.getByRole('button', { hidden: true, name: 'Agenda' }));
    expect(await screen.findByText('Alpha')).toBeInTheDocument();
    expect(screen.getAllByText('Work', { exact: false }).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { hidden: true, name: 'Load more' })).toBeInTheDocument();
  });
});

describe('per-event vertical labels', () => {
  // The cells get the real 11px font (jsdom loads no CSS) and the canvas measures 0.5em a character,
  // so what rotates does not depend on the jsdom defaults.
  let style: HTMLStyleElement;
  beforeEach(() => {
    clearMeasureCache();
    style = document.head.appendChild(document.createElement('style'));
    style.textContent = '.cal-cell { font-size: 11px; }';
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
      const ctx = {
        font: '',
        measureText: (text: string) => ({
          width: text.length * 0.5 * parseFloat(/(\d+(?:\.\d+)?)px/.exec(ctx.font)?.[1] ?? '10'),
        }),
      };
      return ctx as unknown as CanvasRenderingContext2D;
    });
  });
  afterEach(() => {
    style.remove();
    clearMeasureCache();
    vi.restoreAllMocks();
  });

  const labels = () => Array.from(document.querySelectorAll<HTMLElement>('.cal-vlabel'));
  const vertical = { label_vertical: true };

  it('renders one rotated label per block with the block height and no horizontal title', async () => {
    mockApi(baseRoutes([makeEvent('trip', 'Trip', '2026-03-10', '2026-03-13', vertical)]));
    renderApp();
    await waitFor(() => expect(labels()).toHaveLength(1));
    const label = labels()[0] as HTMLElement;
    expect(label).toHaveTextContent('Trip');
    expect(label).toHaveAttribute('aria-hidden', 'true');
    expect(label).toHaveAttribute('data-lane', '0');
    expect(label.style.getPropertyValue('--seg-len')).toBe('4');
    expect(label.style.getPropertyValue('--seg-row')).toBe(
      cell('2026-03-10').getAttribute('data-row'),
    );
    expect(label.closest('[data-month]')).toHaveAttribute('data-month', '2');
    // The cells keep their blocks but no longer carry a horizontal title.
    expect(cell('2026-03-10').querySelector('.cal-ev')).toHaveTextContent('');
    expect(cell('2026-03-10').querySelector('.cal-ev')).toHaveAttribute('data-join-next', 'true');
  });

  it('keeps the horizontal title for multi-day events without the flag', async () => {
    mockApi(baseRoutes([makeEvent('trip', 'Trip', '2026-03-10', '2026-03-13')]));
    renderApp();
    await waitFor(() => expect(within(cell('2026-03-10')).getByText('Trip')).toBeInTheDocument());
    expect(labels()).toHaveLength(0);
  });

  it('prints the name on every day of an event flagged for it', async () => {
    mockApi(
      baseRoutes([
        makeEvent('trip', 'Trip', '2026-03-10', '2026-03-12', { label_every_day: true }),
      ]),
    );
    renderApp();
    await waitFor(() => expect(within(cell('2026-03-10')).getByText('Trip')).toBeInTheDocument());
    expect(within(cell('2026-03-11')).getByText('Trip')).toBeInTheDocument();
    expect(within(cell('2026-03-12')).getByText('Trip')).toBeInTheDocument();
    expect(labels()).toHaveLength(0);
  });

  it('starts a new segment in the next month column', async () => {
    mockApi(baseRoutes([makeEvent('trip', 'Trip', '2026-03-29', '2026-04-03', vertical)]));
    renderApp();
    await waitFor(() => expect(labels()).toHaveLength(2));
    expect(labels().map((l) => l.style.getPropertyValue('--seg-len'))).toEqual(['3', '3']);
    expect(labels().map((l) => l.closest('[data-month]')?.getAttribute('data-month'))).toEqual([
      '2',
      '3',
    ]);
  });

  it('gives the rotated block its own column ahead of the horizontal events; only flagged events rotate', async () => {
    mockApi(
      baseRoutes([
        makeEvent('trip', 'Trip', '2026-03-10', '2026-03-12', vertical),
        makeEvent('other', 'Other', '2026-03-10', '2026-03-12'),
        makeEvent('solo', 'Solo', '2026-03-05', '2026-03-05', vertical),
      ]),
    );
    renderApp();
    await waitFor(() => expect(labels()).toHaveLength(1));
    expect(labels()[0]).toHaveAttribute('data-lane', '0');
    expect(labels()[0]).toHaveTextContent('Trip');
    expect(within(cell('2026-03-10')).getByText('Other')).toBeInTheDocument();
    expect(within(cell('2026-03-05')).getByText('Solo')).toBeInTheDocument();
  });

  it('rotates labels whatever the max events per day, one lane column each', async () => {
    mockApi({
      ...baseRoutes([
        makeEvent('a', 'Alpha', '2026-03-10', '2026-03-12', vertical),
        makeEvent('b', 'Beta', '2026-03-10', '2026-03-12', vertical),
        makeEvent('c', 'Gamma', '2026-03-10', '2026-03-12', vertical),
      ]),
      'GET /api/v1/auth/state': authState({
        user: { ...ME, last_category_id: WORK, max_events_per_day: 4 },
      }),
    });
    renderApp();
    await waitFor(() => expect(labels()).toHaveLength(3));
    expect(labels().map((l) => l.dataset.lane)).toEqual(['0', '1', '2']);
    expect(labels().map((l) => l.textContent)).toEqual(['Alpha', 'Beta', 'Gamma']);
    expect(cell('2026-03-10').querySelector('.cal-ev')).toHaveTextContent('');
  });

  it('draws a name that cannot fit its short block as a horizontal title, never cut', async () => {
    const long = 'Quarterly stakeholder alignment workshop';
    mockApi(
      baseRoutes([
        makeEvent('long', long, '2026-03-10', '2026-03-11', vertical),
        makeEvent('long8', long, '2026-03-16', '2026-03-31', vertical),
      ]),
    );
    renderApp();
    // The 2-day block is too short for the name at the minimum size: no label, a full title.
    await waitFor(() => expect(within(cell('2026-03-10')).getByText(long)).toBeInTheDocument());
    expect(within(cell('2026-03-10')).getByText(long)).toHaveClass('cal-ev');
    // The 16-day block is tall enough: rotated label, and the cell keeps no horizontal title.
    expect(labels()).toHaveLength(1);
    expect(labels()[0]).toHaveTextContent(long);
    expect(cell('2026-03-16').querySelector('.cal-ev')).toHaveTextContent('');
  });
});

describe('repeat options in the editor', () => {
  it('offers weekly and every two weeks, and sends the choice on create', async () => {
    const api = mockApi({
      ...baseRoutes(),
      'POST /api/v1/events': (call) => ({
        event: makeEvent('new-2', (call.body as { title: string }).title, '2026-01-01'),
        leave_impact: [],
      }),
    });
    renderApp();
    await gridReady();
    await userEvent.click(cell('2026-01-01'));
    await userEvent.click(
      await screen.findByRole('button', { hidden: true, name: 'Add with details' }),
    );
    const dialog = await screen.findByRole('dialog', { hidden: true, name: 'New event' });
    await userEvent.type(within(dialog).getByLabelText('Title'), 'Sprint review');
    await userEvent.click(within(dialog).getByRole('button', { name: 'More' }));
    const repeat = within(dialog).getByLabelText('Repeat');
    expect(
      within(repeat)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['None', 'Weekly', 'Every 2 weeks', 'Monthly', 'Yearly']);
    await userEvent.selectOptions(repeat, 'biweekly');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(api.callsTo('POST', '/api/v1/events')).toHaveLength(1));
    expect(api.callsTo('POST', '/api/v1/events')[0]?.body).toMatchObject({
      title: 'Sprint review',
      repeat: 'biweekly',
    });
  });
});

describe('inviting by email from the editor', () => {
  const guest = {
    id: 'inv-1',
    email: 'old@example.com',
    status: 'sent',
    created_at: '2026-01-02T10:00:00Z',
  };

  async function openEditor(routes: Record<string, unknown>) {
    const event = makeEvent('ev-9', 'Planning', '2026-01-08');
    const api = mockApi({
      ...baseRoutes([event]),
      'GET /api/v1/events/ev-9': event,
      'GET /api/v1/settings/email': { configured: true, from_address: 'hoje@example.com' },
      ...routes,
    });
    renderApp();
    await waitFor(() =>
      expect(within(cell('2026-01-08')).getByText('Planning')).toBeInTheDocument(),
    );
    await userEvent.click(cell('2026-01-08'));
    await userEvent.click(await screen.findByRole('button', { hidden: true, name: /Planning/ }));
    const editor = await screen.findByRole('dialog', { hidden: true, name: 'Edit event' });
    return { api, editor };
  }

  it('lists who was invited and sends a new invitation without saving the event', async () => {
    const { api, editor } = await openEditor({
      'GET /api/v1/events/ev-9/invites': [guest],
      'POST /api/v1/events/ev-9/invites': (call: { body: unknown }) => ({
        id: 'inv-2',
        status: 'sent',
        created_at: '2026-01-03T10:00:00Z',
        email: (call.body as { email: string }).email,
      }),
    });
    expect(await within(editor).findByText('old@example.com')).toBeInTheDocument();

    await userEvent.type(within(editor).getByLabelText('Email address'), 'new@example.com{Enter}');

    await waitFor(() => expect(api.callsTo('POST', '/api/v1/events/ev-9/invites')).toHaveLength(1));
    expect(api.callsTo('POST', '/api/v1/events/ev-9/invites')[0]?.body).toMatchObject({
      email: 'new@example.com',
    });
    expect(api.callsTo('PATCH', '/api/v1/events/ev-9')).toHaveLength(0);
    expect(await within(editor).findByText('Invitation sent to new@example.com.')).toBeVisible();
  });

  it('rejects a malformed address before asking the server', async () => {
    const { api, editor } = await openEditor({ 'GET /api/v1/events/ev-9/invites': [] });

    await userEvent.type(within(editor).getByLabelText('Email address'), 'nobody');
    await userEvent.click(within(editor).getByRole('button', { name: 'Send invitation' }));

    expect(await within(editor).findByText('Enter a valid email address.')).toBeVisible();
    expect(api.callsTo('POST', '/api/v1/events/ev-9/invites')).toHaveLength(0);
  });

  it('is not offered when creating a new event', async () => {
    mockApi({ ...baseRoutes() });
    renderApp();
    await gridReady();
    await userEvent.click(cell('2026-01-01'));
    await userEvent.click(
      await screen.findByRole('button', { hidden: true, name: 'Add with details' }),
    );
    const dialog = await screen.findByRole('dialog', { hidden: true, name: 'New event' });

    expect(within(dialog).queryByText('Invite by email')).toBeNull();
  });
});

describe('name display option in the editor', () => {
  it('is offered only for multi-day events and is sent on create', async () => {
    const api = mockApi({
      ...baseRoutes(),
      'POST /api/v1/events': (call) => ({
        event: makeEvent('new-1', (call.body as { title: string }).title, '2026-01-01'),
        leave_impact: [],
      }),
    });
    renderApp();
    await gridReady();
    await userEvent.click(cell('2026-01-01'));
    await userEvent.click(
      await screen.findByRole('button', { hidden: true, name: 'Add with details' }),
    );
    const dialog = await screen.findByRole('dialog', { hidden: true, name: 'New event' });
    await userEvent.type(within(dialog).getByLabelText('Title'), 'Trip');
    await userEvent.click(within(dialog).getByRole('button', { name: 'More' }));
    expect(within(dialog).queryByRole('group', { name: 'Show name' })).not.toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText('End date'), {
      target: { value: '2026-01-03' },
    });
    const group = within(dialog).getByRole('group', { name: 'Show name' });
    const choice = (name: string) => within(group).getByRole('radio', { name });
    expect(choice('First day')).toBeChecked();
    await userEvent.click(choice('Vertically'));
    await userEvent.click(choice('Every day'));
    expect(choice('Every day')).toBeChecked();
    expect(choice('Vertically')).not.toBeChecked();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(api.callsTo('POST', '/api/v1/events')).toHaveLength(1));
    expect(api.callsTo('POST', '/api/v1/events')[0]?.body).toMatchObject({
      title: 'Trip',
      end_date: '2026-01-03',
      label_vertical: false,
      label_every_day: true,
    });
  });

  it('shows the stored value when editing and PATCHes a change', async () => {
    const event = makeEvent('ev-3', 'Trip', '2026-01-08', '2026-01-10', { label_vertical: true });
    const api = mockApi({
      ...baseRoutes([event]),
      'GET /api/v1/events/ev-3': event,
      'PATCH /api/v1/events/ev-3': () => ({
        event: { ...event, label_vertical: false, version: 2 },
        leave_impact: [],
      }),
    });
    renderApp();
    await waitFor(() => expect(document.querySelector('.cal-vlabel')).not.toBeNull());
    await userEvent.click(cell('2026-01-08'));
    await userEvent.click(await screen.findByRole('button', { hidden: true, name: /Trip/ }));
    const editor = await screen.findByRole('dialog', { hidden: true, name: 'Edit event' });
    await within(editor).findByDisplayValue('Trip');
    await userEvent.click(within(editor).getByRole('button', { name: 'More' }));
    expect(within(editor).getByRole('radio', { name: 'Vertically' })).toBeChecked();
    await userEvent.click(within(editor).getByRole('radio', { name: 'First day' }));
    await userEvent.click(within(editor).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(api.callsTo('PATCH', '/api/v1/events/ev-3')).toHaveLength(1));
    expect(api.callsTo('PATCH', '/api/v1/events/ev-3')[0]?.body).toMatchObject({
      version: 1,
      label_vertical: false,
      label_every_day: false,
    });
  });

  it('is not offered when editing a single-day event', async () => {
    const event = makeEvent('ev-4', 'Dentist', '2026-01-08');
    mockApi({ ...baseRoutes([event]), 'GET /api/v1/events/ev-4': event });
    renderApp();
    await waitFor(() =>
      expect(within(cell('2026-01-08')).getByText('Dentist')).toBeInTheDocument(),
    );
    await userEvent.click(cell('2026-01-08'));
    await userEvent.click(await screen.findByRole('button', { hidden: true, name: /Dentist/ }));
    const editor = await screen.findByRole('dialog', { hidden: true, name: 'Edit event' });
    await within(editor).findByDisplayValue('Dentist');
    await userEvent.click(within(editor).getByRole('button', { name: 'More' }));
    expect(within(editor).queryByRole('group', { name: 'Show name' })).not.toBeInTheDocument();
  });
});

describe('week numbers and day-number column', () => {
  afterEach(() => {
    storeWeekNumbers(true);
  });

  const weekCells = (month: number) =>
    Array.from(document.querySelectorAll<HTMLElement>(`[data-month="${month}"] .cal-wk`));

  it('numbers the week segments of January 2026 as 1-5, week 1 being Thu 1 to Sun 4', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    const jan = weekCells(0);
    expect(jan.map((w) => w.textContent)).toEqual(['1', '2', '3', '4', '5']);
    // Monday-first rows: 1 Jan is row 3 (grid line 5) and week 1 spans 4 rows.
    expect(jan[0]?.style.gridRow).toBe('5 / span 4');
    expect(jan[1]?.style.gridRow).toBe('9 / span 7');
    expect(jan[4]?.style.gridRow).toBe('30 / span 6'); // Mon 26 - Sat 31
  });

  it('starts week 53 on Monday 28 December 2026', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    const dec = weekCells(11);
    const last = dec[dec.length - 1] as HTMLElement;
    expect(last).toHaveTextContent('53');
    const mondayRow = Number(cell('2026-12-28').getAttribute('data-row'));
    expect(last.style.gridRow).toBe(`${mondayRow + 2} / span 4`);
  });

  it('hides week numbers when the setting is off', async () => {
    storeWeekNumbers(false);
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    expect(document.querySelectorAll('.cal-wk')).toHaveLength(0);
  });

  it('has a day-number sub-column on every in-month row', async () => {
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    for (let m = 0; m < 12; m += 1) {
      const cells = document.querySelectorAll(`[data-month="${m}"] .cal-cell`);
      const nums = document.querySelectorAll(`[data-month="${m}"] .cal-cell > .cal-num`);
      expect(cells.length).toBeGreaterThanOrEqual(28);
      expect(nums).toHaveLength(cells.length);
    }
  });
});

describe('strike through past days', () => {
  afterEach(() => storeStrikePast(false));

  it('marks only days before today when the preference is on', async () => {
    storeStrikePast(true);
    mockApi(baseRoutes([makeEvent('p', 'Past thing', '2026-06-10')]));
    renderApp();
    await gridReady();
    expect(cell('2026-06-14')).toHaveAttribute('data-past');
    expect(cell('2026-01-01')).toHaveAttribute('data-past');
    expect(cell('2026-06-15')).not.toHaveAttribute('data-past');
    expect(cell('2026-12-31')).not.toHaveAttribute('data-past');
  });

  it('marks nothing when the preference is off', async () => {
    storeStrikePast(false);
    mockApi(baseRoutes());
    renderApp();
    await gridReady();
    expect(document.querySelector('.cal-cell[data-past]')).toBeNull();
  });

  const withPast = (past: object) => ({
    ...baseRoutes(),
    'GET /api/v1/auth/state': authState({
      user: { ...ME, last_category_id: WORK, ...past },
    }),
  });

  it('follows the account over this device, with its style and strength', async () => {
    storeStrikePast(false);
    mockApi(withPast({ strike_past: true, past_style: 'cross', past_strength: 'strong' }));
    renderApp();
    await gridReady();
    expect(cell('2026-06-14')).toHaveAttribute('data-past');
    const grid = screen.getByRole('group', { hidden: true, name: 'Calendar 2026' });
    expect(grid).toHaveAttribute('data-past-style', 'cross');
    expect(grid).toHaveAttribute('data-past-strength', 'strong');
  });

  it('stays off when the account says off, whatever this device had', async () => {
    storeStrikePast(true);
    mockApi(withPast({ strike_past: false }));
    renderApp();
    await gridReady();
    expect(document.querySelector('.cal-cell[data-past]')).toBeNull();
  });

  it('marks past days in the year view too', async () => {
    mockApi(withPast({ strike_past: true }));
    renderApp();
    await gridReady();
    await userEvent.click(screen.getByRole('button', { hidden: true, name: 'Year' }));
    const june = await screen.findByRole('region', { hidden: true, name: 'June 2026' });
    const day = (d: number) => june.querySelector(`[data-date="2026-06-${d}"]`);
    expect(day(14)).toHaveAttribute('data-past');
    expect(day(15)).not.toHaveAttribute('data-past');
    expect(document.querySelector('[data-past-style="stripes"]')).not.toBeNull();
  });
});

describe('one colour for all events', () => {
  const withMe = (extra: object) => ({
    ...baseRoutes([makeEvent('e1', 'Standup', '2026-06-16', '2026-06-16', { category_id: WORK })]),
    'GET /api/v1/auth/state': authState({ user: { ...ME, last_category_id: WORK, ...extra } }),
  });
  const pill = () => screen.getByText('Standup').closest('[data-cat]');

  it('draws events in their category colour while off', async () => {
    mockApi(withMe({ single_colour: false, single_colour_value: 'violet' }));
    renderApp();
    await gridReady();
    await waitFor(() => expect(pill()).toHaveAttribute('data-cat', 'teal'));
  });

  it('draws every event in the chosen colour while on', async () => {
    mockApi(withMe({ single_colour: true, single_colour_value: 'violet' }));
    renderApp();
    await gridReady();
    await waitFor(() => expect(pill()).toHaveAttribute('data-cat', 'violet'));
  });
});

describe('max events per day setting', () => {
  const withLimit = (n: number, events: ReturnType<typeof makeEvent>[]) => ({
    ...baseRoutes(events),
    'GET /api/v1/auth/state': authState({
      user: { ...ME, last_category_id: WORK, max_events_per_day: n },
    }),
  });

  it('lays N lanes in two columns and counts only the rest as +N', async () => {
    mockApi(
      withLimit(3, [
        makeEvent('e1', 'Alpha', '2026-03-10'),
        makeEvent('e2', 'Beta', '2026-03-10'),
        makeEvent('e3', 'Gamma', '2026-03-10'),
        makeEvent('e4', 'Delta', '2026-03-10'),
      ]),
    );
    renderApp();
    await waitFor(() => expect(within(cell('2026-03-10')).getByText('Delta')).toBeInTheDocument());
    const lanes = Array.from(cell('2026-03-10').querySelectorAll<HTMLElement>('.cal-ev'));
    expect(lanes.map((l) => l.dataset.slot)).toEqual(['0', '1', '2']);
    expect(within(cell('2026-03-10')).getByText('+1')).toBeInTheDocument();
  });

  it('shows a single event per day as a full-width box with a limit of one', async () => {
    mockApi(
      withLimit(1, [makeEvent('e1', 'Alpha', '2026-03-10'), makeEvent('e2', 'Beta', '2026-03-10')]),
    );
    renderApp();
    await waitFor(() => expect(within(cell('2026-03-10')).getByText('Alpha')).toBeInTheDocument());
    expect(cell('2026-03-10').querySelectorAll('.cal-ev')).toHaveLength(1);
    expect(within(cell('2026-03-10')).getByText('+1')).toBeInTheDocument();
  });
});

describe('category chip counts', () => {
  const chipsOf = async () =>
    within(await screen.findByRole('group', { hidden: true, name: 'Show categories' }));

  it('count occurrences per category, including repeats, with an accessible name', async () => {
    const repeating = makeEvent('r', 'Rent', '2026-01-05', '2026-01-05', { repeat: 'monthly' });
    const occurrences = [
      occurrence(makeEvent('w1', 'One', '2026-03-10')),
      occurrence(makeEvent('w2', 'Two', '2026-03-11')),
      ...[0, 1, 2].map((m) => ({
        ...occurrence(repeating),
        occurrence_start: `2026-0${m + 1}-05`,
        occurrence_end: `2026-0${m + 1}-05`,
      })),
      occurrence(makeEvent('h', 'Home thing', '2026-03-12', '2026-03-12', { category_id: HOME })),
    ];
    mockApi({
      ...baseRoutes(),
      'GET /api/v1/events': { occurrences },
    });
    renderApp();
    const chips = await chipsOf();
    const work = await chips.findByRole('button', { name: 'Work, 5 events' });
    expect(within(work).getByTestId('category-count')).toHaveTextContent('5');
    expect(within(work).getByText('Work')).toBeInTheDocument();
    expect(chips.getByRole('button', { name: 'Home, 1 event' })).toBeInTheDocument();
  });

  it('keep counting a hidden category and show 0 for an empty one', async () => {
    mockApi({
      ...baseRoutes([
        makeEvent('h1', 'H1', '2026-03-11', '2026-03-11', { category_id: HOME }),
        makeEvent('h2', 'H2', '2026-03-12', '2026-03-12', { category_id: HOME }),
      ]),
      'GET /api/v1/categories': [CATEGORIES[0], { ...CATEGORIES[1], hidden: true }],
    });
    renderApp();
    const chips = await chipsOf();
    const home = await chips.findByRole('button', { name: 'Home, 2 events' });
    expect(home).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByText('H1')).not.toBeInTheDocument();
    const work = chips.getByRole('button', { name: 'Work, 0 events' });
    expect(within(work).getByTestId('category-count')).toHaveTextContent('0');
  });
});

describe('reordering the events of a day', () => {
  const DAY = '2026-03-10';
  const trio = () => [
    makeEvent('a', 'Alpha', DAY),
    makeEvent('b', 'Bravo', DAY),
    makeEvent('c', 'Charlie', DAY),
  ];
  const popoverRows = (popover: HTMLElement) =>
    within(within(popover).getByRole('list', { name: `Events on ${DAY}` }))
      .getAllByRole('listitem')
      .map((li) => /^(Alpha|Bravo|Charlie)/.exec(li.textContent ?? '')?.[1]);
  const gridOrder = () => {
    const text = cell(DAY).textContent ?? '';
    return ['Alpha', 'Bravo', 'Charlie']
      .map((t) => [t, text.indexOf(t)] as const)
      .filter(([, i]) => i >= 0)
      .sort((x, y) => x[1] - y[1])
      .map(([t]) => t);
  };
  const open = async () => {
    await gridReady();
    await userEvent.click(cell(DAY));
    return screen.findByRole('dialog', { hidden: true, name: /Events on/ });
  };

  it('moves an event up: calls the API with the new id order and updates popover and grid', async () => {
    // A stateful server: the refetch after the mutation must return what was stored.
    const stored = new Map<string, number>();
    const api = mockApi({
      ...baseRoutes(),
      'GET /api/v1/events': () => ({
        occurrences: trio().map((e) => occurrence({ ...e, day_order: stored.get(e.id) ?? 0 })),
      }),
      'POST /api/v1/events/reorder': (call) => {
        for (const [i, id] of (call.body as { ids: string[] }).ids.entries()) stored.set(id, i + 1);
        return new Response(null, { status: 204 });
      },
    });
    renderApp();
    const popover = await open();
    expect(popoverRows(popover)).toEqual(['Alpha', 'Bravo', 'Charlie']);
    expect(
      within(popover).getByText(/Order is shared by all days of a multi-day event/),
    ).toBeInTheDocument();
    expect(within(popover).getByRole('button', { name: 'Move Alpha up' })).toBeDisabled();
    expect(within(popover).getByRole('button', { name: 'Move Charlie down' })).toBeDisabled();

    await userEvent.click(within(popover).getByRole('button', { name: 'Move Charlie up' }));
    await waitFor(() => expect(api.callsTo('POST', '/api/v1/events/reorder')).toHaveLength(1));
    expect(api.callsTo('POST', '/api/v1/events/reorder')[0]?.body).toEqual({
      ids: ['a', 'c', 'b'],
    });
    await waitFor(() => expect(popoverRows(popover)).toEqual(['Alpha', 'Charlie', 'Bravo']));
    expect(gridOrder()).toEqual(['Alpha', 'Charlie']); // the grid shows 2 per day, in the new order
    // keyboard focus stays on the moved row's button
    expect(within(popover).getByRole('button', { name: 'Move Charlie up' })).toHaveFocus();

    await userEvent.click(within(popover).getByRole('button', { name: 'Move Alpha down' }));
    await waitFor(() => expect(api.callsTo('POST', '/api/v1/events/reorder')).toHaveLength(2));
    expect(api.callsTo('POST', '/api/v1/events/reorder')[1]?.body).toEqual({
      ids: ['c', 'a', 'b'],
    });
  });

  it('shows already ordered events by their day_order', async () => {
    mockApi({
      ...baseRoutes([
        makeEvent('a', 'Alpha', DAY, DAY, { day_order: 3 }),
        makeEvent('b', 'Bravo', DAY, DAY, { day_order: 1 }),
        makeEvent('c', 'Charlie', DAY, DAY, { day_order: 2 }),
      ]),
    });
    renderApp();
    const popover = await open();
    expect(popoverRows(popover)).toEqual(['Bravo', 'Charlie', 'Alpha']);
    expect(gridOrder()).toEqual(['Bravo', 'Charlie']); // Alpha is the third: "+1"
  });

  it('rolls back and says so when the request fails', async () => {
    mockApi({
      ...baseRoutes(trio()),
      'POST /api/v1/events/reorder': () =>
        new Response(JSON.stringify({ title: 'Boom', status: 500 }), {
          status: 500,
          headers: { 'content-type': 'application/problem+json' },
        }),
    });
    renderApp();
    const popover = await open();
    await userEvent.click(within(popover).getByRole('button', { name: 'Move Bravo up' }));
    expect(await screen.findByText('Could not reorder the events')).toBeInTheDocument();
    await waitFor(() => expect(popoverRows(popover)).toEqual(['Alpha', 'Bravo', 'Charlie']));
  });

  it('offers no controls when a single event is listed', async () => {
    mockApi({ ...baseRoutes([makeEvent('a', 'Alpha', DAY)]) });
    renderApp();
    const popover = await open();
    expect(within(popover).queryByRole('button', { name: /^Move / })).not.toBeInTheDocument();
    expect(within(popover).queryByText(/Order is shared/)).not.toBeInTheDocument();
  });

  it('orders the agenda by day_order too', async () => {
    mockApi(
      baseRoutes([
        makeEvent('a', 'Alpha', '2026-07-01', '2026-07-01', { day_order: 2 }),
        makeEvent('b', 'Bravo', '2026-07-01', '2026-07-01', { day_order: 1 }),
      ]),
    );
    renderApp();
    await gridReady();
    await userEvent.click(screen.getByRole('button', { hidden: true, name: 'Agenda' }));
    const alpha = await screen.findByText('Alpha');
    const bravo = screen.getByText('Bravo');
    expect(bravo.compareDocumentPosition(alpha) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe('category pills position', () => {
  afterEach(() => storePillsPosition('top'));

  const chipsAndGrid = async () => {
    mockApi(baseRoutes());
    renderApp();
    const chips = await screen.findByRole('group', { hidden: true, name: 'Show categories' });
    await within(chips).findByRole('button', { name: /^Home/ });
    const grid = document.querySelector('.cal-scroll');
    expect(grid).not.toBeNull();
    return { chips, grid: grid as Element };
  };

  it('sit above the calendar by default', async () => {
    const { chips, grid } = await chipsAndGrid();
    expect(chips.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(chips).not.toHaveClass('flex-col');
  });

  it('can go below the calendar', async () => {
    storePillsPosition('bottom');
    const { chips, grid } = await chipsAndGrid();
    expect(chips.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    expect(chips).not.toHaveClass('flex-col');
  });

  it('can go down the left side, one pill per line', async () => {
    storePillsPosition('left');
    const { chips, grid } = await chipsAndGrid();
    expect(chips.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(chips).toHaveClass('flex-col');
  });

  it('can go down the right side, one pill per line', async () => {
    storePillsPosition('right');
    const { chips, grid } = await chipsAndGrid();
    expect(chips.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    expect(chips).toHaveClass('flex-col');
  });
});

describe('category pills column width', () => {
  afterEach(() => {
    storePillsPosition('top');
    storePillsWidth(10);
  });

  it('is 10 rem by default and follows the setting', async () => {
    storePillsPosition('left');
    mockApi(baseRoutes());
    renderApp();
    const chips = await screen.findByRole('group', { hidden: true, name: 'Show categories' });
    expect(chips.style.width).toBe('10rem');
    act(() => storePillsWidth(15));
    expect(chips.style.width).toBe('15rem');
  });
});

function makeTodo(id: string, shownOn: string, dueDate: string | null = null, done = false) {
  return {
    id,
    title: `To-do ${id}`,
    day: shownOn,
    due_date: dueDate,
    done,
    completed_on: done ? shownOn : null,
    shown_on: shownOn,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  };
}

describe('to-do markers', () => {
  const todos = [
    makeTodo('1', '2026-06-15'),
    makeTodo('2', '2026-06-15', '2026-06-22'),
    makeTodo('3', '2026-06-15', '2026-06-22'),
    makeTodo('4', '2026-06-15', '2026-06-25', true),
  ];

  it('marks today for undated to-dos and each due date in the month grid', async () => {
    mockApi({ ...baseRoutes(), 'GET /api/v1/todos/open': { todos } });
    renderApp();
    await gridReady();
    await waitFor(() => expect(cell('2026-06-15')).toHaveAttribute('data-todos', '1'));
    expect(cell('2026-06-15')).toHaveAccessibleName(/, 1 to-do$/);
    expect(cell('2026-06-22')).toHaveAttribute('data-todos', '2');
    expect(cell('2026-06-22')).toHaveAccessibleName(/, 2 to-dos$/);
    expect(cell('2026-06-25')).not.toHaveAttribute('data-todos');
    expect(cell('2026-06-16')).not.toHaveAttribute('data-todos');
  });

  it('marks the same days in the year view', async () => {
    mockApi({ ...baseRoutes(), 'GET /api/v1/todos/open': { todos } });
    renderApp();
    await gridReady();
    await userEvent.click(screen.getByRole('button', { hidden: true, name: 'Year' }));
    const june = await screen.findByRole('region', { hidden: true, name: 'June 2026' });
    const due = await within(june).findByRole('button', { name: /22 June 2026, 2 to-dos/ });
    expect(due).toHaveAttribute('data-todos', '2');
    expect(within(june).getByRole('button', { name: /15 June 2026, 1 to-do$/ })).toBeVisible();
  });

  it('uses the marker style saved on the account, ring by default', async () => {
    mockApi({ ...baseRoutes(), 'GET /api/v1/todos/open': { todos } });
    renderApp();
    await gridReady();
    expect(screen.getByRole('group', { hidden: true, name: 'Calendar 2026' })).toHaveAttribute(
      'data-todo-marker',
      'ring',
    );
  });

  it('follows a marker style chosen on the account', async () => {
    mockApi({
      ...baseRoutes(),
      'GET /api/v1/auth/state': authState({
        user: { ...ME, last_category_id: WORK, todo_marker: 'badge' },
      }),
      'GET /api/v1/todos/open': { todos },
    });
    renderApp();
    await gridReady();
    expect(screen.getByRole('group', { hidden: true, name: 'Calendar 2026' })).toHaveAttribute(
      'data-todo-marker',
      'badge',
    );
  });

  it('colours the markers with the colour picked on the account', async () => {
    mockApi({
      ...baseRoutes(),
      'GET /api/v1/auth/state': authState({
        user: { ...ME, last_category_id: WORK, todo_marker_colour: '#2563eb' },
      }),
      'GET /api/v1/todos/open': { todos },
    });
    renderApp();
    await gridReady();
    const grid = screen.getByRole('group', { hidden: true, name: 'Calendar 2026' });
    expect(grid.style.getPropertyValue('--todo')).toBe('#2563eb');
    expect(grid.style.getPropertyValue('--todo-text')).toBe('#ffffff');
  });

  it('shows no marker without open to-dos', async () => {
    mockApi({ ...baseRoutes(), 'GET /api/v1/todos/open': { todos: [] } });
    renderApp();
    await gridReady();
    expect(document.querySelector('[data-todos]')).toBeNull();
  });
});
