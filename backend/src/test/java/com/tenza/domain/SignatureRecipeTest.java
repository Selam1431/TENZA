package com.tenza.domain;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class SignatureRecipeTest {

    @Test
    void tibsSupremeHasItsEthiopianRecipe() {
        SignaturePizza tibs = new SignaturePizza(
                SignaturePizza.Type.TIBS_SUPREME, Pizza.Size.MEDIUM, Pizza.Crust.REGULAR);

        assertThat(tibs.getToppings()).extracting(Topping::getName).containsExactly(
                "Seasoned Beef", "Red Onions", "Bell Peppers", "Mozzarella", "Rosemary", "Berbere");
        assertThat(tibs.getSauces()).containsExactly(Pizza.Sauce.MARINARA);
        // $12.00 base + beef $2.00 + mozzarella $1.50
        assertThat(tibs.getPrice()).isEqualByComparingTo("15.50");
    }

    @Test
    void tsomGardenIsVeganByDefault() {
        SignaturePizza tsom = new SignaturePizza(
                SignaturePizza.Type.TSOM_GARDEN, Pizza.Size.MEDIUM, Pizza.Crust.WHOLE_WHEAT);

        assertThat(tsom.getToppings()).extracting(Topping::getName).containsExactly(
                "Seasoned Tofu", "Lentils", "Chickpeas", "Spinach", "Mushrooms",
                "Red Onions", "Bell Peppers", "Cherry Tomatoes", "Basil");
        // No meat or dairy categories, and an olive oil base instead of a cheese or cream sauce
        assertThat(tsom.getToppings()).extracting(Topping::getCategory)
                .doesNotContain(Topping.Category.MEAT, Topping.Category.CHEESE);
        assertThat(tsom.getSauces()).containsExactly(Pizza.Sauce.OLIVE_OIL);
        assertThat(tsom.isStuffedCrust()).isFalse();
    }

    @Test
    void tsomGardenPricesPlantProteinsAtTheCheeseTier() {
        assertThat(new SignaturePizza(SignaturePizza.Type.TSOM_GARDEN, Pizza.Size.PERSONAL, Pizza.Crust.REGULAR).getPrice())
                .isEqualByComparingTo("10.75");
        assertThat(new SignaturePizza(SignaturePizza.Type.TSOM_GARDEN, Pizza.Size.MEDIUM, Pizza.Crust.REGULAR).getPrice())
                .isEqualByComparingTo("16.50");
        assertThat(new SignaturePizza(SignaturePizza.Type.TSOM_GARDEN, Pizza.Size.LARGE, Pizza.Crust.REGULAR).getPrice())
                .isEqualByComparingTo("23.25");
    }

    @Test
    void wholeWheatCrustAddsNoCharge() {
        Pizza wheat = new Pizza(Pizza.Size.LARGE, Pizza.Crust.WHOLE_WHEAT);
        Pizza regular = new Pizza(Pizza.Size.LARGE, Pizza.Crust.REGULAR);
        assertThat(wheat.getPrice()).isEqualByComparingTo(regular.getPrice());
        assertThat(wheat.getDescription()).contains("Crust: Whole Wheat");
    }

    @Test
    void extraPlantProteinUsesItsExtraPrice() {
        Pizza pizza = new Pizza(Pizza.Size.MEDIUM, Pizza.Crust.THIN);
        pizza.addTopping(new Topping("Seasoned Tofu", Topping.Category.PLANT_PROTEIN, true));
        // $12.00 + $1.50 tofu + $0.60 extra
        assertThat(pizza.getPrice()).isEqualByComparingTo("14.10");
    }

    @Test
    void extraMeatAndCheesePricesFollowSize() {
        for (var c : List.of(
                new Object[]{Pizza.Size.PERSONAL, "10.75"},
                new Object[]{Pizza.Size.MEDIUM, "16.50"},
                new Object[]{Pizza.Size.LARGE, "23.25"})) {
            Pizza pizza = new Pizza((Pizza.Size) c[0], Pizza.Crust.REGULAR);
            pizza.addTopping(new Topping("Pepperoni", Topping.Category.MEAT, true));
            pizza.addTopping(new Topping("Feta", Topping.Category.CHEESE, false));
            assertThat(pizza.getPrice()).isEqualByComparingTo(new BigDecimal((String) c[1]));
        }
    }
}
