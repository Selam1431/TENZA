package com.tenza.ai;

import com.tenza.dto.PizzaQuoteResponse;
import com.tenza.dto.PizzaRequest;
import com.tenza.exception.InvalidOrderException;
import com.tenza.service.OrderService;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * Nothing the AI suggests reaches a customer unless it is a real menu item.
 * Each suggested pizza is parsed into the same PizzaRequest a customer would send,
 * bean-validated, then built and priced by OrderService. Invalid suggestions are dropped.
 */
@Component
public class AiSuggestionValidator {

    private static final Logger log = LoggerFactory.getLogger(AiSuggestionValidator.class);

    private final JsonMapper jsonMapper;
    private final Validator validator;
    private final OrderService orderService;

    public AiSuggestionValidator(JsonMapper jsonMapper, Validator validator, OrderService orderService) {
        this.jsonMapper = jsonMapper;
        this.validator = validator;
        this.orderService = orderService;
    }

    public Optional<ValidatedPizza> validate(Object pizza) {
        try {
            PizzaRequest request = jsonMapper.convertValue(pizza, PizzaRequest.class);
            Set<ConstraintViolation<PizzaRequest>> violations = validator.validate(request);
            if (!violations.isEmpty()) {
                log.warn("Rejected AI pizza: {}", violations.iterator().next().getMessage());
                return Optional.empty();
            }
            return Optional.of(new ValidatedPizza(request, orderService.quotePizza(request)));
        } catch (InvalidOrderException | IllegalArgumentException | tools.jackson.core.JacksonException e) {
            log.warn("Rejected AI pizza: {}", e.getMessage());
            return Optional.empty();
        }
    }

    /**
     * Keeps only suggestions whose "pizza" is valid and attaches the server price
     * as "quote". Returns how many were rejected.
     */
    @SuppressWarnings("unchecked")
    public int filterSuggestions(Map<String, Object> response, String listKey) {
        Object raw = response.get(listKey);
        if (!(raw instanceof List<?> items)) {
            return 0;
        }
        List<Map<String, Object>> kept = new ArrayList<>();
        int rejected = 0;
        for (Object item : items) {
            if (!(item instanceof Map<?, ?> map)) {
                rejected++;
                continue;
            }
            Map<String, Object> suggestion = new LinkedHashMap<>((Map<String, Object>) map);
            Optional<ValidatedPizza> valid = validate(suggestion.get("pizza"));
            if (valid.isEmpty()) {
                rejected++;
                continue;
            }
            suggestion.put("pizza", valid.get().request());
            suggestion.put("quote", valid.get().quote());
            kept.add(suggestion);
        }
        response.put(listKey, kept);
        return rejected;
    }

    public record ValidatedPizza(PizzaRequest request, PizzaQuoteResponse quote) {
    }
}
