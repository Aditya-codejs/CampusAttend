import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from './api';

describe('API authentication error handling', () => {
  const originalAdapter = api.defaults.adapter;
  let storage;

  beforeEach(() => {
    const values = new Map();
    storage = {
      getItem: (key) => values.get(key) || null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: (key) => values.delete(key),
    };
    vi.stubGlobal('localStorage', storage);
    storage.setItem('token', 'existing-session-token');
    api.defaults.adapter = async (config) => {
      const error = new Error('Unauthorized');
      error.config = config;
      error.response = {
        status: 401,
        data: { success: false, error: 'Invalid credentials' },
        config,
      };
      throw error;
    };
  });

  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('uses the configured API base URL', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test/api');
    vi.resetModules();

    const { default: configuredApi } = await import('./api');

    expect(configuredApi.defaults.baseURL).toBe('https://api.example.test/api');
  });

  it('preserves the current session when login rejects credentials', async () => {
    await expect(api.post('/auth/login', {
      email: 'admin@example.test',
      password: 'incorrect-password',
    })).rejects.toMatchObject({
      response: { status: 401 },
    });

    expect(storage.getItem('token')).toBe('existing-session-token');
  });
});
