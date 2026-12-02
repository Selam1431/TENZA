package com.tenza;

import java.util.Scanner;
import java.util.List;
import java.util.Optional;
import java.util.stream.IntStream;

public class UserInterface {

    private Scanner scanner;
    private Order currentOrder;
    private ReceiptService receiptService;

    // Constructor
    public UserInterface(Scanner scanner,
                         ReceiptService receiptService) {

        this.scanner = scanner;
        this.receiptService = receiptService;
    }

    // ================= HOME SCREEN =================

    public void displayHomeScreen() {

        while (true) {

            System.out.println("\n==============================");
            System.out.println("            TENZA");
            System.out.println("       PIZZA POINT OF SALE");
            System.out.println("==============================");

            System.out.println("1. New Order");
            System.out.println("0. Exit");

            int choice = readInt("Enter choice: ", 0, 1);

            switch (choice) {

                case 1:
                    currentOrder = new Order();
                    displayOrderScreen();
                    break;

                case 0:
                    System.out.println("Thank you for visiting TENZA!");
                    return;
            }
        }
    }

    // ================= ORDER SCREEN =================

    private void displayOrderScreen() {

        while (currentOrder != null) {

            System.out.println("\n========== YOUR ORDER ==========");

            if (currentOrder.isEmpty()) {
                System.out.println("Your order is empty.");
            } else {
                System.out.println(currentOrder.getOrderDetails());
            }

            System.out.println("1. Add Pizza");
            System.out.println("2. Add Drink");
            System.out.println("3. Add Garlic Knots");
            System.out.println("4. Checkout");
            System.out.println("0. Cancel Order");

            int choice = readInt("Enter choice: ", 0, 4);

            switch (choice) {

                case 1:
                    addPizza();
                    break;

                case 2:
                    addDrink();
                    break;

                case 3:
                    addGarlicKnots();
                    break;

                case 4:
                    checkout();
                    break;

                case 0:
                    cancelOrder();
                    break;
            }
        }
    }

    // ================= ADD PIZZA =================

    private void addPizza() {

        System.out.println("\n========== PIZZA MENU ==========");

        System.out.println("1. Build Your Own Pizza");
        System.out.println("2. Signature Pizza");
        System.out.println("0. Go Back");

        int choice = readInt("Enter choice: ", 0, 2);

        if (choice == 0) {
            return;
        }

        if (choice == 2) {
            addSignaturePizza();
            return;
        }

        Pizza.Crust crust = selectCrust();
        Pizza.Size size = selectPizzaSize();

        Pizza pizza = new Pizza(size, crust);

        selectToppings(pizza);
        selectSauces(pizza);
        selectSides(pizza);

        System.out.println("\nStuffed crust?");
        System.out.println("1. Yes");
        System.out.println("0. No");

        int stuffed = readInt("Enter choice: ", 0, 1);

        pizza.setStuffedCrust(stuffed == 1);

        currentOrder.addItem(pizza);

        System.out.println("Pizza added successfully!");
    }

    // ================= SIGNATURE PIZZA =================

    private void addSignaturePizza() {

        System.out.println("\n======= SIGNATURE PIZZAS =======");

        SignaturePizza.Type[] types =
                SignaturePizza.Type.values();

        IntStream.range(0, types.length)
                .forEach(i -> System.out.println(
                        (i + 1) + ". "
                                + types[i].getDisplayName()
                                + " - "
                                + types[i].getDescription()));

        System.out.println("0. Go Back");

        int choice = readInt(
                "Select signature pizza: ",
                0,
                types.length);

        if (choice == 0) {
            return;
        }

        SignaturePizza.Type type = types[choice - 1];

        Pizza.Crust crust = selectCrust();
        Pizza.Size size = selectPizzaSize();

        Pizza pizza = new SignaturePizza(type, size, crust);

        System.out.println("\n" + pizza.getDescription());

        System.out.println("\nCustomize your signature pizza?");
        System.out.println("1. Yes");
        System.out.println("0. No");

        int customize = readInt("Enter choice: ", 0, 1);

        if (customize == 1) {
            selectToppings(pizza);
            selectSauces(pizza);
            selectSides(pizza);
        }

        System.out.println("\nStuffed crust?");
        System.out.println("1. Yes");
        System.out.println("0. No");

        int stuffed = readInt("Enter choice: ", 0, 1);

        pizza.setStuffedCrust(stuffed == 1);

        currentOrder.addItem(pizza);

        System.out.println("Signature pizza added successfully!");
    }

    // ================= PIZZA SIZE =================

    private Pizza.Size selectPizzaSize() {

        System.out.println("\n========== PIZZA SIZE ==========");

        Pizza.Size[] sizes = Pizza.Size.values();

        IntStream.range(0, sizes.length)
                .forEach(i -> System.out.println(
                        (i + 1) + ". "
                                + sizes[i].name()
                                + " (" + sizes[i].getInches()
                                + " inches) - $"
                                + sizes[i].getBasePrice()));

        int choice = readInt(
                "Select size: ", 1, sizes.length);

        return sizes[choice - 1];
    }

    // ================= CRUST =================

    private Pizza.Crust selectCrust() {

        System.out.println("\n========== CRUST TYPE ==========");

        Pizza.Crust[] crusts = Pizza.Crust.values();

        IntStream.range(0, crusts.length)
                .forEach(i -> System.out.println(
                        (i + 1) + ". "
                                + crusts[i].getDisplayName()));

        int choice = readInt(
                "Select crust: ", 1, crusts.length);

        return crusts[choice - 1];
    }

    // ================= TOPPINGS =================

    private void selectToppings(Pizza pizza) {

        String[] meatToppings = {
                "Pepperoni",
                "Sausage",
                "Ham",
                "Bacon",
                "Chicken",
                "Meatball",
                "Seasoned Beef"
        };

        String[] cheeseToppings = {
                "Mozzarella",
                "Parmesan",
                "Ricotta",
                "Goat Cheese",
                "Feta"
        };

        String[] regularToppings = {
                "Onions",
                "Mushrooms",
                "Bell Peppers",
                "Olives",
                "Tomatoes",
                "Spinach",
                "Basil",
                "Pineapple",
                "Anchovies",
                "Red Onions",
                "Rosemary",
                "Berbere"
        };

        while (true) {

            System.out.println("\n========== TOPPINGS ==========");

            System.out.println("1. Add Meat");
            System.out.println("2. Add Cheese");
            System.out.println("3. Add Regular Topping");
            System.out.println("4. Remove Topping");
            System.out.println("5. Change Extra Portion");
            System.out.println("0. Done");

            int choice = readInt("Enter choice: ", 0, 5);

            switch (choice) {

                case 1:
                    addToppingFromMenu(
                            pizza,
                            meatToppings,
                            Topping.Category.MEAT);
                    break;

                case 2:
                    addToppingFromMenu(
                            pizza,
                            cheeseToppings,
                            Topping.Category.CHEESE);
                    break;

                case 3:
                    addToppingFromMenu(
                            pizza,
                            regularToppings,
                            Topping.Category.REGULAR);
                    break;

                case 4:
                    removeToppingFromPizza(pizza);
                    break;

                case 5:
                    changeExtraPortion(pizza);
                    break;

                case 0:
                    return;
            }
        }
    }

    // ================= ADD TOPPING =================

    private void addToppingFromMenu(
            Pizza pizza,
            String[] toppings,
            Topping.Category category) {

        System.out.println("\nAvailable toppings:");

        System.out.println("Regular price: $"
                + category.getPrice(pizza.getSize()));

        System.out.println("Extra portion total: $"
                + category.getPrice(pizza.getSize(), true));

        IntStream.range(0, toppings.length)
                .forEach(i -> System.out.println(
                        (i + 1) + ". " + toppings[i]));

        System.out.println("0. Go Back");

        int choice = readInt(
                "Select topping: ", 0, toppings.length);

        if (choice == 0) {
            return;
        }

        String name = toppings[choice - 1];

        // Lambda expression to detect duplicate toppings
        boolean alreadyAdded = pizza.getToppings()
                .stream()
                .anyMatch(topping ->
                        topping.getName().equalsIgnoreCase(name));

        if (alreadyAdded) {

            System.out.println("Topping already added.");
            System.out.println(
                    "Use Change Extra Portion to customize it.");

            return;
        }

        System.out.println("1. Regular Portion");
        System.out.println("2. Extra Portion");

        int portion = readInt("Select portion: ", 1, 2);

        Topping topping = new Topping(
                name,
                category,
                portion == 2);

        pizza.addTopping(topping);

        System.out.println(name + " added successfully!");
    }

    // ================= REMOVE TOPPING =================

    private void removeToppingFromPizza(Pizza pizza) {

        List<Topping> toppings = pizza.getToppings();

        if (toppings.isEmpty()) {
            System.out.println("No toppings to remove.");
            return;
        }

        IntStream.range(0, toppings.size())
                .forEach(i -> System.out.println(
                        (i + 1) + ". "
                                + toppings.get(i).getName()));

        System.out.println("0. Go Back");

        int choice = readInt(
                "Select topping to remove: ",
                0,
                toppings.size());

        if (choice == 0) {
            return;
        }

        Topping topping = toppings.get(choice - 1);

        pizza.removeTopping(topping);

        System.out.println(
                topping.getName() + " removed successfully!");
    }

    // ================= EXTRA PORTION =================

    private void changeExtraPortion(Pizza pizza) {

        List<Topping> toppings = pizza.getToppings();

        if (toppings.isEmpty()) {
            System.out.println("No toppings to customize.");
            return;
        }

        toppings.forEach(topping ->
                System.out.println(
                        "- " + topping.getName()
                                + (topping.isExtra()
                                ? " (Extra)" : " (Regular)")));

        System.out.print("Enter topping name (0 to go back): ");

        String name = scanner.nextLine().trim();

        if (name.equals("0")) {
            return;
        }

        // Find a topping using filter and findFirst
        Optional<Topping> selectedTopping = toppings.stream()
                .filter(topping ->
                        topping.getName().equalsIgnoreCase(name))
                .findFirst();

        if (selectedTopping.isEmpty()) {
            System.out.println("Topping not found.");
            return;
        }

        System.out.println("1. Regular Portion");
        System.out.println("2. Extra Portion");

        int portion = readInt("Select portion: ", 1, 2);

        // Update the topping using a lambda expression
        selectedTopping.ifPresent(topping -> {
            topping.setExtra(portion == 2);
            System.out.println("Portion updated successfully!");
        });
    }

    // ================= SAUCES =================

    private void selectSauces(Pizza pizza) {

        Pizza.Sauce[] sauces = Pizza.Sauce.values();

        while (true) {

            System.out.println("\n========== SAUCES ==========");

            List<Pizza.Sauce> selectedSauces =
                    pizza.getSauces();

            IntStream.range(0, sauces.length)
                    .forEach(i -> System.out.println(
                            (i + 1) + ". "
                                    + sauces[i].getDisplayName()
                                    + (selectedSauces.contains(sauces[i])
                                    ? " [Selected]" : "")));

            System.out.println("0. Done");

            int choice = readInt(
                    "Select sauce to add or remove: ",
                    0,
                    sauces.length);

            if (choice == 0) {
                return;
            }

            Pizza.Sauce sauce = sauces[choice - 1];

            if (pizza.getSauces().contains(sauce)) {
                pizza.removeSauce(sauce);
                System.out.println("Sauce removed.");
            } else {
                pizza.addSauce(sauce);
                System.out.println("Sauce added.");
            }
        }
    }

    // ================= SIDES =================

    private void selectSides(Pizza pizza) {

        Pizza.Side[] sides = Pizza.Side.values();

        while (true) {

            System.out.println("\n========== SIDES ==========");

            List<Pizza.Side> selectedSides = pizza.getSides();

            IntStream.range(0, sides.length)
                    .forEach(i -> System.out.println(
                            (i + 1) + ". "
                                    + sides[i].getDisplayName()
                                    + (selectedSides.contains(sides[i])
                                    ? " [Selected]" : "")));

            System.out.println("0. Done");

            int choice = readInt(
                    "Select side to add or remove: ",
                    0,
                    sides.length);

            if (choice == 0) {
                return;
            }

            Pizza.Side side = sides[choice - 1];

            if (pizza.getSides().contains(side)) {
                pizza.removeSide(side);
                System.out.println("Side removed.");
            } else {
                pizza.addSide(side);
                System.out.println("Side added.");
            }
        }
    }

    // ================= ADD DRINK =================

    private void addDrink() {

        System.out.println("\n========== DRINK SIZE ==========");

        Drink.Size[] sizes = Drink.Size.values();

        IntStream.range(0, sizes.length)
                .forEach(i -> System.out.println(
                        (i + 1) + ". "
                                + sizes[i].name()
                                + " - $" + sizes[i].getPrice()));

        System.out.println("0. Go Back");

        int sizeChoice = readInt(
                "Select drink size: ", 0, sizes.length);

        if (sizeChoice == 0) {
            return;
        }

        Drink.Size size = sizes[sizeChoice - 1];

        String[] flavors = {
                "Coke",
                "Diet Coke",
                "Sprite",
                "Fanta",
                "Lemonade",
                "Water"
        };

        System.out.println("\n========== DRINK FLAVOR ==========");

        IntStream.range(0, flavors.length)
                .forEach(i -> System.out.println(
                        (i + 1) + ". " + flavors[i]));

        System.out.println("0. Go Back");

        int flavorChoice = readInt(
                "Select flavor: ", 0, flavors.length);

        if (flavorChoice == 0) {
            return;
        }

        String flavor = flavors[flavorChoice - 1];

        Drink drink = new Drink(size, flavor);

        currentOrder.addItem(drink);

        System.out.println("Drink added successfully!");
    }

    // ================= GARLIC KNOTS =================

    private void addGarlicKnots() {

        System.out.println("\n========== GARLIC KNOTS ==========");

        System.out.println("Unit Price: $1.50");
        System.out.println("Enter 0 to go back.");

        int quantity = readInt(
                "Enter quantity: ", 0, Integer.MAX_VALUE);

        if (quantity == 0) {
            return;
        }

        GarlicKnots knots = new GarlicKnots(quantity);

        currentOrder.addItem(knots);

        System.out.println("Garlic knots added successfully!");
    }

    // ================= CHECKOUT =================

    private void checkout() {

        try {

            currentOrder.validateForCheckout();

            System.out.println("\n========== CHECKOUT ==========");

            System.out.println(currentOrder.getOrderDetails());

            System.out.println("1. Confirm Order");
            System.out.println("0. Cancel Order");

            int choice = readInt("Enter choice: ", 0, 1);

            if (choice == 1) {

                receiptService.saveReceipt(currentOrder);

                System.out.println("Receipt saved successfully!");
                System.out.println("Thank you for ordering at TENZA!");

                currentOrder = null;

            } else {

                cancelOrder();
            }

        } catch (IllegalStateException e) {

            System.out.println("Error: " + e.getMessage());
        }
    }

    // ================= CANCEL ORDER =================

    private void cancelOrder() {

        currentOrder.clear();
        currentOrder = null;

        System.out.println("Order canceled successfully.");
    }

    // ================= INPUT VALIDATION =================

    private int readInt(String prompt, int min, int max) {

        while (true) {

            System.out.print(prompt);

            String input = scanner.nextLine().trim();

            try {

                int number = Integer.parseInt(input);

                if (number >= min && number <= max) {
                    return number;
                }

                System.out.println(
                        "Please enter a number between "
                                + min + " and " + max + ".");

            } catch (NumberFormatException e) {

                System.out.println(
                        "Invalid input. Please enter a number.");
            }
        }
    }
}