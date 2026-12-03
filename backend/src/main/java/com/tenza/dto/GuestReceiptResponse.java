package com.tenza.dto;

/** One order and its receipt text, returned only to the holder of the order's receipt token. */
public record GuestReceiptResponse(OrderHistoryResponse order, String receipt) {
}
