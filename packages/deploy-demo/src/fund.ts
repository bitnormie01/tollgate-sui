import { pathToFileURL } from 'node:url';
import { Transaction } from '@mysten/sui/transactions';
import { isValidSuiAddress, normalizeSuiAddress } from '@mysten/sui/utils';
import { loadConfig } from '@tollgate/shared/config';
import { getSuiClient } from '@tollgate/shared/client';
import { keypairFromEnv, submitAndWait } from './signer';
import { readDeployment } from './deployment';

// Mirrors the lenient `objectId()`/address handling in @tollgate/shared/ptb: real runs pass valid
// 0x… ids; unit tests use placeholders, which @mysten/sui 2.17 rejects unless normalized to a
// well-formed value.
const TEST_OBJECT_ID = '0x0';
const TEST_ADDRESS = normalizeSuiAddress('0x0');
function objectId(id: string): string {
  return /^0x[0-9a-fA-F]+$/.test(id) ? id : TEST_OBJECT_ID;
}
function address(addr: string): string {
  return isValidSuiAddress(addr) ? addr : TEST_ADDRESS;
}

export function buildMintTx(p: { packageId: string; treasuryCapId: string; amount: string; recipient: string }): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${objectId(p.packageId)}::mock_usd::mint`,
    arguments: [tx.object(objectId(p.treasuryCapId)), tx.pure.u64(BigInt(p.amount)), tx.pure.address(address(p.recipient))],
  });
  return tx;
}

export async function main(): Promise<void> {
  const cfg = loadConfig();
  const pk = process.env.DEPLOYER_PK;
  if (!pk) throw new Error('Missing DEPLOYER_PK');
  const agent = process.env.AGENT_ADDRESS;
  if (!agent) throw new Error('Missing AGENT_ADDRESS');
  const musdAmount = process.env.FUND_MUSD ?? '1000000'; // 1.0 mUSD @ 6 decimals
  const suiAmount = process.env.FUND_SUI_MIST ?? '100000000'; // 0.1 SUI for gas

  const signer = keypairFromEnv(pk);
  const client = getSuiClient({ rpcUrl: cfg.rpcUrl });
  const dep = readDeployment();

  await submitAndWait(client, signer, buildMintTx({ packageId: cfg.packageId, treasuryCapId: dep.treasuryCapId, amount: musdAmount, recipient: agent }));
  console.log(`minted ${musdAmount} mUSD to ${agent}`);

  const gasTx = new Transaction();
  const [gas] = gasTx.splitCoins(gasTx.gas, [gasTx.pure.u64(BigInt(suiAmount))]);
  gasTx.transferObjects([gas], gasTx.pure.address(address(agent)));
  await submitAndWait(client, signer, gasTx);
  console.log(`sent ${suiAmount} MIST SUI gas to ${agent}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e: unknown) => {
    console.error(e);
    process.exitCode = 1;
  });
}
