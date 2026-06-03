import { describe, it, expect } from 'vitest';
import { createLlmClient, getModel } from './llm';

describe('llm', () => {
  it('points the client at the DGrid gateway by default', () => {
    const client = createLlmClient({ DGRID_API_KEY: 'sk-test' } as NodeJS.ProcessEnv);
    expect(client.baseURL).toBe('https://api.dgrid.ai/v1');
  });

  it('honors a custom base url', () => {
    const client = createLlmClient({
      DGRID_API_KEY: 'sk-test',
      DGRID_BASE_URL: 'https://example.test/v1',
    } as NodeJS.ProcessEnv);
    expect(client.baseURL).toBe('https://example.test/v1');
  });

  it('throws without an api key', () => {
    expect(() => createLlmClient({} as NodeJS.ProcessEnv)).toThrow(/DGRID_API_KEY/);
  });

  it('defaults to the cheapest claude model and honors overrides', () => {
    expect(getModel({} as NodeJS.ProcessEnv)).toBe('anthropic/claude-3.5-haiku');
    expect(getModel({ TOLLGATE_AGENT_MODEL: 'anthropic/claude-3.5-sonnet' } as NodeJS.ProcessEnv)).toBe(
      'anthropic/claude-3.5-sonnet',
    );
  });
});
