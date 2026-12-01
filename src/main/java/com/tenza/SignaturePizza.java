package com.tenza;

public class SignaturePizza extends Pizza {

    private Type type;


    public SignaturePizza(Type type, Size size, Crust crust) {
        super(type.getDisplayName(), size, crust);

        this.type = type;

        initializeToppings();
    }

    // we dont want customers or other classes to accidentally initialize the recipe twice
    private void initializeToppings() {

        switch (type) {

            case TIBS_SUPREME:

                addTopping(new Topping(
                        "Seasoned Beef", Topping.Category.MEAT));

                addTopping(new Topping(
                        "Red Onions", Topping.Category.REGULAR));

                addTopping(new Topping(
                        "Bell Peppers", Topping.Category.REGULAR));

                addTopping(new Topping(
                        "Mozzarella", Topping.Category.CHEESE));

                addTopping(new Topping(
                        "Rosemary", Topping.Category.REGULAR));

                addTopping(new Topping(
                        "Berbere", Topping.Category.REGULAR));

                addSauce(Sauce.MARINARA);

                break;

            case TSOM_GARDEN:

                addTopping(new Topping(
                        "Mushrooms", Topping.Category.REGULAR));

                addTopping(new Topping(
                        "Spinach", Topping.Category.REGULAR));

                addTopping(new Topping(
                        "Onions", Topping.Category.REGULAR));

                addTopping(new Topping(
                        "Bell Peppers", Topping.Category.REGULAR));

                addTopping(new Topping(
                        "Tomatoes", Topping.Category.REGULAR));

                addTopping(new Topping(
                        "Basil", Topping.Category.REGULAR));

                addSauce(Sauce.OLIVE_OIL);

                break;
        }
    }


    public Type getType() {
        return type;
    }


    public enum Type {

        TIBS_SUPREME(
                "Tibs Supreme",
                "Ethiopian-inspired seasoned beef pizza"
        ),

        TSOM_GARDEN(
                "Tsom Garden",
                "Plant-based vegetable pizza"
        );

        private final String displayName;
        private final String description;

        Type(String displayName, String description) {
            this.displayName = displayName;
            this.description = description;
        }

        public String getDisplayName() {
            return displayName;
        }

        public String getDescription() {
            return description;
        }
    }
}