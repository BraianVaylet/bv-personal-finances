import type { Todo } from '@bv/shared';
import { Todo as TodoModel } from '../db/models';
import { cleanPatch } from '../lib/patch';

// biome-ignore lint/suspicious/noExplicitAny: docs lean de Mongoose
function toTodo(d: any): Todo {
  return {
    id: String(d._id),
    title: d.title,
    notes: d.notes ?? null,
    done: d.done ?? false,
    doneAt: d.doneAt ?? null,
    sort: d.sort ?? 0,
    createdAt: d.createdAt ? new Date(d.createdAt).getTime() : 0,
  };
}

export function createTodoRepo() {
  return {
    /** Orden manual; `createdAt` desempata los que compartan `sort`. */
    async list(): Promise<Todo[]> {
      const docs = await TodoModel.find().sort({ sort: 1, createdAt: 1 }).lean();
      return docs.map(toTodo);
    },
    async findById(id: string): Promise<Todo | null> {
      const d = await TodoModel.findById(id).lean();
      return d ? toTodo(d) : null;
    },
    /** Nuevo pendiente al final de la lista. */
    async create(input: { title: string; notes?: string | null }): Promise<Todo> {
      const last = await TodoModel.findOne().sort({ sort: -1 }).lean();
      const sort = last ? (last.sort ?? 0) + 1 : 0;
      const d = await TodoModel.create({ ...input, sort });
      return toTodo(d);
    },
    async update(id: string, patch: Record<string, unknown>): Promise<Todo | null> {
      const d = await TodoModel.findByIdAndUpdate(id, cleanPatch(patch), { new: true }).lean();
      return d ? toTodo(d) : null;
    },
    async remove(id: string): Promise<boolean> {
      const res = await TodoModel.deleteOne({ _id: id });
      return res.deletedCount === 1;
    },
    /** Reasigna `sort` según la posición en `ids` (una sola ida a Mongo). */
    async reorder(ids: string[]): Promise<void> {
      if (ids.length === 0) return;
      await TodoModel.bulkWrite(
        ids.map((id, sort) => ({ updateOne: { filter: { _id: id }, update: { $set: { sort } } } })),
      );
    },
  };
}

export type TodoRepo = ReturnType<typeof createTodoRepo>;
