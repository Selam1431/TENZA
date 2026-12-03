package com.tenza.entity;

import jakarta.persistence.OrderBy;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders")
public class OrderEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private LocalDateTime orderDateTime;

    // Subtotal before tax. Orders placed before tax existed were backfilled with their total.
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal subtotal;

    // Tax rate as a fraction (0.1030 = 10.30%), stored so old receipts never change
    @Column(nullable = false, precision = 6, scale = 4)
    private BigDecimal taxRate;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal taxAmount;

    // Final amount charged: subtotal + tax
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalPrice;

    // Client-generated key that makes a repeated checkout submission return the same order
    @Column(length = 64, unique = true)
    private String idempotencyKey;

    // Unguessable token that lets a guest open only their own receipt (null for orders placed before V3)
    @Column(length = 64, unique = true)
    private String receiptToken;

    @OneToMany(
            mappedBy = "order",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    @OrderBy("id ASC") // items always in the order they were rung up, on every screen and receipt
    private List<OrderItemEntity> items = new ArrayList<>();

    protected OrderEntity() {
    }

    public OrderEntity(
            BigDecimal subtotal,
            BigDecimal taxRate,
            BigDecimal taxAmount,
            BigDecimal totalPrice,
            String idempotencyKey
    ) {
        this.orderDateTime = LocalDateTime.now();
        this.subtotal = subtotal;
        this.taxRate = taxRate;
        this.taxAmount = taxAmount;
        this.totalPrice = totalPrice;
        this.idempotencyKey = idempotencyKey;
    }

    public Long getId() {
        return id;
    }

    public LocalDateTime getOrderDateTime() {
        return orderDateTime;
    }

    public BigDecimal getSubtotal() {
        return subtotal;
    }

    public BigDecimal getTaxRate() {
        return taxRate;
    }

    public BigDecimal getTaxAmount() {
        return taxAmount;
    }

    public BigDecimal getTotalPrice() {
        return totalPrice;
    }

    public String getIdempotencyKey() {
        return idempotencyKey;
    }

    public String getReceiptToken() {
        return receiptToken;
    }

    public void setReceiptToken(String receiptToken) {
        this.receiptToken = receiptToken;
    }

    public List<OrderItemEntity> getItems() {
        return new ArrayList<>(items);
    }

    public void addItem(OrderItemEntity item) {
        items.add(item);
        item.setOrder(this);
    }

    public void removeItem(OrderItemEntity item) {
        if (items.remove(item)) {
            item.setOrder(null);
        }
    }
}
