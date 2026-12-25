package com.assureme.service;

import com.assureme.config.AppProperties;
import com.assureme.exception.ApiException;
import com.assureme.model.User;
import com.assureme.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Locale;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Reset links carry "userId.expiry.signature". The signature covers the current password hash, so a
 * link works once and stops working as soon as the password changes.
 */
@Slf4j
@Service
@Transactional
public class PasswordResetService {
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final AppProperties props;
    private final boolean logLinks;
    private final Mailer mailer;

    PasswordResetService(UserRepository users, PasswordEncoder passwords, AppProperties props,
            @Value("${app.log-reset-links:false}") boolean logLinks, Mailer mailer) {
        this.mailer = mailer;
        this.users = users;
        this.passwords = passwords;
        this.props = props;
        this.logLinks = logLinks;
    }

    public void request(String email) {
        if (!mailer.enabled() && !logLinks) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Password reset e-mail is not configured");
        }
        users.findByEmail(email.toLowerCase(Locale.ROOT)).filter(User::isActive).ifPresent(user -> {
            String link = props.frontendUrl() + "/reset-password?token="
                    + token(user, Instant.now().plus(Duration.ofMinutes(30)).getEpochSecond());
            if (mailer.enabled()) {
                mailer.send(user.getEmail(), "Reset your AssureMe password", "Use this link within 30 minutes: " + link);
            } else {
                log.info("Password reset link: {}", link);
            }
        });
    }

    public void reset(String token, String password) {
        String[] parts = token.split("\\.");
        User user = parts.length == 3 ? users.findById(parts[0]).orElse(null) : null;
        if (user == null || !parts[1].matches("\\d{1,12}")
                || Long.parseLong(parts[1]) < Instant.now().getEpochSecond()
                || !MessageDigest.isEqual(token.getBytes(StandardCharsets.UTF_8),
                        token(user, Long.parseLong(parts[1])).getBytes(StandardCharsets.UTF_8))) {
            throw ApiException.badRequest("This reset link is invalid or has expired");
        }
        user.setPassword(passwords.encode(password));
    }

    private String token(User user, long expiry) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(props.jwt().secret().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] signature = mac.doFinal(("reset|" + user.getId() + "|" + expiry + "|" + user.getPassword())
                    .getBytes(StandardCharsets.UTF_8));
            return user.getId() + "." + expiry + "." + Base64.getUrlEncoder().withoutPadding().encodeToString(signature);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}
