import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { api, unwrap } from '../../api/client';
import type { Todo, TodoCreate, TodoUpdate } from '../../api/types';
import { useToast } from '../../components/ui/useToast';
import { todayIso } from '../../lib/dates';
import { NO_TODO_DAYS, todoDays, type TodoDays } from './todoDays';

/**
 * Root of every to-do query: `['todos', 'range', from, to]`, `['todos', 'due']`, `['todos', 'open']`
 * and `['todos', 'done']`.
 */
export const TODOS_KEY = ['todos'] as const;

/** To-dos listed on the days `[from, to]` (open ones carry over to today, done ones stay). */
export function useTodos(from: string, to: string) {
  return useQuery({
    queryKey: [...TODOS_KEY, 'range', from, to] as const,
    queryFn: async () =>
      unwrap(await api.GET('/api/v1/todos', { params: { query: { from, to } } })).todos,
  });
}

/** Open to-dos due today or overdue (the pop-up). */
export function useDueTodos() {
  return useQuery({
    queryKey: [...TODOS_KEY, 'due'] as const,
    queryFn: async () => unwrap(await api.GET('/api/v1/todos/due')).todos,
  });
}

/** Every open to-do, whatever its day. */
export function useOpenTodos() {
  return useQuery({
    queryKey: [...TODOS_KEY, 'open'] as const,
    queryFn: async () => unwrap(await api.GET('/api/v1/todos/open')).todos,
  });
}

/** Checked-off to-dos, the most recently done first; fetched only while `enabled`. */
export function useDoneTodos(enabled = true) {
  return useQuery({
    queryKey: [...TODOS_KEY, 'done'] as const,
    queryFn: async () => unwrap(await api.GET('/api/v1/todos/done')).todos,
    enabled,
  });
}

/** Open to-dos per day to mark on the calendar (see {@link todoDays}). */
export function useTodoDays(): TodoDays {
  const { data } = useOpenTodos();
  return useMemo(() => (data ? todoDays(data) : NO_TODO_DAYS), [data]);
}

const refresh = (qc: QueryClient) => qc.invalidateQueries({ queryKey: TODOS_KEY });

type Snapshot = [readonly unknown[], Todo[] | undefined][];

const restore = (qc: QueryClient, snapshot: Snapshot | undefined) => {
  for (const [key, data] of snapshot ?? []) qc.setQueryData(key, data);
};

let tempCounter = 0;

/**
 * `POST /todos`. The new to-do shows at once in every cached list it belongs to (the open list,
 * the due list, the day ranges); the lists are refetched afterwards to pick up server values.
 */
export function useCreateTodo() {
  const qc = useQueryClient();
  return useMutation({
    meta: { protected: true },
    mutationFn: async (body: TodoCreate) => unwrap(await api.POST('/api/v1/todos', { body })),
    onMutate: async (body) => {
      await qc.cancelQueries({ queryKey: TODOS_KEY });
      const snapshot: Snapshot = qc.getQueriesData<Todo[]>({ queryKey: TODOS_KEY });
      const today = todayIso();
      const now = new Date().toISOString();
      const day = body.day ?? today;
      const shownOn = day > today ? day : today;
      const due = body.due_date ?? null;
      tempCounter += 1;
      const temp: Todo = {
        id: `00000000-0000-0000-0001-${String(tempCounter).padStart(12, '0')}`,
        title: body.title,
        day,
        due_date: due,
        done: false,
        completed_on: null,
        done_at: null,
        shown_on: shownOn,
        created_at: now,
        updated_at: now,
      };
      for (const [key, data] of snapshot) {
        if (!data) continue;
        const kind = key[1];
        const listed =
          kind === 'open' ||
          (kind === 'due' && due !== null && due <= today) ||
          (kind === 'range' && shownOn >= String(key[2]) && shownOn <= String(key[3]));
        if (listed) qc.setQueryData<Todo[]>(key, [...data, temp]);
      }
      return { snapshot };
    },
    onError: (_error, _body, context) => restore(qc, context?.snapshot),
    onSettled: () => refresh(qc),
  });
}

export interface UpdateTodoVariables {
  id: string;
  patch: TodoUpdate;
}

/** `PATCH /todos/{id}`. The change is applied to every cached list at once. */
export function useUpdateTodo() {
  const qc = useQueryClient();
  return useMutation({
    meta: { protected: true },
    mutationFn: async ({ id, patch }: UpdateTodoVariables) =>
      unwrap(
        await api.PATCH('/api/v1/todos/{todo_id}', {
          params: { path: { todo_id: id } },
          body: patch,
        }),
      ),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: TODOS_KEY });
      const snapshot = qc.getQueriesData<Todo[]>({ queryKey: TODOS_KEY });
      const changes: Partial<Todo> = {};
      if (patch.title != null) changes.title = patch.title;
      if (patch.due_date !== undefined) changes.due_date = patch.due_date;
      if (patch.done != null) changes.done = patch.done;
      if (Object.keys(changes).length > 0) {
        for (const [key, data] of snapshot) {
          qc.setQueryData<Todo[] | undefined>(
            key,
            data?.map((t) => (t.id === id ? { ...t, ...changes } : t)),
          );
        }
      }
      return { snapshot };
    },
    onError: (_error, _vars, context) => restore(qc, context?.snapshot),
    onSettled: () => refresh(qc),
  });
}

/** Milliseconds the "To-do deleted · Undo" toast stays up. */
export const TODO_UNDO_WINDOW_MS = 8000;

/**
 * `DELETE /todos/{id}`. The to-do leaves every cached list at once and a toast offers Undo for
 * 8 s. The server deletes for good, so Undo adds the to-do again (same title, day and due date),
 * checked off again if it was done.
 */
export function useDeleteTodo() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    meta: { protected: true },
    mutationFn: async (todo: Todo) => {
      unwrap(
        await api.DELETE('/api/v1/todos/{todo_id}', { params: { path: { todo_id: todo.id } } }),
      );
    },
    onMutate: async (todo) => {
      await qc.cancelQueries({ queryKey: TODOS_KEY });
      const snapshot: Snapshot = qc.getQueriesData<Todo[]>({ queryKey: TODOS_KEY });
      for (const [key, data] of snapshot) {
        if (data?.some((t) => t.id === todo.id)) {
          qc.setQueryData<Todo[]>(
            key,
            data.filter((t) => t.id !== todo.id),
          );
        }
      }
      return { snapshot };
    },
    onError: (_error, _todo, context) => restore(qc, context?.snapshot),
    onSuccess: (_data, todo) => {
      toast.show({
        message: `To-do deleted: ${todo.title}`,
        actionLabel: 'Undo',
        durationMs: TODO_UNDO_WINDOW_MS,
        onAction: () => {
          void (async () => {
            try {
              const again = unwrap(
                await api.POST('/api/v1/todos', {
                  body: { title: todo.title, day: todo.day, due_date: todo.due_date },
                }),
              );
              if (todo.done) {
                unwrap(
                  await api.PATCH('/api/v1/todos/{todo_id}', {
                    params: { path: { todo_id: again.id } },
                    body: { done: true },
                  }),
                );
              }
            } catch {
              toast.show({ message: 'Could not bring the to-do back' });
            } finally {
              void refresh(qc);
            }
          })();
        },
      });
    },
    onSettled: () => refresh(qc),
  });
}
