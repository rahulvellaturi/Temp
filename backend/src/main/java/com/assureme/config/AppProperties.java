package com.assureme.config;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("app")
public record AppProperties(
        String frontendUrl, Jwt jwt, RateLimit rateLimit, Mfa mfa, Cloudinary cloudinary) {

    public record Jwt(String secret, Duration expiry) {}

    public record RateLimit(int maxRequests, Duration window) {}

    public record Mfa(String issuer) {}

    public record Cloudinary(String cloudName, String apiKey, String apiSecret) {}
}
