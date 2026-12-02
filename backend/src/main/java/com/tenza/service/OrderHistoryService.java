package com.tenza.service;

import com.tenza.dto.OrderHistoryResponse;
import com.tenza.dto.OrderItemResponse;

import com.tenza.entity.OrderEntity;

import com.tenza.exception.OrderNotFoundException;
import com.tenza.repository.OrderRepository;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class OrderHistoryService {

    private final OrderRepository orderRepository;

    public OrderHistoryService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    // Retrieve all saved orders
    public List<OrderHistoryResponse> getAllOrders() {

        return orderRepository
                .findAll(Sort.by(Sort.Direction.DESC, "id"))
                .stream()
                .map(this::toOrderHistoryResponse)
                .toList();
    }

    // Retrieve a specific order by ID
    public OrderHistoryResponse getOrderById(Long orderId) {

        OrderEntity order = orderRepository
                .findById(orderId)
                .orElseThrow(() ->
                        new OrderNotFoundException(orderId)
                );

        return toOrderHistoryResponse(order);
    }

    // Convert database entity into response DTO
    private OrderHistoryResponse toOrderHistoryResponse(
            OrderEntity order
    ) {

        List<OrderItemResponse> items = order.getItems()
                .stream()
                .map(item -> new OrderItemResponse(
                        item.getName(),
                        item.getDescription(),
                        item.getPrice()
                ))
                .toList();

        return new OrderHistoryResponse(
                order.getId(),
                order.getOrderDateTime(),
                items,
                order.getSubtotal(),
                order.getTaxRate(),
                order.getTaxAmount(),
                order.getTotalPrice()
        );
    }
}