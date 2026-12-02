package com.tenza.domain;

import java.math.BigDecimal;

public class Drink extends Product {


    private Size size;
    private String flavor;


    public Drink(Size size, String flavor) {
        super("Drink");
        this.size = size;
        this.flavor = flavor;
    }


    public Size getSize() {
        return size;
    }

    public String getFlavor() {
        return flavor;
    }


    @Override
    public BigDecimal getPrice() {
        return size.getPrice();
    }


    @Override
    public String getDescription() {
        return getName() + "\n"
                + "Size: " + size.name() + "\n"
                + "Flavor: " + flavor + "\n"
                + "Price: $" + getPrice();
    }


    public enum Size {

        SMALL("2.00"),
        MEDIUM("2.50"),
        LARGE("3.00");

        private final BigDecimal price;

        Size(String price) {
            this.price = new BigDecimal(price);
        }

        public BigDecimal getPrice() {
            return price;
        }
    }
}