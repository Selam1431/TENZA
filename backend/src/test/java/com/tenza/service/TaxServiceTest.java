package com.tenza.service;

import com.tenza.config.TenzaProperties;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class TaxServiceTest {

    static TenzaProperties props(String rate) {
        return new TenzaProperties(
                new TenzaProperties.Tax(new BigDecimal(rate), "Test"),
                new TenzaProperties.CoffeeMenu(new BigDecimal("3.50")),
                new TenzaProperties.Cors(List.of("http://localhost:5173")),
                new TenzaProperties.Ai("http://localhost:8000", Duration.ofSeconds(1), Duration.ofSeconds(1)));
    }

    @ParameterizedTest
    @CsvSource({
            // subtotal, rate, expected tax, expected total
            "32.50, 0.1030, 3.35, 35.85",   // 3.3475 rounds up
            "10.00, 0.1030, 1.03, 11.03",
            "0.05,  0.1030, 0.01, 0.06",    // 0.00515 rounds to a cent
            "15.50, 0.1030, 1.60, 17.10",   // 1.5965
            "23.50, 0.0000, 0.00, 23.50",
            "8.50,  0.0890, 0.76, 9.26"     // 0.7565
    })
    void taxIsSubtotalTimesRateRoundedHalfUp(String subtotal, String rate, String tax, String total) {
        TaxService.TaxBreakdown result = new TaxService(props(rate)).calculate(new BigDecimal(subtotal));
        assertThat(result.taxAmount()).isEqualByComparingTo(tax);
        assertThat(result.total()).isEqualByComparingTo(total);
        assertThat(result.total()).isEqualByComparingTo(result.subtotal().add(result.taxAmount()));
        assertThat(result.taxAmount().scale()).isEqualTo(2);
    }
}
