import { describe, expect, it, vi } from 'vitest';
import { AdminInstagramService } from './admin-instagram.service.js';
import type { AdminInstagramRepository } from './admin-instagram.repository.js';
import type { ReelStorageService } from '../../storage/reel-storage.service.js';
import type { InstagramPostInput } from './admin-instagram.dto.js';

describe('reel image storage', () => {
  it('stores a new image in R2 and persists its key', async () => {
    const repo = { update: vi.fn().mockResolvedValue({}) };
    const storage = { put: vi.fn().mockResolvedValue('reels/new.webp'), delete: vi.fn() };
    const service = new AdminInstagramService(repo as unknown as AdminInstagramRepository, storage as unknown as ReelStorageService);
    const input = { thumbnailData: 'data:image/webp;base64,YWJj' } as InstagramPostInput;
    await service.update('post', input);
    expect(storage.put).toHaveBeenCalledWith(Buffer.from('abc'));
    expect(repo.update).toHaveBeenCalledWith('post', input, 'reels/new.webp');
  });

  it('removes the uploaded object when the database update fails', async () => {
    const repo = { update: vi.fn().mockRejectedValue(new Error('database failure')) };
    const storage = { put: vi.fn().mockResolvedValue('reels/new.webp'), delete: vi.fn().mockResolvedValue(undefined) };
    const service = new AdminInstagramService(repo as unknown as AdminInstagramRepository, storage as unknown as ReelStorageService);
    await expect(service.update('post', { thumbnailData: 'data:image/webp;base64,YWJj' } as InstagramPostInput)).rejects.toThrow('database failure');
    expect(storage.delete).toHaveBeenCalledWith('reels/new.webp');
  });
});
