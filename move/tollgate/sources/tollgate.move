module tollgate::tollgate {
    use sui::balance::{Self, Balance};
    use sui::coin::{Self, Coin};
    use sui::clock::{Self, Clock};
    use sui::event;

    const EInsufficientPayment: u64 = 0;
    const ENotOwner: u64 = 1;
    const EInsufficientBalance: u64 = 2;

    /// A pay-per-call resource. Generic over the payment coin type `T`.
    public struct MeteredResource<phantom T> has key {
        id: UID,
        owner: address,
        price: u64,
        balance: Balance<T>,
    }

    /// Capability authorizing withdrawal from a specific resource.
    public struct OwnerCap has key, store {
        id: UID,
        resource_id: ID,
    }

    /// Emitted on every successful payment -- the access credential the middleware verifies.
    public struct PaymentReceipt has copy, drop {
        resource_id: ID,
        payer: address,
        amount: u64,
        nonce: vector<u8>,
        timestamp_ms: u64,
    }

    /// Emitted when a resource is registered.
    public struct ResourceRegistered has copy, drop {
        resource_id: ID,
        owner: address,
        price: u64,
    }

    /// Register a metered resource priced at `price` base units of `T`.
    /// Shares the resource and transfers an OwnerCap to the caller.
    public entry fun register_resource<T>(price: u64, ctx: &mut TxContext) {
        let resource = MeteredResource<T> {
            id: object::new(ctx),
            owner: tx_context::sender(ctx),
            price,
            balance: balance::zero<T>(),
        };
        let resource_id = object::id(&resource);
        let cap = OwnerCap { id: object::new(ctx), resource_id };
        event::emit(ResourceRegistered { resource_id, owner: tx_context::sender(ctx), price });
        transfer::share_object(resource);
        transfer::public_transfer(cap, tx_context::sender(ctx));
    }

    /// Pay for one call. Asserts `payment >= price`, credits the resource, emits a receipt.
    public entry fun pay<T>(
        resource: &mut MeteredResource<T>,
        payment: Coin<T>,
        nonce: vector<u8>,
        clock: &Clock,
        ctx: &mut TxContext,
    ) {
        let amount = coin::value(&payment);
        assert!(amount >= resource.price, EInsufficientPayment);
        balance::join(&mut resource.balance, coin::into_balance(payment));
        event::emit(PaymentReceipt {
            resource_id: object::id(resource),
            payer: tx_context::sender(ctx),
            amount,
            nonce,
            timestamp_ms: clock::timestamp_ms(clock),
        });
    }

    /// Withdraw `amount` from the resource. Gated by a matching OwnerCap.
    public entry fun withdraw<T>(
        resource: &mut MeteredResource<T>,
        cap: &OwnerCap,
        amount: u64,
        ctx: &mut TxContext,
    ) {
        assert!(cap.resource_id == object::id(resource), ENotOwner);
        assert!(balance::value(&resource.balance) >= amount, EInsufficientBalance);
        let coin = coin::take(&mut resource.balance, amount, ctx);
        transfer::public_transfer(coin, tx_context::sender(ctx));
    }

    public fun price<T>(resource: &MeteredResource<T>): u64 { resource.price }

    public fun balance_value<T>(resource: &MeteredResource<T>): u64 {
        balance::value(&resource.balance)
    }

    public fun owner<T>(resource: &MeteredResource<T>): address { resource.owner }
}
