package com.tenza.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderHistoryResponse(
        Long orderId,
        LocalDateTime orderDateTime,
        List<OrderItemResponse> items,
        BigDecimal subtotal,
        BigDecimal taxRate,
        BigDecimal taxAmount,
        BigDecimal totalPrice
) {
    public OrderHistoryResponse {
        items = List.copyOf(items);
    }
}
