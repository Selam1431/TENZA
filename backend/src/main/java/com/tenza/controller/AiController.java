package com.tenza.controller;

import com.tenza.ai.AiServiceClient;
import com.tenza.ai.AiSuggestionValidator;
import com.tenza.dto.AiChatRequest;
import com.tenza.dto.AiRecommendationRequest;
import com.tenza.dto.PizzaQuoteResponse;
import com.tenza.dto.PizzaRequest;
import com.tenza.exception.AiServiceUnavailableException;
import com.tenza.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Gateway to TENZA Intelligence. Spring Boot validates every request, calls the
 * FastAPI service, then re-validates and re-prices every pizza it suggests.
 */
@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiServiceClient client;
    private final AiSuggestionValidator validator;
    private final OrderService orderService;

    public AiController(AiServiceClient client, AiSuggestionValidator validator, OrderService orderService) {
        this.client = client;
        this.validator = validator;
        this.orderService = orderService;
    }

    // Nutrition for one pizza; the pizza must be valid before it is analyzed
    @PostMapping("/nutrition")
    public Map<String, Object> nutrition(@Valid @RequestBody PizzaRequest pizza) {
        PizzaQuoteResponse quote = orderService.quotePizza(pizza);
        Map<String, Object> result = new LinkedHashMap<>(client.post("/v1/nutrition/analyze", Map.of("pizza", pizza)));
        result.put("quote", quote);
        return result;
    }

    @PostMapping("/recommendations")
    public Map<String, Object> recommendations(@Valid @RequestBody AiRecommendationRequest request) {
        Map<String, Object> result = new LinkedHashMap<>(client.post("/v1/recommendations", request));
        result.put("rejectedSuggestions", validator.filterSuggestions(result, "recommendations"));
        return result;
    }

    @PostMapping("/chat")
    public Map<String, Object> chat(@Valid @RequestBody AiChatRequest request) {
        Map<String, Object> result = new LinkedHashMap<>(client.post("/v1/assistant/chat", request));
        result.put("rejectedSuggestions", validator.filterSuggestions(result, "suggestions"));
        return result;
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        try {
            Map<String, Object> health = new LinkedHashMap<>(client.get("/health"));
            health.putIfAbsent("status", "UP");
            return health;
        } catch (AiServiceUnavailableException exception) {
            return Map.of("status", "DOWN", "message", exception.getMessage());
        }
    }
}
