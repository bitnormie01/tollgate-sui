import { z } from 'zod';

const NETWORKS = ['testnet', 'mainnet', 'devnet', 'localnet'] as const;
export type SuiNetwork = (typeof NETWORKS)[number];

export interface TollgateConfig {
  network: SuiNetwork;
  rpcUrl: string;
  packageId: string;
  musdCoinType: string;
}

const EnvSchema = z.object({
  SUI_NETWORK: z.enum(NETWORKS).default('testnet'),
  SUI_RPC_URL: z.string().url(),
  TOLLGATE_PACKAGE_ID: z.string().min(3),
  MUSD_COIN_TYPE: z.string().min(3),
});

export function loadConfig(env: NodeJS.ProcessEnv = process.env): TollgateConfig {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    const missing = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
    throw new Error(`Invalid Tollgate config; check env vars: ${missing}`);
  }
  return {
    network: parsed.data.SUI_NETWORK,
    rpcUrl: parsed.data.SUI_RPC_URL,
    packageId: parsed.data.TOLLGATE_PACKAGE_ID,
    musdCoinType: parsed.data.MUSD_COIN_TYPE,
  };
}
