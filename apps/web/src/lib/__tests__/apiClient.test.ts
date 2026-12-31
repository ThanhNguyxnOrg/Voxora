import { describe, expect, it } from 'vitest';
import { API_BASE_URL, ApiError, MEDIA_WS_URL } from '../apiClient.js';

describe('apiClient defaults and error handling', () => {
  it('exposes valid default local API and media WebSocket URLs', () => {
    expect(() => new URL(API_BASE_URL)).not.toThrow();
    expect(() => new URL(MEDIA_WS_URL)).not.toThrow();
    expect(MEDIA_WS_URL.startsWith('ws://') || MEDIA_WS_URL.startsWith('wss://')).toBe(true);
  });

  it('preserves HTTP status code on ApiError', () => {
    const err = new ApiError(409, 'Recording cannot be started for an E2EE meeting');
    expect(err.name).toBe('ApiError');
    expect(err.status).toBe(409);
    expect(err.message).toContain('E2EE');
  });
});
