import { SuiJsonRpcClient, getJsonRpcFullnodeUrl } from '@mysten/sui/jsonRpc';
import type { SuiNetwork } from './config';

export type SuiClient = SuiJsonRpcClient;

export function defaultRpcUrl(network: SuiNetwork): string {
  return getJsonRpcFullnodeUrl(network);
}

export function getSuiClient(opts: { rpcUrl: string }): SuiClient {
  return new SuiJsonRpcClient({ url: opts.rpcUrl, network: 'testnet' });
}
