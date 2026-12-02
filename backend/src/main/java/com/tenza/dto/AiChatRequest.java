package com.tenza.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record AiChatRequest(
        @NotBlank(message = "Ask a question")
        @Size(max = 800, message = "Questions are limited to 800 characters")
        String message,

        // The pizza the customer is looking at, if any
        @Valid PizzaRequest currentPizza,

        @Size(max = 8) List<@Valid ChatTurn> history
) {
    public AiChatRequest {
        history = history == null ? List.of() : history;
    }

    public record ChatTurn(
            @NotBlank @Size(max = 10) String role,
            @NotBlank @Size(max = 2000) String content
    ) {
    }
}
