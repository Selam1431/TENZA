package com.tenza;

import java.math.BigDecimal;

public abstract class  Product implements OrderItem  {
    private String name;

    // we use protected because i want child class to access through super
    protected Product(String name) {
        this.name = name;

    }

    // because every product retrieves its name in exactly the same way
    @Override
    public String getName() {
        return name;
    }
    @Override
    public abstract BigDecimal getPrice();

    @Override
    public abstract String getDescription();

}
