package com.tenza.exception;

/** Same answer for a wrong, malformed or old token, so a guess reveals nothing. */
public class ReceiptNotFoundException extends RuntimeException {

    public ReceiptNotFoundException() {
        super("Receipt not found.");
    }
}
