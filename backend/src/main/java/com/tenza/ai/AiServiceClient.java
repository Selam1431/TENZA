package com.tenza.ai;

import com.tenza.config.TenzaProperties;
import com.tenza.exception.AiServiceUnavailableException;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.http.HttpClient;
import java.util.Map;

/**
 * Thin HTTP client for the FastAPI nutrition service. Every call has a connect
 * and read timeout, and every failure becomes AiServiceUnavailableException (HTTP 503).
 */
@Component
public class AiServiceClient {

    private static final ParameterizedTypeReference<Map<String, Object>> JSON_OBJECT =
            new ParameterizedTypeReference<>() { };

    private final RestClient restClient;

    public AiServiceClient(TenzaProperties properties) {
        HttpClient httpClient = HttpClient.newBuilder()
                // uvicorn does not speak h2c; the JDK client would otherwise try an HTTP/2 upgrade
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(properties.ai().connectTimeout())
                .build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(properties.ai().readTimeout());
        this.restClient = RestClient.builder()
                .baseUrl(properties.ai().baseUrl())
                .requestFactory(factory)
                .build();
    }

    public Map<String, Object> post(String path, Object body) {
        try {
            Map<String, Object> response = restClient.post()
                    .uri(path)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(JSON_OBJECT);
            if (response == null) {
                throw new AiServiceUnavailableException("The nutrition service returned no data", null);
            }
            return response;
        } catch (RestClientException exception) {
            throw new AiServiceUnavailableException("The nutrition service is unavailable right now", exception);
        }
    }

    public Map<String, Object> get(String path) {
        try {
            Map<String, Object> response = restClient.get().uri(path).retrieve().body(JSON_OBJECT);
            return response == null ? Map.of() : response;
        } catch (RestClientException exception) {
            throw new AiServiceUnavailableException("The nutrition service is unavailable right now", exception);
        }
    }
}
