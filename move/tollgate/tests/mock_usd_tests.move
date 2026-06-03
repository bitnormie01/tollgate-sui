#[test_only]
module tollgate::mock_usd_tests {
    use sui::coin::{Self, Coin, TreasuryCap};
    use sui::test_scenario;
    use tollgate::mock_usd::{Self, MOCK_USD};

    #[test]
    fun test_mint_creates_coin_of_amount() {
        let publisher = @0xA;
        let recipient = @0xB;
        let mut sc = test_scenario::begin(publisher);
        // Initialize the currency via the test-only initializer.
        mock_usd::init_for_testing(test_scenario::ctx(&mut sc));

        test_scenario::next_tx(&mut sc, publisher);
        let mut treasury = test_scenario::take_from_sender<TreasuryCap<MOCK_USD>>(&sc);
        mock_usd::mint(&mut treasury, 5000, recipient, test_scenario::ctx(&mut sc));
        test_scenario::return_to_sender(&sc, treasury);

        test_scenario::next_tx(&mut sc, recipient);
        let coin = test_scenario::take_from_sender<Coin<MOCK_USD>>(&sc);
        assert!(coin::value(&coin) == 5000, 0);
        test_scenario::return_to_sender(&sc, coin);
        test_scenario::end(sc);
    }
}
