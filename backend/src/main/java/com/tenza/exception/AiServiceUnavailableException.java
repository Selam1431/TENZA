package com.tenza.exception;

/** Raised when the Python nutrition service cannot be reached or answers with an error. */
public class AiServiceUnavailableException extends RuntimeException {
    public AiServiceUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
