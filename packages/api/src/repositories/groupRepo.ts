import type { Group, GroupSelector } from '@bv/shared';
import { Group as GroupModel } from '../db/models';

// biome-ignore lint/suspicious/noExplicitAny: docs lean de Mongoose
function toGroup(d: any): Group {
  return {
    id: String(d._id),
    name: d.name,
    emoji: d.emoji ?? null,
    selectors: (d.selectors ?? []).map((s: GroupSelector) => ({
      type: s.type,
      refId: s.refId ?? null,
      value: s.value ?? null,
    })),
    sort: d.sort ?? 0,
  };
}

export function createGroupRepo() {
  return {
    async list(): Promise<Group[]> {
      const docs = await GroupModel.find().sort({ sort: 1, name: 1 }).lean();
      return docs.map(toGroup);
    },
    async findById(id: string): Promise<Group | null> {
      const d = await GroupModel.findById(id).lean();
      return d ? toGroup(d) : null;
    },
    async create(input: {
      name: string;
      emoji?: string;
      selectors: GroupSelector[];
    }): Promise<Group> {
      const sort = await GroupModel.countDocuments();
      const d = await GroupModel.create({ ...input, sort });
      return toGroup(d);
    },
    async update(id: string, patch: Record<string, unknown>): Promise<Group | null> {
      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(patch)) if (v !== undefined) clean[k] = v;
      const d = await GroupModel.findByIdAndUpdate(id, clean, { new: true }).lean();
      return d ? toGroup(d) : null;
    },
    async remove(id: string): Promise<boolean> {
      const res = await GroupModel.deleteOne({ _id: id });
      return res.deletedCount === 1;
    },
  };
}

export type GroupRepo = ReturnType<typeof createGroupRepo>;
