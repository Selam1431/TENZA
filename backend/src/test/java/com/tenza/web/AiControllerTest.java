package com.tenza.web;

import com.tenza.ai.AiServiceClient;
import com.tenza.ai.AiSuggestionValidator;
import com.tenza.config.SecurityConfig;
import com.tenza.config.TenzaProperties;
import com.tenza.security.LoginAttemptLimiter;
import com.tenza.controller.AiController;
import com.tenza.exception.AiServiceUnavailableException;
import com.tenza.service.MenuService;
import com.tenza.service.OrderService;
import com.tenza.service.PizzaService;
import com.tenza.service.TaxService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The AI may suggest anything; only real, priced menu items get through. */
@WebMvcTest(AiController.class)
@Import({AiSuggestionValidator.class, OrderService.class, PizzaService.class, MenuService.class, TaxService.class,
        SecurityConfig.class, LoginAttemptLimiter.class})
@EnableConfigurationProperties(TenzaProperties.class)
@TestPropertySource(properties = {
        "tenza.tax.rate=0.1030", "tenza.tax.jurisdiction=Test", "tenza.coffee.price=3.50",
        "tenza.cors.allowed-origins=http://localhost:5173", "tenza.ai.base-url=http://ai",
        "tenza.ai.connect-timeout=1s", "tenza.ai.read-timeout=1s"})
class AiControllerTest {

    @Autowired MockMvc mvc;
    @MockitoBean AiServiceClient client;

    static Map<String, Object> pizza(String... toppings) {
        List<Map<String, Object>> list = new ArrayList<>();
        for (String t : toppings) list.add(Map.of("name", t, "extra", false));
        Map<String, Object> p = new LinkedHashMap<>();
        p.put("signatureType", null);
        p.put("size", "MEDIUM");
        p.put("crust", "WHOLE_WHEAT");
        p.put("toppings", list);
        p.put("sauces", List.of("OLIVE_OIL"));
        p.put("sides", List.of());
        p.put("stuffedCrust", false);
        return p;
    }

    @Test
    void invalidAiSuggestionsAreDroppedAndValidOnesGetTheServerPrice() throws Exception {
        Map<String, Object> aiResponse = new LinkedHashMap<>();
        aiResponse.put("source", "rules");
        aiResponse.put("recommendations", new ArrayList<>(List.of(
                Map.of("title", "Valid", "pizza", pizza("Seasoned Tofu", "Lentils", "Spinach")),
                Map.of("title", "Made-up topping", "pizza", pizza("Dragonfruit Bacon")),
                Map.of("title", "Broken shape", "pizza", Map.of("size", "GIGANTIC")),
                Map.of("title", "No pizza at all"))));
        when(client.post(eq("/v1/recommendations"), any())).thenReturn(aiResponse);

        mvc.perform(post("/api/ai/recommendations").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"goals\":[\"VEGAN\",\"HIGH_PROTEIN\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recommendations.length()").value(1))
                .andExpect(jsonPath("$.recommendations[0].title").value("Valid"))
                .andExpect(jsonPath("$.recommendations[0].quote.price").value(15.00))
                .andExpect(jsonPath("$.rejectedSuggestions").value(3));
    }

    @Test
    void unknownGoalsAreRejectedBeforeReachingTheAi() throws Exception {
        mvc.perform(post("/api/ai/recommendations").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"goals\":[\"MAKE_ME_IMMORTAL\"]}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(client);
    }

    @Test
    void invalidPizzasAreNotSentForNutritionAnalysis() throws Exception {
        String body = new tools.jackson.databind.json.JsonMapper().writeValueAsString(pizza("Unicorn"));
        mvc.perform(post("/api/ai/nutrition").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(client);
    }

    @Test
    void aiOutageBecomesA503AndStatusReportsDown() throws Exception {
        when(client.post(eq("/v1/assistant/chat"), any()))
                .thenThrow(new AiServiceUnavailableException("The nutrition service is unavailable right now", null));
        when(client.get("/health"))
                .thenThrow(new AiServiceUnavailableException("The nutrition service is unavailable right now", null));

        mvc.perform(post("/api/ai/chat").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"Which pizza has the most protein?\"}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message").value("The nutrition service is unavailable right now"));

        mvc.perform(get("/api/ai/status")).andExpect(jsonPath("$.status").value("DOWN"));
    }

    @Test
    void chatQuestionsAreLengthLimited() throws Exception {
        mvc.perform(post("/api/ai/chat").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"" + "a".repeat(801) + "\"}"))
                .andExpect(status().isBadRequest());
    }
}
