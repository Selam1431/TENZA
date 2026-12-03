package com.tenza.integration;

import com.tenza.repository.OrderRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Full stack against a real PostgreSQL: Flyway, JPA, checkout, history and receipts. */
@SpringBootTest(properties = "tenza.tax.rate=0.1030")
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class CheckoutIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17");

    @Autowired MockMvc mvc;
    @Autowired OrderRepository orders;

    static final String ORDER = """
            {"pizzas":[{"signatureType":"TSOM_GARDEN","size":"MEDIUM","crust":"WHOLE_WHEAT",
              "toppings":[{"name":"Seasoned Tofu","extra":true},{"name":"Lentils","extra":false},
                          {"name":"Chickpeas","extra":false},{"name":"Spinach","extra":false}],
              "sauces":["OLIVE_OIL"],"sides":[],"stuffedCrust":false}],
             "drinks":[{"size":"LARGE","flavor":"Lemonade"}],
             "garlicKnots":[{"quantity":6}],
             "coffees":[{"cups":2}]}""";

    // Order history and receipts by ID are company-only; these checks run as a signed-in admin.
    static org.springframework.test.web.servlet.request.RequestPostProcessor admin() {
        return user("admin").roles("ADMIN");
    }

    @Test
    void checkoutPersistsTaxAndAppearsInHistoryAndReceipts() throws Exception {
        // 12.00 + 1.50 + 0.60 + 1.50 + 1.50 = 17.10 pizza; 3.00 drink; 9.00 knots; 7.00 coffee
        String body = mvc.perform(post("/api/orders/checkout").contentType(MediaType.APPLICATION_JSON).content(ORDER))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.subtotal").value(36.10))
                .andExpect(jsonPath("$.taxRate").value(0.1030))
                .andExpect(jsonPath("$.taxAmount").value(3.72))
                .andExpect(jsonPath("$.totalPrice").value(39.82))
                .andReturn().getResponse().getContentAsString();
        long id = Long.parseLong(body.replaceAll(".*\"orderId\":(\\d+).*", "$1"));

        mvc.perform(get("/api/orders/" + id).with(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(4))
                .andExpect(jsonPath("$.totalPrice").value(39.82));

        mvc.perform(get("/api/receipts/" + id).with(admin()))
                .andExpect(content().string(containsString("Crust: Whole Wheat")))
                .andExpect(content().string(containsString("Ethiopian Coffee")))
                .andExpect(content().string(containsString("SUBTOTAL: $36.10")))
                .andExpect(content().string(containsString("SALES TAX (10.30%): $3.72")))
                .andExpect(content().string(containsString("TOTAL: $39.82")));

        mvc.perform(get("/api/receipts/" + id + "/download").with(admin()))
                .andExpect(header().string("Content-Disposition", "attachment; filename=\"TENZA-Order-" + id + ".txt\""));
    }

    @Test
    void theSameIdempotencyKeyNeverCreatesTwoOrders() throws Exception {
        long before = orders.count();
        String first = mvc.perform(post("/api/orders/checkout").header("Idempotency-Key", "double-click-01")
                        .contentType(MediaType.APPLICATION_JSON).content(ORDER))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String second = mvc.perform(post("/api/orders/checkout").header("Idempotency-Key", "double-click-01")
                        .contentType(MediaType.APPLICATION_JSON).content(ORDER))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.message").value("Order already placed."))
                .andReturn().getResponse().getContentAsString();

        assertThat(orders.count()).isEqualTo(before + 1);
        assertThat(second.replaceAll(".*\"orderId\":(\\d+).*", "$1"))
                .isEqualTo(first.replaceAll(".*\"orderId\":(\\d+).*", "$1"));
    }

    @Test
    void rejectsInvalidOrdersWithClearMessages() throws Exception {
        mvc.perform(post("/api/orders/checkout").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"pizzas\":[],\"drinks\":[],\"garlicKnots\":[],\"coffees\":[]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Cannot checkout an empty order."));

        mvc.perform(post("/api/orders/calculate").contentType(MediaType.APPLICATION_JSON)
                        .content(ORDER.replace("Lentils", "Unicorn")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Invalid topping: Unicorn"));

        mvc.perform(post("/api/orders/calculate").contentType(MediaType.APPLICATION_JSON)
                        .content(ORDER.replace("WHOLE_WHEAT", "GLUTEN_FREE")))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/orders/calculate").contentType(MediaType.APPLICATION_JSON)
                        .content(ORDER.replace("\"cups\":2", "\"cups\":0")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors['coffees[0].cups']").exists());

        mvc.perform(post("/api/orders/checkout").header("Idempotency-Key", "bad key!")
                        .contentType(MediaType.APPLICATION_JSON).content(ORDER))
                .andExpect(status().isBadRequest());

        mvc.perform(get("/api/orders/999999").with(admin())).andExpect(status().isNotFound());
    }

    @Test
    void menuEndpointServesEverythingTheClientNeeds() throws Exception {
        mvc.perform(get("/api/menu"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.coffee.unitPrice").value(3.50))
                .andExpect(jsonPath("$.tax.rate").value(0.1030))
                .andExpect(jsonPath("$.signatures[1].pricesBySize.MEDIUM").value(16.50))
                .andExpect(jsonPath("$.toppingsBySize.MEDIUM.length()").value(28));
    }
}
