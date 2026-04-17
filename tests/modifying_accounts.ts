import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { ModifyingAccounts } from "../target/types/modifying_accounts";



async function airdropSol(publicKey: anchor.web3.PublicKey, amount: number) {
  let airdropTx = await anchor.getProvider().connection.requestAirdrop(publicKey, amount);
  await confirmTransaction(airdropTx);
}

async function confirmTransaction(tx:string) {
  const latestBlockHash = await anchor.getProvider().connection.getLatestBlockhash();
  await anchor.getProvider().connection.confirmTransaction({
    blockhash: latestBlockHash.blockhash,
    lastValidBlockHeight: latestBlockHash.lastValidBlockHeight,
    signature: tx,
  });
}


describe("modifying_accounts", () => {
  anchor.setProvider(anchor.AnchorProvider.env());

  const program = anchor.workspace.ModifyingAccounts as Program<ModifyingAccounts>;

  it("Is initialized!", async () => {
    const alice  = anchor.web3.Keypair.generate();
    const bob = anchor.web3.Keypair.generate();

    await airdropSol(alice .publicKey, 1e9); // 1 SOL
    await airdropSol(bob .publicKey, 1e9);

    let seeds: Array<Buffer | Uint8Array> = [];
    const [myStorage, _bump] = anchor.web3.PublicKey.findProgramAddressSync(seeds, program.programId);
    // ALICE INITIALIZE ACCOUNT
    await program.methods.initialize().accountsPartial({
      storage: myStorage,
      fren: alice .publicKey // ** THIS MUST BE EXPLICITLY SPECIFIED **
    }).signers([alice ]).rpc();

    // BOB WRITE TO ACCOUNT
    await program.methods.updateValue(new anchor.BN(3)).accountsPartial({
      storage: myStorage,
      fren: bob.publicKey
    }).signers([bob]).rpc();

    let value = await program.account.myStorage.fetch(myStorage);
    console.log(`value stored is ${value.x}`);
  });
});
