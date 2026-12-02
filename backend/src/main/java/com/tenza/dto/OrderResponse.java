package com.tenza.dto;

import java.math.BigDecimal;
import java.util.List;

public record OrderResponse(
        List<OrderItemResponse> items,
        BigDecimal subtotal,
        BigDecimal taxRate,
        BigDecimal taxAmount,
        BigDecimal totalPrice
) {
    public OrderResponse {
        items = List.copyOf(items);
    }
}
