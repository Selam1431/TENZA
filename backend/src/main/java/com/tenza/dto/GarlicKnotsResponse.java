package com.tenza.dto;

import java.math.BigDecimal;

public record GarlicKnotsResponse(
        String name,
        BigDecimal unitPrice
) {
}