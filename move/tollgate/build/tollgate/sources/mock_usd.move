module tollgate::mock_usd {
    use sui::coin::{Self, TreasuryCap};

    /// One-time witness for the demo stablecoin.
    public struct MOCK_USD has drop {}

    fun init(witness: MOCK_USD, ctx: &mut TxContext) {
        let (treasury, metadata) = coin::create_currency(
            witness,
            6,
            b"mUSD",
            b"Tollgate Mock USD",
            b"Test-only stablecoin for the Tollgate demo (testnet, no real value).",
            option::none(),
            ctx,
        );
        transfer::public_freeze_object(metadata);
        transfer::public_transfer(treasury, tx_context::sender(ctx));
    }

    /// Mint `amount` base units to `recipient`. Gated by holding the TreasuryCap.
    public entry fun mint(
        treasury: &mut TreasuryCap<MOCK_USD>,
        amount: u64,
        recipient: address,
        ctx: &mut TxContext,
    ) {
        let coin = coin::mint(treasury, amount, ctx);
        transfer::public_transfer(coin, recipient);
    }

    #[test_only]
    public fun init_for_testing(ctx: &mut TxContext) {
        init(MOCK_USD {}, ctx);
    }
}
