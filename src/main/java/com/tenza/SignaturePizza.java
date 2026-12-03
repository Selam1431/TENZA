package com.tenza;

/**
 * Represents a signature pizza with predefined ingredients.
 * Extends Pizza to reuse customization, pricing, and description
 * functionality while providing predefined signature recipes.
 */
public class SignaturePizza extends Pizza {

    private Type type;

    /**
     * Creates a signature pizza with the selected type, size,
     * and crust, and initializes its predefined ingredients.
     *
     * @param type the selected signature pizza type
     * @param size the selected pizza size
     * @param crust the selected crust type
     */
    public SignaturePizza(Type type, Size size, Crust crust) {
        super(type.getDisplayName(), size, crust);

        this.type = type;

        initializeToppings();
    }

    /**
     * Initializes the predefined toppings and sauce based
     * on the selected signature pizza type.
     */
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

    /**
     * Returns the selected signature pizza type.
     *
     * @return the signature pizza type
     */
    public Type getType() {
        return type;
    }

    /**
     * Defines the available signature pizza types along with
     * their display names and recipe descriptions.
     */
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

        /**
         * Initializes a signature pizza type with its
         * display name and description.
         *
         * @param displayName the customer-friendly pizza name
         * @param description a short description of the recipe
         */
        Type(String displayName, String description) {
            this.displayName = displayName;
            this.description = description;
        }

        /**
         * Returns the display name of the signature pizza type.
         *
         * @return the signature pizza display name
         */
        public String getDisplayName() {
            return displayName;
        }

        /**
         * Returns the predefined recipe description.
         *
         * @return the signature pizza recipe description
         */
        public String getDescription() {
            return description;
        }
    }
}