package com.tenza.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record CheckoutResponse(
        Long orderId,
        LocalDateTime orderDateTime,
        List<OrderItemResponse> items,
        BigDecimal subtotal,
        BigDecimal taxRate,
        BigDecimal taxAmount,
        BigDecimal totalPrice,
        String message,
        // Private link to this order's receipt; the only way a guest can open it again
        String receiptToken
) {
    public CheckoutResponse {
        items = List.copyOf(items);
    }
}
