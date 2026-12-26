import type { DesignDocument } from '@/types/design';

export type ProjectSummary = {
  id: string;
  name: string;
  updatedAt: string;
  aquarium: Pick<DesignDocument['aquarium'], 'length' | 'width' | 'height'>;
  objectCount: number;
};

export type LoadResult =
  | { ok: true; document: DesignDocument }
  | { ok: false; reason: 'missing' | 'damaged' | 'unavailable' };

export type SaveResult =
  { ok: true; updatedAt: string } | { ok: false; reason: 'full' | 'unavailable' };

/**
 * Where designs are kept. The editor only knows this interface, so a Supabase version can be
 * added beside the browser one without touching the editor.
 */
export interface ProjectRepository {
  /** Shown to the user, so it must say where the data really is. */
  readonly location: string;
  list(): Promise<ProjectSummary[]>;
  load(id: string): Promise<LoadResult>;
  save(id: string, document: DesignDocument): Promise<SaveResult>;
  remove(id: string): Promise<void>;
}
