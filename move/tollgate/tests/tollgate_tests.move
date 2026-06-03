#[test_only]
module tollgate::tollgate_tests {
    use sui::coin;
    use sui::clock;
    use sui::test_scenario;
    use tollgate::tollgate::{Self, MeteredResource, OwnerCap};
    use tollgate::mock_usd::MOCK_USD;

    const OWNER: address = @0xA;
    const PAYER: address = @0xB;

    #[test]
    fun test_register_pay_credits_balance() {
        let mut sc = test_scenario::begin(OWNER);
        tollgate::register_resource<MOCK_USD>(1000, test_scenario::ctx(&mut sc));

        test_scenario::next_tx(&mut sc, PAYER);
        let mut resource = test_scenario::take_shared<MeteredResource<MOCK_USD>>(&sc);
        assert!(tollgate::price(&resource) == 1000, 0);
        let coin = coin::mint_for_testing<MOCK_USD>(1500, test_scenario::ctx(&mut sc));
        let clk = clock::create_for_testing(test_scenario::ctx(&mut sc));
        tollgate::pay<MOCK_USD>(&mut resource, coin, b"nonce-1", &clk, test_scenario::ctx(&mut sc));
        assert!(tollgate::balance_value(&resource) == 1500, 1);
        clock::destroy_for_testing(clk);
        test_scenario::return_shared(resource);
        test_scenario::end(sc);
    }

    #[test]
    #[expected_failure(abort_code = tollgate::EInsufficientPayment)]
    fun test_pay_below_price_aborts() {
        let mut sc = test_scenario::begin(OWNER);
        tollgate::register_resource<MOCK_USD>(1000, test_scenario::ctx(&mut sc));
        test_scenario::next_tx(&mut sc, PAYER);
        let mut resource = test_scenario::take_shared<MeteredResource<MOCK_USD>>(&sc);
        let coin = coin::mint_for_testing<MOCK_USD>(999, test_scenario::ctx(&mut sc));
        let clk = clock::create_for_testing(test_scenario::ctx(&mut sc));
        tollgate::pay<MOCK_USD>(&mut resource, coin, b"nonce-2", &clk, test_scenario::ctx(&mut sc));
        clock::destroy_for_testing(clk);
        test_scenario::return_shared(resource);
        test_scenario::end(sc);
    }

    #[test]
    fun test_withdraw_with_cap_moves_funds() {
        let mut sc = test_scenario::begin(OWNER);
        tollgate::register_resource<MOCK_USD>(1000, test_scenario::ctx(&mut sc));
        // pay in
        test_scenario::next_tx(&mut sc, PAYER);
        let mut resource = test_scenario::take_shared<MeteredResource<MOCK_USD>>(&sc);
        let coin = coin::mint_for_testing<MOCK_USD>(1000, test_scenario::ctx(&mut sc));
        let clk = clock::create_for_testing(test_scenario::ctx(&mut sc));
        tollgate::pay<MOCK_USD>(&mut resource, coin, b"nonce-3", &clk, test_scenario::ctx(&mut sc));
        clock::destroy_for_testing(clk);
        test_scenario::return_shared(resource);
        // withdraw as owner (cap holder)
        test_scenario::next_tx(&mut sc, OWNER);
        let mut resource2 = test_scenario::take_shared<MeteredResource<MOCK_USD>>(&sc);
        let cap = test_scenario::take_from_sender<OwnerCap>(&sc);
        tollgate::withdraw<MOCK_USD>(&mut resource2, &cap, 1000, test_scenario::ctx(&mut sc));
        assert!(tollgate::balance_value(&resource2) == 0, 0);
        test_scenario::return_to_sender(&sc, cap);
        test_scenario::return_shared(resource2);
        test_scenario::end(sc);
    }
}
