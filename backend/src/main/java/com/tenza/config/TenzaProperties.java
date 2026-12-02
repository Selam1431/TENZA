package com.tenza.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.List;

/**
 * Business settings that differ per deployment. Every value comes from
 * application.properties, which reads environment variables.
 */
@Validated
@ConfigurationProperties(prefix = "tenza")
public record TenzaProperties(
        @Valid @NotNull Tax tax,
        @Valid @NotNull CoffeeMenu coffee,
        @Valid @NotNull Cors cors,
        @Valid @NotNull Ai ai
) {

    /** Sales tax as a fraction, e.g. 0.1030 for 10.30%. */
    public record Tax(
            @NotNull @DecimalMin("0.0000") @DecimalMax("0.5000") BigDecimal rate,
            @NotNull String jurisdiction
    ) {
    }

    /** Price of one cup of traditional Ethiopian coffee. */
    public record CoffeeMenu(
            @NotNull @DecimalMin("0.00") BigDecimal price
    ) {
    }

    public record Cors(
            @NotEmpty List<String> allowedOrigins
    ) {
    }

    /** Location of the Python FastAPI nutrition service. */
    public record Ai(
            @NotNull String baseUrl,
            @NotNull Duration connectTimeout,
            @NotNull Duration readTimeout
    ) {
    }
}
