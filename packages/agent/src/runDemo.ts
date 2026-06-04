import { pathToFileURL } from 'node:url';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { decodeSuiPrivateKey } from '@mysten/sui/cryptography';
import { loadConfig } from '@tollgate/shared/config';
import { getSuiClient } from '@tollgate/shared/client';
import { createTollgateFetch } from './payAndRetry';
import { createLlmClient, getModel } from './llm';
import { toolDefs, createToolHandlers } from './tools';
import { runAgent } from './agentLoop';
import { AGENT_NAME } from './banner';

export function explorerTxUrl(network: string, digest: string): string {
  return `https://suiscan.xyz/${network}/tx/${digest}`;
}

export function keypairFromEnv(pk: string): Ed25519Keypair {
  const { secretKey } = decodeSuiPrivateKey(pk);
  return Ed25519Keypair.fromSecretKey(secretKey);
}

export async function main(): Promise<void> {
  const cfg = loadConfig();
  const pk = process.env.AGENT_PK;
  if (!pk) throw new Error('Missing AGENT_PK');
  const baseUrl = process.env.TOLLGATE_SERVER_URL ?? 'http://localhost:8402';

  const keypair = keypairFromEnv(pk);
  const suiClient = getSuiClient({ rpcUrl: cfg.rpcUrl });
  console.log(`${AGENT_NAME} @ ${keypair.toSuiAddress()} → ${baseUrl}`);

  const tfetch = createTollgateFetch({
    keypair,
    suiClient,
    packageId: cfg.packageId,
    onPayment: (i) => console.log(`  paid ${i.amount} for ${i.url} → ${explorerTxUrl(cfg.network, i.digest)}`),
  });
  const llm = createLlmClient();
  const handlers = createToolHandlers(tfetch, baseUrl);
  const result = await runAgent({
    llm,
    model: getModel(),
    task: 'Compile a live market report using the available paid tools (crypto price, FX rate, and news).',
    tools: toolDefs,
    handlers,
  });

  console.log('\n=== REPORT ===\n' + result.report);
  console.log(`\nTotal on-chain micropayments: ${result.toolCalls}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  });
}
