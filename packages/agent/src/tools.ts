import type OpenAI from 'openai';
import type { TollgateFetch } from './payAndRetry';

const noArgs = { type: 'object', properties: {}, additionalProperties: false } as const;

export const toolDefs: OpenAI.Chat.Completions.ChatCompletionFunctionTool[] = [
  { type: 'function', function: { name: 'get_crypto_price', description: 'Get the latest SUI price in USD.', parameters: noArgs } },
  { type: 'function', function: { name: 'get_fx_rate', description: 'Get the latest USD/EUR FX rate.', parameters: noArgs } },
  { type: 'function', function: { name: 'get_news_headlines', description: 'Get current market news headlines.', parameters: noArgs } },
];

export type ToolHandler = (args: Record<string, unknown>) => Promise<string>;

export function createToolHandlers(tfetch: TollgateFetch, baseUrl: string): Record<string, ToolHandler> {
  const call = async (path: string): Promise<string> => {
    const res = await tfetch(`${baseUrl}${path}`);
    return res.text();
  };
  return {
    get_crypto_price: () => call('/tools/crypto-price'),
    get_fx_rate: () => call('/tools/fx-rate'),
    get_news_headlines: () => call('/tools/news-headlines'),
  };
}
