package com.tenza.domain;

import java.math.BigDecimal;
public interface OrderItem {
    String getName();
    BigDecimal getPrice();
    String getDescription();

}
