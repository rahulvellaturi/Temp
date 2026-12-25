package com.assureme.service;

import com.assureme.config.AppProperties;
import com.assureme.dto.Requests;
import com.assureme.dto.Views;
import com.assureme.exception.ApiException;
import com.assureme.model.Mfa;
import com.assureme.model.MfaMethod;
import com.assureme.model.User;
import com.assureme.model.UserRole;
import com.assureme.repository.MfaRepository;
import com.assureme.repository.UserRepository;
import com.assureme.security.AuthUser;
import com.assureme.security.Totp;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.WriterException;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.qrcode.QRCodeWriter;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class AuthService {
    private final UserRepository users;
    private final UserService accounts;
    private final MfaRepository mfaSettings;
    private final PasswordEncoder passwords;
    private final JwtEncoder jwt;
    private final AppProperties props;

    /** Self-registration always creates a CLIENT; a role sent by the caller is ignored. */
    public Map<String, Object> register(Requests.Register body) {
        User user = accounts.register(body.email(), body.password(), UserRole.CLIENT, u -> {
            u.setFirstName(body.firstName());
            u.setLastName(body.lastName());
            u.setPhone(body.phone());
            u.setAddress(body.address());
            u.setCity(body.city());
            u.setState(body.state());
            u.setZipCode(body.zipCode());
        });
        return success("User registered successfully", "token", token(user), "user", Views.UserView.of(user));
    }

    public Map<String, Object> login(Requests.Login body) {
        User user = users.findByEmail(body.email().toLowerCase(Locale.ROOT))
                .filter(u -> passwords.matches(body.password(), u.getPassword()))
                .orElseThrow(() -> unauthorized("Invalid email or password"));
        if (!user.isActive()) {
            throw unauthorized("Account is deactivated");
        }
        Mfa mfa = mfaSettings.findByUserId(user.getId()).orElse(null);
        if (mfa != null && mfa.isEnabled()) {
            if (body.mfaToken() == null || body.mfaToken().isBlank()) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "MFA required", Map.of("mfaRequired", true));
            }
            // Fail closed: a method this server cannot check never counts as verified
            if (mfa.getMethod() != MfaMethod.AUTHENTICATOR || mfa.getSecret() == null
                    || !Totp.verify(mfa.getSecret(), body.mfaToken())) {
                throw unauthorized("Invalid MFA token");
            }
        }
        return success("Login successful", "token", token(user), "user", Views.UserView.of(user, mfa));
    }

    public Map<String, Object> current(AuthUser me) {
        return success(null, "user",
                Views.UserView.of(accounts.get(me.id()), mfaSettings.findByUserId(me.id()).orElse(null)));
    }

    public Map<String, Object> changePassword(AuthUser me, Requests.ChangePassword body) {
        User user = accounts.get(me.id());
        if (!passwords.matches(body.currentPassword(), user.getPassword())) {
            throw ApiException.badRequest("Invalid current password");
        }
        user.setPassword(passwords.encode(body.newPassword()));
        return success("Password changed successfully");
    }

    public Map<String, Object> setupMfa(AuthUser me) {
        Mfa mfa = mfaSettings.findByUserId(me.id()).orElse(null);
        if (mfa != null && mfa.isEnabled()) {
            throw new ApiException(HttpStatus.CONFLICT, "MFA is already enabled");
        }
        if (mfa == null) {
            mfa = new Mfa();
            mfa.setUser(users.getReferenceById(me.id()));
        }
        String secret = Totp.newSecret();
        mfa.setSecret(secret);
        mfa.setMethod(MfaMethod.AUTHENTICATOR);
        mfaSettings.save(mfa);
        String issuer = encode(props.mfa().issuer());
        String uri = "otpauth://totp/" + issuer + ":" + encode(me.email()) + "?secret=" + secret
                + "&issuer=" + issuer;
        return success(null, "secret", secret, "qrCode", qrDataUrl(uri), "manualEntryKey", secret);
    }

    public Map<String, Object> verifyMfa(AuthUser me, String code) {
        Mfa mfa = mfaSettings.findByUserId(me.id())
                .filter(m -> m.getSecret() != null)
                .orElseThrow(() -> ApiException.badRequest("MFA not set up"));
        if (!Totp.verify(mfa.getSecret(), code)) {
            throw ApiException.badRequest("Invalid token");
        }
        mfa.setEnabled(true);
        return success("MFA enabled successfully");
    }

    public static Map<String, Object> success(String message, Object... pairs) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("success", true);
        if (message != null) {
            body.put("message", message);
        }
        for (int i = 0; i < pairs.length; i += 2) {
            body.put((String) pairs[i], pairs[i + 1]);
        }
        return body;
    }

    private String token(User user) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .claim("id", user.getId())
                .claim("role", user.getRole().name())
                .issuedAt(now)
                .expiresAt(now.plus(props.jwt().expiry()))
                .build();
        return jwt.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
    }

    private static ApiException unauthorized(String message) {
        return new ApiException(HttpStatus.UNAUTHORIZED, message);
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }

    private static String qrDataUrl(String content) {
        try {
            ByteArrayOutputStream png = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(
                    new QRCodeWriter().encode(content, BarcodeFormat.QR_CODE, 200, 200), "PNG", png);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(png.toByteArray());
        } catch (WriterException | IOException e) {
            throw new IllegalStateException("Could not create the QR code", e);
        }
    }

    public Map<String, Object> mfaStatus(AuthUser me) {
        return success(null, "enabled", mfaSettings.findByUserId(me.id()).map(Mfa::isEnabled).orElse(false));
    }

    /** Turning it off needs a current code, so a borrowed session alone cannot do it. */
    public Map<String, Object> disableMfa(AuthUser me, String code) {
        verifyMfa(me, code);
        mfaSettings.findByUserId(me.id()).ifPresent(mfaSettings::delete);
        return success("Two-factor authentication turned off");
    }
}
