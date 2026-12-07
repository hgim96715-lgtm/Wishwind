import type { GrowthWorkspaceRow } from './growth.repository.js';

export function toGrowthWorkspace(row: GrowthWorkspaceRow | null) {
  return row
    ? { data: row.data, revision: row.revision, updatedAt: row.updated_at }
    : { data: null, revision: 0, updatedAt: null };
}
