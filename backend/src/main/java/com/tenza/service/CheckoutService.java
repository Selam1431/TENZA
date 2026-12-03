package com.tenza.service;

import com.tenza.dto.CheckoutResponse;
import com.tenza.dto.OrderItemResponse;
import com.tenza.dto.OrderRequest;
import com.tenza.dto.OrderResponse;
import com.tenza.entity.OrderEntity;
import com.tenza.entity.OrderItemEntity;
import com.tenza.exception.InvalidOrderException;
import com.tenza.repository.OrderRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
public class CheckoutService {

    private static final Pattern KEY_PATTERN = Pattern.compile("[A-Za-z0-9_-]{8,64}");

    private final OrderService orderService;
    private final OrderRepository orderRepository;
    private final TransactionTemplate transactionTemplate;

    public CheckoutService(
            OrderService orderService,
            OrderRepository orderRepository,
            TransactionTemplate transactionTemplate
    ) {
        this.orderService = orderService;
        this.orderRepository = orderRepository;
        this.transactionTemplate = transactionTemplate;
    }

    public CheckoutResponse checkout(OrderRequest request) {
        return checkout(request, null);
    }

    /**
     * Prices the order on the server, saves it and returns the receipt data.
     * When the same idempotency key arrives twice (a double click, a retry),
     * the original order is returned instead of creating a second one.
     */
    public CheckoutResponse checkout(OrderRequest request, String idempotencyKey) {
        String key = normalizeKey(idempotencyKey);

        if (key != null) {
            Optional<OrderEntity> existing = orderRepository.findByIdempotencyKey(key);
            if (existing.isPresent()) {
                return toResponse(existing.get(), "Order already placed.");
            }
        }

        OrderResponse calculated = orderService.calculateOrder(request);

        try {
            OrderEntity saved = transactionTemplate.execute(status -> {
                OrderEntity entity = new OrderEntity(
                        calculated.subtotal(),
                        calculated.taxRate(),
                        calculated.taxAmount(),
                        calculated.totalPrice(),
                        key
                );
                entity.setReceiptToken(ReceiptTokens.newToken());
                calculated.items().forEach(item -> entity.addItem(
                        new OrderItemEntity(item.name(), item.description(), item.price())
                ));
                return orderRepository.saveAndFlush(entity);
            });
            return toResponse(saved, "Order placed successfully!");
        } catch (DataIntegrityViolationException race) {
            // Two identical submissions arrived at the same moment; the other one won
            if (key != null) {
                return orderRepository.findByIdempotencyKey(key)
                        .map(order -> toResponse(order, "Order already placed."))
                        .orElseThrow(() -> race);
            }
            throw race;
        }
    }

    private String normalizeKey(String key) {
        if (key == null || key.isBlank()) {
            return null;
        }
        String trimmed = key.trim();
        if (!KEY_PATTERN.matcher(trimmed).matches()) {
            throw new InvalidOrderException(
                    "Idempotency-Key must be 8-64 letters, digits, '-' or '_'");
        }
        return trimmed;
    }

    private CheckoutResponse toResponse(OrderEntity order, String message) {
        List<OrderItemResponse> items = order.getItems().stream()
                .map(item -> new OrderItemResponse(item.getName(), item.getDescription(), item.getPrice()))
                .toList();
        return new CheckoutResponse(
                order.getId(),
                order.getOrderDateTime(),
                items,
                order.getSubtotal(),
                order.getTaxRate(),
                order.getTaxAmount(),
                order.getTotalPrice(),
                message,
                order.getReceiptToken()
        );
    }
}
