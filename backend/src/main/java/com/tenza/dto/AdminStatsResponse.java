package com.tenza.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record AdminStatsResponse(
        LocalDate from,
        LocalDate to,
        long totalOrders,
        BigDecimal salesExcludingTax,
        BigDecimal taxCollected,
        BigDecimal totalCollected,
        BigDecimal averageOrderValue,
        List<DailySales> salesByDay
) {
    public AdminStatsResponse {
        salesByDay = List.copyOf(salesByDay);
    }

    public record DailySales(LocalDate date, long orders, BigDecimal sales, BigDecimal tax) {
    }
}
