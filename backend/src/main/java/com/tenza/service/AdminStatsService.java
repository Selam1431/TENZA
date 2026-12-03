package com.tenza.service;

import com.tenza.dto.AdminStatsResponse;
import com.tenza.dto.OrderTotals;
import com.tenza.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Dashboard numbers, aggregated by PostgreSQL from the saved orders. */
@Service
@Transactional(readOnly = true)
public class AdminStatsService {

    private final OrderRepository orderRepository;

    public AdminStatsService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    public AdminStatsResponse stats(LocalDate from, LocalDate to) {
        DateRange range = DateRange.of(from, to);
        OrderTotals totals = orderRepository.totalsBetween(range.start(), range.endExclusive());

        BigDecimal average = totals.orderCount() == 0
                ? BigDecimal.ZERO.setScale(2)
                : totals.subtotal().divide(BigDecimal.valueOf(totals.orderCount()), 2, RoundingMode.HALF_UP);

        List<AdminStatsResponse.DailySales> days = orderRepository
                .dailyTotalsBetween(range.start(), range.endExclusive())
                .stream()
                .map(row -> new AdminStatsResponse.DailySales(
                        toLocalDate(row[0]),
                        ((Number) row[1]).longValue(),
                        money(row[2]),
                        money(row[3])))
                .toList();

        return new AdminStatsResponse(
                from, to,
                totals.orderCount(),
                totals.subtotal().setScale(2, RoundingMode.HALF_UP),
                totals.tax().setScale(2, RoundingMode.HALF_UP),
                totals.total().setScale(2, RoundingMode.HALF_UP),
                average,
                days);
    }

    private static LocalDate toLocalDate(Object value) {
        if (value instanceof LocalDate date) {
            return date;
        }
        if (value instanceof Date date) {
            return date.toLocalDate();
        }
        return LocalDate.parse(value.toString());
    }

    private static BigDecimal money(Object value) {
        BigDecimal amount = value instanceof BigDecimal d ? d : new BigDecimal(value.toString());
        return amount.setScale(2, RoundingMode.HALF_UP);
    }

    /** Inclusive dates from the dashboard turned into a half-open timestamp range. Missing ends mean "no limit". */
    record DateRange(LocalDateTime start, LocalDateTime endExclusive) {
        private static final LocalDateTime EARLIEST = LocalDateTime.of(1970, 1, 1, 0, 0);
        private static final LocalDateTime LATEST = LocalDateTime.of(9999, 1, 1, 0, 0);

        static DateRange of(LocalDate from, LocalDate to) {
            if (from != null && to != null && to.isBefore(from)) {
                throw new IllegalArgumentException("'to' must be on or after 'from'");
            }
            return new DateRange(
                    from == null ? EARLIEST : from.atStartOfDay(),
                    to == null ? LATEST : to.plusDays(1).atStartOfDay());
        }
    }
}
