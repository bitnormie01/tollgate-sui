import OpenAI from 'openai';

const DEFAULT_BASE_URL = 'https://api.dgrid.ai/v1';
const DEFAULT_MODEL = 'anthropic/claude-3.5-haiku';

export function createLlmClient(env: NodeJS.ProcessEnv = process.env): OpenAI {
  const apiKey = env.DGRID_API_KEY;
  if (!apiKey) throw new Error('Missing DGRID_API_KEY');
  const baseURL = env.DGRID_BASE_URL ?? DEFAULT_BASE_URL;
  return new OpenAI({ apiKey, baseURL });
}

export function getModel(env: NodeJS.ProcessEnv = process.env): string {
  return env.TOLLGATE_AGENT_MODEL ?? DEFAULT_MODEL;
}
