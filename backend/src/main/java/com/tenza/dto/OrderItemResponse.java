package com.tenza.dto;

import java.math.BigDecimal;

public record OrderItemResponse(

        String name,

        String description,

        BigDecimal price

) {
}