package com.tenza;

import java.math.BigDecimal;

/**
 * Defines a commom contract for all items that can be added to an order.
 * This interface allows different types of items to be processed together
 * without requiring them to inherit from the same abstract class.
 */
public interface OrderItem {
    /**
     * returns the name of the order item.
     * @return the item price
     */
    String getName();

    /**
     * return the price of the order item
     * @return the item price
     */
    BigDecimal getPrice();

    /**
     * return a description of the order item, including its details.
     * @return the item description
     */
    String getDescription();

}
