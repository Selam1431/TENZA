package com.tenza.controller;

import com.tenza.service.ReceiptService;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/receipts")
public class ReceiptController {

    private final ReceiptService receiptService;

    public ReceiptController(ReceiptService receiptService) {
        this.receiptService = receiptService;
    }

    // View receipt
    @GetMapping("/{id}")
    public ResponseEntity<String> viewReceipt(
            @PathVariable("id") Long id
    ) {

        String receipt = receiptService.generateReceipt(id);

        return ResponseEntity.ok()
                .contentType(new MediaType(
                        "text", "plain", StandardCharsets.UTF_8
                ))
                .body(receipt);
    }

    // Download receipt
    @GetMapping("/{id}/download")
    public ResponseEntity<byte[]> downloadReceipt(
            @PathVariable("id") Long id
    ) {

        String receipt = receiptService.generateReceipt(id);

        String fileName = "TENZA-Order-" + id + ".txt";

        return ResponseEntity.ok()
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + fileName + "\""
                )
                .contentType(new MediaType(
                        "text", "plain", StandardCharsets.UTF_8
                ))
                .body(receipt.getBytes(StandardCharsets.UTF_8));
    }
}