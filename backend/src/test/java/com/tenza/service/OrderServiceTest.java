package com.tenza.service;

import com.tenza.dto.*;
import com.tenza.exception.InvalidOrderException;
import com.tenza.domain.Pizza;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class OrderServiceTest {

    private final PizzaService pizzaService = new PizzaService();
    private final TaxService taxService = new TaxService(TaxServiceTest.props("0.1030"));
    private final MenuService menuService = new MenuService(pizzaService, taxService, TaxServiceTest.props("0.1030"));
    private final OrderService orderService = new OrderService(pizzaService, menuService, taxService);

    private static PizzaRequest pizza(String... toppings) {
        return new PizzaRequest(null, Pizza.Size.MEDIUM, Pizza.Crust.REGULAR,
                java.util.Arrays.stream(toppings).map(t -> new ToppingRequest(t, false)).toList(),
                List.of(Pizza.Sauce.MARINARA), List.of(), false);
    }

    @Test
    void calculatesSubtotalTaxAndTotalAcrossEveryProduct() {
        OrderRequest request = new OrderRequest(
                List.of(pizza("Seasoned Beef", "Mozzarella")),
                List.of(new DrinkRequest(com.tenza.domain.Drink.Size.SMALL, "Coke")),
                List.of(new GarlicKnotsRequest(4)),
                List.of(new CoffeeRequest(2)));

        OrderResponse response = orderService.calculateOrder(request);

        // 15.50 + 2.00 + 6.00 + 7.00 = 30.50; tax 3.1415 -> 3.14
        assertThat(response.subtotal()).isEqualByComparingTo("30.50");
        assertThat(response.taxRate()).isEqualByComparingTo("0.1030");
        assertThat(response.taxAmount()).isEqualByComparingTo("3.14");
        assertThat(response.totalPrice()).isEqualByComparingTo("33.64");
        assertThat(response.items()).extracting(OrderItemResponse::name)
                .containsExactly("Custom Pizza", "Drink", "Garlic Knots", "Ethiopian Coffee");
    }

    @Test
    void oldClientsWithoutCoffeeStillWork() {
        OrderResponse response = orderService.calculateOrder(
                new OrderRequest(List.of(pizza()), List.of(), List.of()));
        assertThat(response.subtotal()).isEqualByComparingTo("12.00");
    }

    @Test
    void rejectsToppingsThatAreNotOnTheMenu() {
        assertThatThrownBy(() -> orderService.quotePizza(pizza("Gold Leaf")))
                .isInstanceOf(InvalidOrderException.class).hasMessageContaining("Invalid topping");
    }

    @Test
    void rejectsDuplicateToppings() {
        assertThatThrownBy(() -> orderService.quotePizza(pizza("Lentils", "lentils")))
                .isInstanceOf(InvalidOrderException.class).hasMessageContaining("Duplicate topping");
    }

    @Test
    void rejectsEmptyOrders() {
        assertThatThrownBy(() -> orderService.calculateOrder(new OrderRequest(List.of(), List.of(), List.of(), List.of())))
                .isInstanceOf(InvalidOrderException.class);
    }

    @Test
    void quotesPizzasWithTheServerPriceRegardlessOfClientInput() {
        PizzaQuoteResponse quote = orderService.quotePizza(pizza("Seasoned Tofu", "Chickpeas", "Spinach"));
        assertThat(quote.price()).isEqualByComparingTo("15.00");
        assertThat(quote.description()).contains("Toppings: Seasoned Tofu, Chickpeas, Spinach");
    }

    @Test
    void menuCarriesCoffeeTaxAndSignaturePricesForEverySize() {
        MenuResponse menu = menuService.getFullMenu();
        assertThat(menu.coffee().unitPrice()).isEqualByComparingTo("3.50");
        assertThat(menu.tax().rate()).isEqualByComparingTo("0.1030");
        assertThat(menu.crusts()).extracting(MenuOptionResponse::name).contains("WHOLE_WHEAT");
        assertThat(menu.signatures()).hasSize(2);
        assertThat(menu.signatures().get(1).pricesBySize()).containsKeys("PERSONAL", "MEDIUM", "LARGE");
        assertThat(menu.toppingsBySize().get("LARGE")).extracting(ToppingResponse::name)
                .contains("Seasoned Tofu", "Lentils", "Chickpeas", "Cherry Tomatoes");
    }
}
