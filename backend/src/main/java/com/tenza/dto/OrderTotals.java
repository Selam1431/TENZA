package com.tenza.dto;

import java.math.BigDecimal;

/** Aggregates calculated by PostgreSQL for the admin dashboard. */
public record OrderTotals(long orderCount, BigDecimal subtotal, BigDecimal tax, BigDecimal total) {
}
