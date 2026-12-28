/** @vitest-environment jsdom */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { apiClient, ApiRequestError } from '../../../lib/apiClient.js';
import { TodoWidget } from '../TodoWidget.js';

vi.mock('../../../hooks/useWidgetVisibility.js', () => ({ useWidgetVisibility: () => true }));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

function renderTodos(providerType = 'microsoft') {
  const list = { id: '1', name: 'Home', providerType };
  const item = { id: '2', listId: list.id, title: 'Bread', notes: 'Fresh', priority: 1, completed: 0 };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  vi.spyOn(apiClient, 'get').mockImplementation(path => Promise.resolve(path.endsWith('lists') ? [list] : [{ ...item }]));
  render(
    <QueryClientProvider client={client}>
      <TodoWidget widget={{ id: 'widget', type: 'todo', orderIndex: 0, config: { selectedListIds: [list.id] } }} />
    </QueryClientProvider>,
  );
  return { list, item };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.useRealTimers();
});

it('refreshes the visible widget after a scheduled sync without reloading', async () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  const { item } = renderTodos();
  await screen.findByText('Bread');
  item.title = 'Phone edit';
  await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
  await screen.findByText('Phone edit');
});

it('reverts a refused completion and shows the provider error', async () => {
  let fail!: (reason: unknown) => void;
  vi.spyOn(apiClient, 'put').mockReturnValue(new Promise((_, reject) => { fail = reject; }));
  renderTodos();
  fireEvent.click(await screen.findByRole('button', { name: 'Mark complete' }));
  await screen.findByRole('button', { name: 'Mark incomplete' });
  fail(new ApiRequestError(400, { error: 'BAD_REQUEST', message: 'Check list access.' }));
  await screen.findByRole('button', { name: 'Mark complete' });
  expect(toast.error).toHaveBeenCalledWith('Check list access.');
});

it('preserves an edit draft after rejection and sends only the changed fields', async () => {
  const put = vi.spyOn(apiClient, 'put').mockRejectedValue(new ApiRequestError(400, { error: 'BAD_REQUEST', message: 'Check list access.' }));
  renderTodos();
  fireEvent.click(await screen.findByRole('button', { name: 'Edit task: Bread' }));
  expect(screen.queryByRole('option', { name: 'Medium' })).toBeNull();
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Fruit' } });
  fireEvent.change(screen.getByLabelText('Notes'), { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  await screen.findByText('Check list access.');
  expect(put).toHaveBeenCalledWith('/api/admin/todo/items/2', { title: 'Fruit', notes: null });
  expect(screen.getByDisplayValue('Fruit')).toBeTruthy();
  expect(screen.getByText('Bread')).toBeTruthy();
});

it('requires Microsoft deletion confirmation and keeps the task after refusal', async () => {
  const remove = vi.spyOn(apiClient, 'delete').mockRejectedValue(new ApiRequestError(400, { error: 'BAD_REQUEST', message: 'Check list access.' }));
  renderTodos();
  fireEvent.click(await screen.findByRole('button', { name: 'Delete task: Bread' }));
  expect(remove).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Delete task' }));
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Check list access.'));
  expect(screen.getByText('Bread')).toBeTruthy();
});

it('keeps medium priority available for detailed local creation without also quick-adding', async () => {
  const post = vi.spyOn(apiClient, 'post').mockResolvedValue({});
  renderTodos('local');
  await screen.findByText('Bread');
  fireEvent.change(screen.getByPlaceholderText('Add a task…'), { target: { value: 'Fruit' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add with details to Home' }));
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add task' }));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/api/admin/todo/lists/1/items', { title: 'Fruit', priority: 2 }));
  expect(post).toHaveBeenCalledTimes(1);
});
