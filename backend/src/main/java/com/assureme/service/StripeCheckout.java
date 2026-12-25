package com.assureme.service;

import com.assureme.config.AppProperties;
import com.assureme.exception.ApiException;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;

/** Stripe's hosted payment page. Test keys only, so this can never take real money. */
@Component
class StripeCheckout {
    record Session(String policyId, double amount) {}

    private final String key;
    private final String frontendUrl;

    StripeCheckout(AppProperties props, @Value("${app.stripe-secret-key:}") String key) {
        this.key = key.startsWith("sk_test_") ? key : "";
        this.frontendUrl = props.frontendUrl();
    }

    boolean enabled() {
        return !key.isEmpty();
    }

    String start(String userId, String policyId, double amount) {
        require();
        var form = new LinkedMultiValueMap<String, String>();
        form.add("mode", "payment");
        form.add("success_url", frontendUrl + "/client/payments?session_id={CHECKOUT_SESSION_ID}");
        form.add("cancel_url", frontendUrl + "/client/payments");
        form.add("line_items[0][quantity]", "1");
        form.add("line_items[0][price_data][currency]", "usd");
        form.add("line_items[0][price_data][unit_amount]", String.valueOf(Math.round(amount * 100)));
        form.add("line_items[0][price_data][product_data][name]", "Insurance premium");
        form.add("metadata[userId]", userId);
        form.add("metadata[policyId]", policyId);
        Map<?, ?> session = client().post().uri("/checkout/sessions")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form).retrieve().body(Map.class);
        return (String) session.get("url");
    }

    Session paid(String sessionId, String userId) {
        require();
        if (!sessionId.matches("cs_test_[A-Za-z0-9]+")) {
            throw ApiException.badRequest("Unknown checkout");
        }
        Map<?, ?> session = client().get().uri("/checkout/sessions/{id}", sessionId).retrieve().body(Map.class);
        Map<?, ?> metadata = (Map<?, ?>) session.get("metadata");
        if (!"paid".equals(session.get("payment_status")) || !userId.equals(metadata.get("userId"))) {
            throw ApiException.badRequest("This checkout has not been paid");
        }
        return new Session((String) metadata.get("policyId"),
                ((Number) session.get("amount_total")).doubleValue() / 100);
    }

    private void require() {
        if (!enabled()) {
            throw ApiException.badRequest("Stripe is not configured");
        }
    }

    private RestClient client() {
        return RestClient.builder().baseUrl("https://api.stripe.com/v1")
                .defaultHeader("Authorization", "Bearer " + key).build();
    }
}
