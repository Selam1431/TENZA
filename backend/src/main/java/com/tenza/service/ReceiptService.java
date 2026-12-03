package com.tenza.service;

import com.tenza.dto.OrderHistoryResponse;

import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;

@Service
public class ReceiptService {

    private final OrderHistoryService orderHistoryService;

    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    public ReceiptService(
            OrderHistoryService orderHistoryService
    ) {
        this.orderHistoryService = orderHistoryService;
    }

    public String generateReceipt(Long orderId) {

        return formatReceipt(orderHistoryService.getOrderById(orderId));
    }

    // Receipt text for an order that has already been loaded (used for guest receipts)
    public String formatReceipt(OrderHistoryResponse order) {

        StringBuilder receipt = new StringBuilder();

        receipt.append("================================\n");
        receipt.append("           T E N Z A            \n");
        receipt.append("          PIZZA HOUSE           \n");
        receipt.append("================================\n");

        receipt.append("Order ID: ")
                .append(order.orderId())
                .append("\n");

        receipt.append("Date: ")
                .append(order.orderDateTime().format(DATE_FORMAT))
                .append("\n");

        receipt.append("--------------------------------\n");

        order.items().forEach(item -> {

            receipt.append(item.description())
                    .append("\n");

            receipt.append("--------------------------------\n");
        });

        receipt.append("SUBTOTAL: $")
                .append(order.subtotal().toPlainString())
                .append("\n");
        receipt.append("SALES TAX (")
                .append(formatRate(order.taxRate()))
                .append("): $")
                .append(order.taxAmount().toPlainString())
                .append("\n");
        receipt.append("TOTAL: $")
                .append(order.totalPrice().toPlainString())
                .append("\n");

        receipt.append("================================\n");
        receipt.append("     Thank you for choosing     \n");
        receipt.append("             TENZA!             \n");
        receipt.append("================================\n");

        return receipt.toString();
    }

    // 0.1030 -> "10.30%"
    private String formatRate(java.math.BigDecimal rate) {
        return rate.movePointRight(2)
                .setScale(2, java.math.RoundingMode.HALF_UP)
                .toPlainString() + "%";
    }
}
