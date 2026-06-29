import type { Group, GroupCreateInput, GroupSelector, GroupUpdateInput } from '@bv/shared';
import { notFound } from '../lib/errors';
import type { GroupRepo } from '../repositories/groupRepo';

/** Normaliza selectores del input (rellena refId/value faltantes con null). */
function normalize(selectors: { type: GroupSelector['type']; refId?: string; value?: string }[]) {
  return selectors.map((s) => ({
    type: s.type,
    refId: s.refId ?? null,
    value: s.value ?? null,
  }));
}

export function createGroupService(groups: GroupRepo) {
  return {
    list: () => groups.list(),
    create: (input: GroupCreateInput): Promise<Group> =>
      groups.create({
        name: input.name,
        emoji: input.emoji,
        selectors: normalize(input.selectors),
      }),
    async update(id: string, patch: GroupUpdateInput): Promise<Group> {
      const updated = await groups.update(id, {
        name: patch.name,
        emoji: patch.emoji,
        selectors: patch.selectors ? normalize(patch.selectors) : undefined,
      });
      if (!updated) throw notFound('Grupo no encontrado.');
      return updated;
    },
    async remove(id: string): Promise<void> {
      if (!(await groups.remove(id))) throw notFound('Grupo no encontrado.');
    },
  };
}

export type GroupService = ReturnType<typeof createGroupService>;
