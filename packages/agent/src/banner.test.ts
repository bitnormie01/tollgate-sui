import { describe, it, expect } from 'vitest';
import { AGENT_NAME } from './banner';

describe('agent banner', () => {
  it('names the agent', () => {
    expect(AGENT_NAME).toBe('tollgate-demo-agent');
  });
});
