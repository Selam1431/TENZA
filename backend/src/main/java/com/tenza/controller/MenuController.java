package com.tenza.controller;

import com.tenza.dto.CoffeeResponse;
import com.tenza.dto.DrinkSizeResponse;
import com.tenza.dto.MenuResponse;
import com.tenza.dto.GarlicKnotsResponse;
import com.tenza.dto.MenuOptionResponse;

import com.tenza.service.MenuService;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class MenuController {

    private final MenuService menuService;

    // Constructor dependency injection
    public MenuController(MenuService menuService) {
        this.menuService = menuService;
    }

    // Available drink sizes and prices
    @GetMapping("/drinks/sizes")
    public List<DrinkSizeResponse> getDrinkSizes() {
        return menuService.getDrinkSizes();
    }

    // Available drink flavors
    @GetMapping("/drinks/flavors")
    public List<MenuOptionResponse> getDrinkFlavors() {
        return menuService.getDrinkFlavors();
    }

    // Garlic knots information
    @GetMapping("/garlic-knots")
    public GarlicKnotsResponse getGarlicKnots() {
        return menuService.getGarlicKnots();
    }

    @GetMapping("/coffee")
    public CoffeeResponse getCoffee() {
        return menuService.getCoffee();
    }

    // Everything the web app and AI service need, in one request
    @GetMapping("/menu")
    public MenuResponse getFullMenu() {
        return menuService.getFullMenu();
    }
}
