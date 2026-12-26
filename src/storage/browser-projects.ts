import { designDocumentSchema, type DesignDocument } from '@/types/design';
import type { LoadResult, ProjectRepository, ProjectSummary, SaveResult } from './projects';

const PREFIX = 'aquascape:project:';
const LEGACY_KEY = 'aquascape-demo-design';
const LEGACY_DONE_KEY = 'aquascape:legacy-imported';

type StoredProject = { updatedAt: string; document: DesignDocument };

function parse(raw: string): StoredProject | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    const { updatedAt, document } = value as Record<string, unknown>;
    const parsed = designDocumentSchema.safeParse(document);
    if (!parsed.success || typeof updatedAt !== 'string') return null;
    return { updatedAt, document: parsed.data };
  } catch {
    return null;
  }
}

/** Designs kept in this browser's localStorage. Nothing leaves the device. */
export function createBrowserProjects(getStorage: () => Storage): ProjectRepository {
  const write = (id: string, document: DesignDocument): SaveResult => {
    try {
      const updatedAt = new Date().toISOString();
      getStorage().setItem(PREFIX + id, JSON.stringify({ updatedAt, document }));
      return { ok: true, updatedAt };
    } catch (error) {
      const full = error instanceof DOMException && error.name === 'QuotaExceededError';
      return { ok: false, reason: full ? 'full' : 'unavailable' };
    }
  };

  /** The first version of the app kept one design under one key. Copy it in once; never delete it. */
  const importLegacy = (storage: Storage) => {
    const raw = storage.getItem(LEGACY_KEY);
    if (!raw || storage.getItem(LEGACY_DONE_KEY)) return;
    const wrapped = parse(`{"updatedAt":"${new Date().toISOString()}","document":${raw}}`);
    if (wrapped && !write('imported-design', wrapped.document).ok) return;
    storage.setItem(LEGACY_DONE_KEY, '1');
  };

  return {
    location: 'this browser',
    async list() {
      const storage = getStorage();
      importLegacy(storage);
      const found: ProjectSummary[] = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (!key?.startsWith(PREFIX)) continue;
        const project = parse(storage.getItem(key) ?? '');
        if (!project) continue;
        const { name, aquarium, objects } = project.document;
        found.push({
          id: key.slice(PREFIX.length),
          name,
          updatedAt: project.updatedAt,
          aquarium: { length: aquarium.length, width: aquarium.width, height: aquarium.height },
          objectCount: objects.length,
        });
      }
      return found.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async load(id): Promise<LoadResult> {
      try {
        const raw = getStorage().getItem(PREFIX + id);
        if (raw === null) return { ok: false, reason: 'missing' };
        const project = parse(raw);
        return project
          ? { ok: true, document: project.document }
          : { ok: false, reason: 'damaged' };
      } catch {
        return { ok: false, reason: 'unavailable' };
      }
    },
    async save(id, document) {
      return write(id, document);
    },
    async remove(id) {
      getStorage().removeItem(PREFIX + id);
    },
  };
}

export const projects = createBrowserProjects(() => window.localStorage);
