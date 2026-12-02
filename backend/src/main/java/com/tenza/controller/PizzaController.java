package com.tenza.controller;

import com.tenza.domain.Pizza;

import com.tenza.dto.PizzaQuoteResponse;
import com.tenza.dto.PizzaRequest;
import com.tenza.dto.PizzaSizeResponse;
import com.tenza.dto.MenuOptionResponse;
import com.tenza.dto.ToppingResponse;
import com.tenza.dto.SignaturePizzaResponse;

import com.tenza.service.OrderService;
import com.tenza.service.PizzaService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/pizzas")
public class PizzaController {

    private final PizzaService pizzaService;
    private final OrderService orderService;

    public PizzaController(PizzaService pizzaService, OrderService orderService) {
        this.pizzaService = pizzaService;
        this.orderService = orderService;
    }

    // Signature pizzas
    @GetMapping("/signature")
    public List<SignaturePizzaResponse> getSignaturePizzas() {
        return pizzaService.getSignaturePizzas();
    }

    // Pizza sizes
    @GetMapping("/sizes")
    public List<PizzaSizeResponse> getAvailableSizes() {
        return pizzaService.getAvailableSizes();
    }

    // Crust options
    @GetMapping("/crusts")
    public List<MenuOptionResponse> getAvailableCrusts() {
        return pizzaService.getAvailableCrusts();
    }

    // Sauce options
    @GetMapping("/sauces")
    public List<MenuOptionResponse> getAvailableSauces() {
        return pizzaService.getAvailableSauces();
    }

    // Side options
    @GetMapping("/sides")
    public List<MenuOptionResponse> getAvailableSides() {
        return pizzaService.getAvailableSides();
    }

    // Topping options based on pizza size
    @GetMapping("/toppings")
    public List<ToppingResponse> getAvailableToppings(
            @RequestParam("size") Pizza.Size size
    ) {
        return pizzaService.getAvailableToppings(size);
    }

    // Validate one pizza against the menu and return its server-side price
    @PostMapping("/quote")
    public PizzaQuoteResponse quote(@Valid @RequestBody PizzaRequest request) {
        return orderService.quotePizza(request);
    }
}
