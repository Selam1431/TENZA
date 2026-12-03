package com.tenza.controller;

import com.tenza.dto.GuestReceiptResponse;
import com.tenza.dto.OrderHistoryResponse;
import com.tenza.service.OrderHistoryService;
import com.tenza.service.ReceiptService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;

/**
 * Guest receipts. A customer can open only the order whose private receipt token they hold
 * (returned once by checkout). Order IDs are never accepted here, so changing a number in the URL
 * can't reveal anyone else's order.
 */
@RestController
@RequestMapping("/api/guest/receipts")
public class GuestReceiptController {

    private final OrderHistoryService orderHistoryService;
    private final ReceiptService receiptService;

    public GuestReceiptController(OrderHistoryService orderHistoryService, ReceiptService receiptService) {
        this.orderHistoryService = orderHistoryService;
        this.receiptService = receiptService;
    }

    @GetMapping("/{token}")
    public ResponseEntity<GuestReceiptResponse> receipt(@PathVariable("token") String token) {
        OrderHistoryResponse order = orderHistoryService.getOrderByReceiptToken(token);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new GuestReceiptResponse(order, receiptService.formatReceipt(order)));
    }

    @GetMapping("/{token}/download")
    public ResponseEntity<byte[]> download(@PathVariable("token") String token) {
        OrderHistoryResponse order = orderHistoryService.getOrderByReceiptToken(token);
        String fileName = "TENZA-Order-" + order.orderId() + ".txt";
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"")
                .contentType(new MediaType("text", "plain", StandardCharsets.UTF_8))
                .body(receiptService.formatReceipt(order).getBytes(StandardCharsets.UTF_8));
    }
}
