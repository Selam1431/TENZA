package com.tenza.dto;

import java.math.BigDecimal;

public record TaxInfoResponse(
        BigDecimal rate,
        String jurisdiction
) {
}
