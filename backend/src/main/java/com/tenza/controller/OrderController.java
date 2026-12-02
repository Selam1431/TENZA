package com.tenza.controller;

import com.tenza.dto.CheckoutResponse;
import com.tenza.dto.OrderRequest;
import com.tenza.dto.OrderResponse;
import com.tenza.dto.OrderHistoryResponse;

import com.tenza.service.OrderService;
import com.tenza.service.CheckoutService;
import com.tenza.service.OrderHistoryService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;
    private final CheckoutService checkoutService;
    private final OrderHistoryService orderHistoryService;

    public OrderController(
            OrderService orderService,
            CheckoutService checkoutService,
            OrderHistoryService orderHistoryService
    ) {
        this.orderService = orderService;
        this.checkoutService = checkoutService;
        this.orderHistoryService = orderHistoryService;
    }

    // Calculate order total
    @PostMapping("/calculate")
    public OrderResponse calculateOrder(
            @Valid @RequestBody OrderRequest request
    ) {
        return orderService.calculateOrder(request);
    }

    // Checkout and save order
    @PostMapping("/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    public CheckoutResponse checkout(
            @Valid @RequestBody OrderRequest request,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey
    ) {
        return checkoutService.checkout(request, idempotencyKey);
    }

    @GetMapping
    public List<OrderHistoryResponse> getAllOrders() {
        return orderHistoryService.getAllOrders();
    }

    // Retrieve a specific order
    @GetMapping("/{id}")
    public OrderHistoryResponse getOrderById(
            @PathVariable("id") Long id
    ) {
        return orderHistoryService.getOrderById(id);
    }
}