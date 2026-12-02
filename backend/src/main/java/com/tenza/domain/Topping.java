package com.tenza.domain;


import java.math.BigDecimal;

public class Topping {
    private String name;
    private Category category;
    private boolean extra;

    public Topping(String name, Category category) {
        this(name, category, false);

    }

    public Topping(String name, Category category, boolean extra) {
        this.name = name;
        this.extra = extra;
        this.category = category;
    }

    public String getName() {
        return name;
    }

    public Category getCategory() {
        return category;
    }

    public boolean isExtra() {
        return extra;
    }

    public void setExtra(boolean extra) {
        this.extra = extra;
    }
    public BigDecimal getPrice(Pizza.Size size) {
        return category.getPrice(size, extra);
    }

    // Nested enum
    public enum Category {

        MEAT(
                new String[]{"1.00", "2.00", "3.00"},
                new String[]{"0.50", "1.00", "1.50"}
        ),

        CHEESE(
                new String[]{"0.75", "1.50", "2.25"},
                new String[]{"0.30", "0.60", "0.90"}
        ),

        REGULAR(
                new String[]{"0.00", "0.00", "0.00"},
                new String[]{"0.00", "0.00", "0.00"}
        ),
        // Plant proteins (tofu, lentils, chickpeas) use the cheese price tier
        PLANT_PROTEIN(
                new String[]{"0.75", "1.50", "2.25"},
                new String[]{"0.30", "0.60", "0.90"}
        );

        private final BigDecimal[] regularPrices;
        private final BigDecimal[] extraPrices;

        Category(String[] regular, String[] extra) {

            this.regularPrices = new BigDecimal[regular.length];
            this.extraPrices = new BigDecimal[extra.length];

            for (int i = 0; i < regular.length; i++) {
                this.regularPrices[i] = new BigDecimal(regular[i]);
                this.extraPrices[i] = new BigDecimal(extra[i]);
            }
        }

        public BigDecimal getPrice(Pizza.Size size) {
            return regularPrices[size.ordinal()];
        }

        public BigDecimal getPrice(Pizza.Size size, boolean extra) {

            BigDecimal price = getPrice(size);

            if (extra) {
                price = price.add(extraPrices[size.ordinal()]);
            }

            return price;
        }
    }
}

