package com.assureme.security;

import com.assureme.config.AppProperties;
import com.assureme.model.User;
import com.assureme.repository.UserRepository;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpMethod;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

@Configuration
public class SecurityConfig {

    private static final Set<String> PUBLIC_AUTH = Set.of(
            "/api/auth/register", "/api/auth/login", "/api/auth/forgot-password", "/api/auth/reset-password");

    private static final String[] STAFF = {"ADMIN", "SUPER_ADMIN", "CLAIMS_ADJUSTER",
            "BILLING_SPECIALIST", "AGENT", "UNDERWRITER", "CUSTOMER_SUPPORT", "AUDITOR"};

    @Bean
    SecurityFilterChain api(HttpSecurity http, UserRepository users, AppProperties props) throws Exception {
        return http
                // Stateless API authenticated by bearer token, so there is no cookie to forge
                .csrf(csrf -> csrf.disable())
                .cors(Customizer.withDefaults())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .addFilterAfter(new RateLimitFilter(props.rateLimit()), CorsFilter.class)
                .authorizeHttpRequests(auth -> auth
                        .dispatcherTypeMatchers(jakarta.servlet.DispatcherType.ASYNC).permitAll()
                        .requestMatchers(PUBLIC_AUTH.toArray(String[]::new)).permitAll()
                        .requestMatchers("/health", "/api-docs/**", "/swagger-ui/**", "/v3/api-docs/**", "/error").permitAll()
                        // Staff see only what their job needs; anything not listed is for administrators
                        .requestMatchers("/api/admin/dashboard", "/api/admin/analytics").hasAnyRole(STAFF)
                        .requestMatchers(HttpMethod.GET, "/api/admin/policies").hasAnyRole(STAFF)
                        .requestMatchers(HttpMethod.GET, "/api/admin/users")
                                .hasAnyRole("ADMIN", "SUPER_ADMIN", "AGENT", "CUSTOMER_SUPPORT", "AUDITOR")
                        .requestMatchers(HttpMethod.POST, "/api/admin/policies").hasAnyRole("ADMIN", "SUPER_ADMIN", "AGENT")
                        .requestMatchers(HttpMethod.PUT, "/api/admin/policies/**", "/api/admin/policy-requests/**")
                                .hasAnyRole("ADMIN", "SUPER_ADMIN", "UNDERWRITER")
                        .requestMatchers(HttpMethod.GET, "/api/admin/policy-requests")
                                .hasAnyRole("ADMIN", "SUPER_ADMIN", "UNDERWRITER", "AUDITOR")
                        .requestMatchers(HttpMethod.GET, "/api/admin/claims")
                                .hasAnyRole("ADMIN", "SUPER_ADMIN", "CLAIMS_ADJUSTER", "CUSTOMER_SUPPORT", "AUDITOR")
                        .requestMatchers("/api/admin/claims/**").hasAnyRole("ADMIN", "SUPER_ADMIN", "CLAIMS_ADJUSTER")
                        .requestMatchers(HttpMethod.GET, "/api/admin/audit-logs").hasAnyRole("ADMIN", "SUPER_ADMIN", "AUDITOR")
                        .requestMatchers("/api/admin/**").hasAnyRole("ADMIN", "SUPER_ADMIN")
                        .requestMatchers("/api/policies/**", "/api/claims/**", "/api/payments/**",
                                "/api/documents/**", "/api/messages/**").hasRole("CLIENT")
                        .anyRequest().authenticated())
                .oauth2ResourceServer(oauth -> oauth
                        .bearerTokenResolver(tokenResolver())
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(userConverter(users)))
                        .authenticationEntryPoint((req, res, ex) -> unauthorized(res)))
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((req, res, ex) -> unauthorized(res))
                        .accessDeniedHandler((req, res, ex) -> write(res, 403,
                                "{\"error\":\"Forbidden\",\"message\":\"Insufficient permissions\"}")))
                .build();
    }

    /** Public endpoints ignore any stale token the browser still sends. */
    private static BearerTokenResolver tokenResolver() {
        DefaultBearerTokenResolver standard = new DefaultBearerTokenResolver();
        return (HttpServletRequest request) ->
                PUBLIC_AUTH.contains(request.getRequestURI()) ? null : standard.resolve(request);
    }

    private static Converter<Jwt, AbstractAuthenticationToken> userConverter(UserRepository users) {
        return jwt -> {
            String id = jwt.getClaimAsString("id");
            User user = (id == null ? java.util.Optional.<User>empty() : users.findById(id))
                    .filter(User::isActive)
                    .orElseThrow(() -> new InvalidBearerTokenException("Unknown or deactivated user"));
            // Role comes from the database, so a role change applies immediately
            return UsernamePasswordAuthenticationToken.authenticated(
                    new AuthUser(user.getId(), user.getEmail(), user.getRole()),
                    jwt.getTokenValue(),
                    List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole())));
        };
    }

    private static void unauthorized(HttpServletResponse response) throws IOException {
        write(response, 401, "{\"error\":\"Unauthorized\",\"message\":\"Valid JWT token required\"}");
    }

    private static void write(HttpServletResponse response, int status, String json) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.getWriter().write(json);
    }

    private static SecretKey key(AppProperties props) {
        byte[] secret = props.jwt().secret().getBytes(StandardCharsets.UTF_8);
        if (secret.length < 32) {
            throw new IllegalStateException("JWT_SECRET must be at least 32 characters long");
        }
        return new SecretKeySpec(secret, "HmacSHA256");
    }

    @Bean
    JwtEncoder jwtEncoder(AppProperties props) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(key(props)));
    }

    @Bean
    JwtDecoder jwtDecoder(AppProperties props) {
        return NimbusJwtDecoder.withSecretKey(key(props)).macAlgorithm(MacAlgorithm.HS256).build();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        // Same $2a$ format the previous backend wrote, so existing passwords keep working
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(AppProperties props) {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of(props.frontendUrl()));
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("*"));
        cors.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cors);
        return source;
    }
}
