import type { Aquarium, DesignDocument, SceneObject } from '@/types/design';
import { GROUND } from './attaching';
import { duplicateObject, uniqueName } from './objects';
import { moveForCopy, transformTogether } from './together';

const withoutGroup = (o: SceneObject): SceneObject => {
  const next = { ...o };
  delete next.groupId;
  return next;
};

/** Drops groups with fewer than two members, and links to groups that don't exist. */
export function tidyGroups(d: DesignDocument): DesignDocument {
  const members = new Map<string, number>();
  for (const { groupId } of d.objects)
    if (groupId) members.set(groupId, (members.get(groupId) ?? 0) + 1);
  const groups = d.groups.filter((g) => (members.get(g.id) ?? 0) > 1);
  const known = new Set(groups.map((g) => g.id));
  const isStray = (o: SceneObject) => o.groupId !== undefined && !known.has(o.groupId);
  if (groups.length === d.groups.length && !d.objects.some(isStray)) return d;
  return { ...d, groups, objects: d.objects.map((o) => (isStray(o) ? withoutGroup(o) : o)) };
}

/** The object together with everything grouped with it. */
export function withGroup(d: DesignDocument, id: string): string[] {
  const groupId = d.objects.find((o) => o.id === id)?.groupId;
  return groupId ? d.objects.filter((o) => o.groupId === groupId).map((o) => o.id) : [id];
}

/** The group these ids are exactly the members of, if there is one. */
export function groupMatching(d: DesignDocument, ids: string[]) {
  const groupId = d.objects.find((o) => o.id === ids[0])?.groupId;
  if (!groupId) return undefined;
  const members = d.objects.filter((o) => o.groupId === groupId);
  const isSame = members.length === ids.length && members.every((o) => ids.includes(o.id));
  return isSame ? d.groups.find((g) => g.id === groupId) : undefined;
}

/** Makes one group of these objects, taking them out of any group they were in. */
export function groupObjects(d: DesignDocument, ids: string[], name = 'Group'): DesignDocument {
  const chosen = new Set(ids);
  if (d.objects.filter((o) => chosen.has(o.id)).length < 2 || groupMatching(d, ids)) return d;
  const group = { id: crypto.randomUUID(), name: uniqueName(name, d.groups) };
  return tidyGroups({
    ...d,
    groups: [...d.groups, group],
    objects: d.objects.map((o) => (chosen.has(o.id) ? { ...o, groupId: group.id } : o)),
  });
}

/** Breaks up every group that any of these objects belongs to. */
export function ungroupObjects(d: DesignDocument, ids: string[]): DesignDocument {
  const broken = new Set(d.objects.filter((o) => ids.includes(o.id)).map((o) => o.groupId));
  return tidyGroups({ ...d, groups: d.groups.filter((g) => !broken.has(g.id)) });
}

/** Copies objects, keeping their arrangement. A group copied whole becomes a new group. */
export function duplicateObjects(
  d: DesignDocument,
  ids: string[],
): { document: DesignDocument; copies: string[] } {
  const sources = d.objects.filter((o) => ids.includes(o.id));
  const aquarium: Aquarium = d.aquarium;
  if (sources.length === 0) return { document: d, copies: [] };
  if (sources.length === 1) {
    const copy = duplicateObject(sources[0], d.objects, aquarium);
    return { document: { ...d, objects: [...d.objects, copy] }, copies: [copy.id] };
  }
  const groups = [...d.groups];
  const newGroup = new Map<string, string>();
  for (const { id, name } of d.groups) {
    const members = d.objects.filter((o) => o.groupId === id);
    if (!members.every((o) => ids.includes(o.id))) continue;
    const copy = { id: crypto.randomUUID(), name: uniqueName(name.replace(/ \d+$/, ''), groups) };
    groups.push(copy);
    newGroup.set(id, copy.id);
  }
  const move = moveForCopy(sources, d.objects, aquarium);
  const objects = [...d.objects];
  const copyOf = new Map(sources.map((o) => [o.id, crypto.randomUUID()]));
  for (const source of transformTogether(sources, { move }, aquarium) ?? sources) {
    const copy: SceneObject = {
      ...withoutGroup(source),
      id: copyOf.get(source.id)!,
      name: uniqueName(source.name.replace(/ \d+$/, ''), objects),
      locked: false,
      visible: true,
    };
    if (copy.attachedTo && copy.attachedTo !== GROUND) {
      // A plant goes on the copy of its stone, or drops if the stone wasn't copied.
      const host = copyOf.get(copy.attachedTo);
      if (host) copy.attachedTo = host;
      else delete copy.attachedTo;
    }
    const groupId = source.groupId && newGroup.get(source.groupId);
    objects.push(groupId ? { ...copy, groupId } : copy);
  }
  const copies = objects.slice(d.objects.length).map((o) => o.id);
  return { document: { ...d, groups, objects }, copies };
}
