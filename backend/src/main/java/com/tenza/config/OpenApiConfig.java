package com.tenza.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.Contact;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI tenzaOpenAPI() {

        return new OpenAPI()
                .info(new Info()
                        .title("TENZA API")
                        .version("1.0.0")
                        .description(
                                "TENZA Pizza Ordering and AI Nutrition Platform. "
                                        + "Manage menus, customize pizzas, calculate prices, "
                                        + "place orders and generate receipts."
                        )
                        .contact(new Contact()
                                .name("TENZA Development Team")
                        )
                );
    }
}