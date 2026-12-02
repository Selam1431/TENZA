package com.tenza.service;

import com.tenza.config.TenzaProperties;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Sales tax = subtotal × rate; total = subtotal + tax.
 * Amounts are rounded half-up to the cent, the usual retail rounding.
 */
@Service
public class TaxService {

    public static final int CURRENCY_SCALE = 2;
    public static final int RATE_SCALE = 4;

    private final BigDecimal rate;
    private final String jurisdiction;

    public TaxService(TenzaProperties properties) {
        this.rate = properties.tax().rate().setScale(RATE_SCALE, RoundingMode.HALF_UP);
        this.jurisdiction = properties.tax().jurisdiction();
    }

    public BigDecimal getRate() {
        return rate;
    }

    public String getJurisdiction() {
        return jurisdiction;
    }

    public TaxBreakdown calculate(BigDecimal subtotal) {
        BigDecimal cleanSubtotal = subtotal.setScale(CURRENCY_SCALE, RoundingMode.HALF_UP);
        BigDecimal tax = cleanSubtotal.multiply(rate).setScale(CURRENCY_SCALE, RoundingMode.HALF_UP);
        return new TaxBreakdown(cleanSubtotal, rate, tax, cleanSubtotal.add(tax));
    }

    public record TaxBreakdown(BigDecimal subtotal, BigDecimal taxRate, BigDecimal taxAmount, BigDecimal total) {
    }
}
