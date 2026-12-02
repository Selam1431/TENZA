package com.tenza.domain;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class Order {

    private List<OrderItem> items;
    private LocalDateTime orderDateTime;


    public Order() {
        this.items = new ArrayList<>();
        this.orderDateTime = LocalDateTime.now();
    }


    public void addItem(OrderItem item) {
        items.add(item);
    }

    public void removeItem(OrderItem item) {
        items.remove(item);
    }
    public List<OrderItem> getItems() {
        return new ArrayList<>(items);
    }

    public BigDecimal getTotalPrice() {

        return items.stream()
                .map(item -> item.getPrice())
                .reduce(BigDecimal.ZERO,
                        (total, price) -> total.add(price));
    }

    public String getOrderDetails() {

        StringBuilder details = new StringBuilder();

        details.append("========== TENZA ==========\n");

        details.append("Order Date: ")
                .append(orderDateTime)
                .append("\n");

        details.append("===========================\n");

        items.stream()
                .map(OrderItem::getDescription)
                .forEach(description -> {
                    details.append(description).append("\n");
                    details.append("---------------------------\n");
                });

        details.append("Total: $")
                .append(getTotalPrice().setScale(2))
                .append("\n");

        details.append("===========================\n");

        return details.toString();
    }

    public LocalDateTime getOrderDateTime() {
        return orderDateTime;
    }

    public boolean isEmpty() {
        return items.isEmpty();
    }


    public void validateForCheckout() {

        if (isEmpty()) {
            throw new IllegalStateException(
                    "Cannot checkout an empty order.");
        }

        boolean hasValidItem = items.stream()
                .anyMatch(item ->
                        item instanceof Pizza
                                || item instanceof Drink
                                || item instanceof GarlicKnots
                                || item instanceof Coffee);

        if (!hasValidItem) {
            throw new IllegalStateException(
                    "Order must contain a pizza, drink, garlic knots, or coffee.");
        }
    }
    public void clear() {
        items.clear();
    }
}