package com.tenza.integration;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Customers see only their own receipt; the company sees everything after signing in.
 * Runs against a real PostgreSQL with a test-only admin password supplied as a property.
 */
@SpringBootTest(properties = {
        "tenza.tax.rate=0.1030",
        "tenza.admin.username=manager",
        "tenza.admin.password=test-only-password-123"})
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class AdminAndReceiptSecurityTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17");

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    final ObjectMapper json = new ObjectMapper();

    static final String ORDER = """
            {"pizzas":[],"drinks":[{"size":"LARGE","flavor":"Lemonade"}],
             "garlicKnots":[{"quantity":6}],"coffees":[{"cups":1}]}""";

    JsonNode checkout() throws Exception {
        String body = mvc.perform(post("/api/orders/checkout").contentType(MediaType.APPLICATION_JSON).content(ORDER))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(body);
    }

    MockHttpSession signIn() throws Exception {
        MvcResult result = mvc.perform(post("/api/admin/login").with(csrf())
                        .param("username", "manager").param("password", "test-only-password-123"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true))
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    @Test
    void anonymousVisitorsCannotReadOrderHistoryReceiptsOrStats() throws Exception {
        long id = checkout().get("orderId").asLong();

        mvc.perform(get("/api/orders")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/orders/" + id)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/receipts/" + id)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/receipts/" + id + "/download")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/stats")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/session"))
                .andExpect(jsonPath("$.authenticated").value(false))
                .andExpect(cookie().exists("XSRF-TOKEN"))
                .andExpect(cookie().httpOnly("XSRF-TOKEN", false));
    }

    @Test
    void aSignedInNonAdminIsStillRefused() throws Exception {
        mvc.perform(get("/api/orders").with(org.springframework.security.test.web.servlet.request
                        .SecurityMockMvcRequestPostProcessors.user("customer").roles("CUSTOMER")))
                .andExpect(status().isForbidden());
    }

    @Test
    void checkoutReturnsAPrivateTokenThatOpensOnlyThatOrdersReceipt() throws Exception {
        JsonNode first = checkout();
        JsonNode second = checkout();
        String token = first.get("receiptToken").asString();
        long firstId = first.get("orderId").asLong();
        long secondId = second.get("orderId").asLong();

        assertThat(token).matches("[A-Za-z0-9_-]{43}");
        assertThat(token).isNotEqualTo(second.get("receiptToken").asString());

        mvc.perform(get("/api/guest/receipts/" + token))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andExpect(jsonPath("$.order.orderId").value(firstId))
                .andExpect(jsonPath("$.order.totalPrice").value(first.get("totalPrice").decimalValue()))
                .andExpect(jsonPath("$.receipt").value(containsString("Order ID: " + firstId)))
                .andExpect(jsonPath("$.receipt").value(not(containsString("Order ID: " + secondId))));

        mvc.perform(get("/api/guest/receipts/" + token + "/download"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "attachment; filename=\"TENZA-Order-" + firstId + ".txt\""))
                .andExpect(content().string(containsString("TOTAL:")));
    }

    @Test
    void guessedOrMalformedTokensAndOrderIdsRevealNothing() throws Exception {
        long id = checkout().get("orderId").asLong();

        mvc.perform(get("/api/guest/receipts/" + id)).andExpect(status().isNotFound());
        mvc.perform(get("/api/guest/receipts/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")).andExpect(status().isNotFound());
        mvc.perform(get("/api/guest/receipts/not-a-token")).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Receipt not found."));
    }

    @Test
    void wrongPasswordsAndMissingCsrfAreRejected() throws Exception {
        mvc.perform(post("/api/admin/login").with(csrf()).param("username", "manager").param("password", "wrong-password"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Incorrect username or password."));

        mvc.perform(post("/api/admin/login").param("username", "manager").param("password", "test-only-password-123"))
                .andExpect(status().isForbidden());
    }

    @Test
    void repeatedFailuresLockTheUsernameTemporarily() throws Exception {
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/admin/login").with(csrf()).param("username", "intruder").param("password", "guess" + i))
                    .andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/api/admin/login").with(csrf()).param("username", "intruder").param("password", "guess5"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void adminSignsInSeesEverythingAndSignsOut() throws Exception {
        JsonNode placed = checkout();
        long id = placed.get("orderId").asLong();
        MockHttpSession session = signIn();

        mvc.perform(get("/api/admin/session").session(session))
                .andExpect(jsonPath("$.authenticated").value(true))
                .andExpect(jsonPath("$.username").value("manager"));
        mvc.perform(get("/api/orders").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].orderId").value(id));
        mvc.perform(get("/api/orders/" + id).session(session)).andExpect(status().isOk());
        mvc.perform(get("/api/receipts/" + id).session(session))
                .andExpect(content().string(containsString("Order ID: " + id)));

        String today = LocalDate.now().toString();
        mvc.perform(get("/api/orders").param("from", today).param("to", today).session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.orderId == " + id + ")]").exists());
        mvc.perform(get("/api/orders").param("from", "2000-01-01").param("to", "2000-01-02").session(session))
                .andExpect(jsonPath("$.length()").value(0));

        mvc.perform(post("/api/admin/logout").with(csrf()).session(session)).andExpect(status().isOk());
        mvc.perform(get("/api/orders").session(session)).andExpect(status().isUnauthorized());
    }

    @Test
    void dashboardStatisticsMatchTheDatabase() throws Exception {
        checkout();
        checkout();
        MockHttpSession session = signIn();

        long count = jdbc.queryForObject("select count(*) from orders", Long.class);
        BigDecimal subtotal = jdbc.queryForObject("select coalesce(sum(subtotal),0) from orders", BigDecimal.class);
        BigDecimal tax = jdbc.queryForObject("select coalesce(sum(tax_amount),0) from orders", BigDecimal.class);
        BigDecimal average = subtotal.divide(BigDecimal.valueOf(count), 2, RoundingMode.HALF_UP);

        String body = mvc.perform(get("/api/admin/stats").session(session))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode stats = json.readTree(body);

        assertThat(stats.get("totalOrders").asLong()).isEqualTo(count);
        assertThat(stats.get("salesExcludingTax").decimalValue()).isEqualByComparingTo(subtotal);
        assertThat(stats.get("taxCollected").decimalValue()).isEqualByComparingTo(tax);
        assertThat(stats.get("averageOrderValue").decimalValue()).isEqualByComparingTo(average);

        long ordersInChart = 0;
        for (JsonNode day : stats.get("salesByDay")) {
            ordersInChart += day.get("orders").asLong();
        }
        assertThat(ordersInChart).isEqualTo(count);

        mvc.perform(get("/api/admin/stats").param("from", "2000-01-01").param("to", "2000-01-01").session(session))
                .andExpect(jsonPath("$.totalOrders").value(0))
                .andExpect(jsonPath("$.averageOrderValue").value(0));
        mvc.perform(get("/api/admin/stats").param("from", "2026-02-01").param("to", "2026-01-01").session(session))
                .andExpect(status().isBadRequest());
    }
}
