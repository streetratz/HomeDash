// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  AddCalendarEvent,
  CalendarActions,
  EventDetails,
} from '../../src/components/calendar/EventActions.js';
import { apiClient, ApiRequestError } from '../../src/lib/apiClient.js';
import type { CalendarSource, CalendarEvent } from '../../src/state/calendarHooks.js';

const event = {
  id: 'one',
  sourceId: 'source',
  title: 'Reminder',
  description: 'Preview',
  startAt: '2026-12-01T00:00:00Z',
  endAt: '2026-12-02T00:00:00Z',
  isAllDay: true,
  recurring: true,
  canEdit: true,
  version: '"one"',
} as CalendarEvent;
const source = {
  id: event.sourceId,
  name: 'Personal',
  oauthAccountId: 'account',
} as CalendarSource;
const notes = 'Long notes\r\n'.repeat(1000);
function mount(route = '/', sources = [source], canEdit = true) {
  const get = vi
    .spyOn(apiClient, 'get')
    .mockResolvedValueOnce([{ sourceId: source.id, enabled: true, canEdit }]);
  render(
    <MemoryRouter initialEntries={[route]}>
      <QueryClientProvider client={new QueryClient()}>
        <CalendarActions widgetId="widget" sources={sources}>
          <EventDetails event={event} />
          <AddCalendarEvent date="2026-12-01" />
        </CalendarActions>
      </QueryClientProvider>
    </MemoryRouter>,
  );
  return get;
}
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it.each([
  ['/kiosk', [source]],
  ['/', []],
] as const)('keeps %s read-only without requesting access', async (path, sources) => {
  const get = mount(path, [...sources]);
  fireEvent.click(screen.getByLabelText('Open event: Reminder'));
  expect(await screen.findByText(/Read-only/)).toBeTruthy();
  expect(screen.queryByLabelText('Add event')).toBeNull();
  expect(screen.queryByText('Edit')).toBeNull();
  expect(screen.queryByText('Delete')).toBeNull();
  expect(get).not.toHaveBeenCalled();
});

it('does not offer writes to a read-only calendar', async () => {
  mount('/', [source], false);
  fireEvent.click(screen.getByLabelText('Open event: Reminder'));
  expect(await screen.findByText(/Read-only/)).toBeTruthy();
  expect(screen.queryByLabelText('Add event')).toBeNull();
  expect(screen.queryByText('Edit')).toBeNull();
});

it('creates an all-day event with exclusive end on the selected day', async () => {
  mount();
  const post = vi.spyOn(apiClient, 'post').mockResolvedValue({});
  fireEvent.click(await screen.findByLabelText('Add event'));
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'All day out' } });
  fireEvent.click(screen.getByLabelText('All day'));
  fireEvent.click(screen.getByText('Save event'));
  await waitFor(() =>
    expect(post).toHaveBeenCalledWith(
      '/api/admin/calendar/sources/source/events',
      expect.objectContaining({
        isAllDay: true,
        startAt: '2026-12-01T00:00:00.000Z',
        endAt: '2026-12-02T00:00:00.000Z',
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    ),
  );
});

it('loads full notes, sends only changes, preserves failed edits and explicitly reloads', async () => {
  mount()
    .mockResolvedValueOnce({ ...event, description: notes })
    .mockResolvedValueOnce({ ...event, title: 'Outlook title', version: '"two"' });
  const patch = vi.spyOn(apiClient, 'patch').mockRejectedValueOnce(
    new ApiRequestError(409, {
      error: 'RESOURCE_CONFLICT',
      message: 'Changed in Outlook.',
    }),
  );
  await screen.findByLabelText('Add event');
  fireEvent.click(screen.getByLabelText('Open event: Reminder'));
  fireEvent.click(await screen.findByText('Edit'));
  expect((await screen.findByLabelText<HTMLTextAreaElement>('Notes')).value).toBe(
    notes.replaceAll('\r', ''),
  );
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'My title' } });
  fireEvent.click(screen.getByText('Save event'));
  expect(await screen.findByText('Changed in Outlook.')).toBeTruthy();
  expect(patch).toHaveBeenCalledWith(
    '/api/admin/calendar/sources/source/events/one',
    { title: 'My title' },
    { headers: { 'If-Match': '"one"' } },
  );
  expect(screen.getByDisplayValue('My title')).toBeTruthy();
  fireEvent.click(screen.getByText('Reload event'));
  expect(await screen.findByDisplayValue('Outlook title')).toBeTruthy();
});

it('requires explicit confirmation before deleting an occurrence', async () => {
  mount();
  const remove = vi.spyOn(apiClient, 'delete').mockResolvedValue(undefined);
  await screen.findByLabelText('Add event');
  fireEvent.click(screen.getByLabelText('Open event: Reminder'));
  fireEvent.click(await screen.findByText('Delete'));
  expect(screen.getByText(/Only this occurrence/)).toBeTruthy();
  expect(remove).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Delete event'));
  await waitFor(() =>
    expect(remove).toHaveBeenCalledWith('/api/admin/calendar/sources/source/events/one', {
      headers: { 'If-Match': '"one"' },
    }),
  );
});
