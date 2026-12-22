package com.assureme.web;

import com.assureme.config.AppProperties;
import com.assureme.model.Mfa;
import com.assureme.model.MfaMethod;
import com.assureme.model.User;
import com.assureme.repository.MfaRepository;
import com.assureme.repository.UserRepository;
import com.assureme.security.AuthUser;
import com.assureme.security.Totp;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.WriterException;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.qrcode.QRCodeWriter;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record Register(@NotBlank @Email String email, @NotBlank @Size(min = 8) String password,
            @NotBlank String firstName, @NotBlank String lastName, String phone, String address, String city,
            String state, String zipCode) {}

    public record Login(@NotBlank @Email String email, @NotBlank String password, String mfaToken) {}

    public record ChangePassword(@NotBlank String currentPassword, @NotBlank @Size(min = 8) String newPassword) {}

    public record ForgotPassword(@NotBlank @Email String email) {}

    public record ResetPassword(@NotBlank String token, @NotBlank @Size(min = 8) String password) {}

    public record MfaToken(@NotBlank String token) {}

    private final UserRepository users;
    private final MfaRepository mfaSettings;
    private final PasswordEncoder passwords;
    private final JwtEncoder jwt;
    private final AppProperties props;

    AuthController(UserRepository users, MfaRepository mfaSettings, PasswordEncoder passwords, JwtEncoder jwt,
            AppProperties props) {
        this.users = users;
        this.mfaSettings = mfaSettings;
        this.passwords = passwords;
        this.jwt = jwt;
        this.props = props;
    }

    @PostMapping("/register")
    ResponseEntity<Map<String, Object>> register(@Valid @RequestBody Register body) {
        String email = body.email().toLowerCase(Locale.ROOT);
        if (users.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "User already exists");
        }
        User user = new User();
        user.setEmail(email);
        user.setPassword(passwords.encode(body.password()));
        user.setFirstName(body.firstName());
        user.setLastName(body.lastName());
        user.setPhone(body.phone());
        user.setAddress(body.address());
        user.setCity(body.city());
        user.setState(body.state());
        user.setZipCode(body.zipCode());
        // Self-registration always creates a CLIENT; a role sent by the caller is ignored
        User saved = users.saveAndFlush(user);
        return ResponseEntity.status(HttpStatus.CREATED).body(success("User registered successfully",
                "token", token(saved), "user", Views.UserView.of(saved)));
    }

    @PostMapping("/login")
    Map<String, Object> login(@Valid @RequestBody Login body) {
        User user = users.findByEmail(body.email().toLowerCase(Locale.ROOT))
                .filter(u -> passwords.matches(body.password(), u.getPassword()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Account is deactivated");
        }
        Mfa mfa = mfaSettings.findByUserId(user.getId()).orElse(null);
        if (mfa != null && mfa.isEnabled()) {
            if (body.mfaToken() == null || body.mfaToken().isBlank()) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "MFA required", Map.of("mfaRequired", true));
            }
            // Fail closed: a method this server cannot check never counts as verified
            if (mfa.getMethod() != MfaMethod.AUTHENTICATOR || mfa.getSecret() == null
                    || !Totp.verify(mfa.getSecret(), body.mfaToken())) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid MFA token");
            }
        }
        return success("Login successful", "token", token(user), "user", Views.UserView.of(user, mfa));
    }

    @GetMapping("/me")
    Map<String, Object> me(@AuthenticationPrincipal AuthUser me) {
        User user = users.findById(me.id()).orElseThrow(() -> ApiException.notFound("User"));
        return success(null, "user", Views.UserView.of(user, mfaSettings.findByUserId(me.id()).orElse(null)));
    }

    @PutMapping("/change-password")
    @Transactional
    public Map<String, Object> changePassword(@AuthenticationPrincipal AuthUser me,
            @Valid @RequestBody ChangePassword body) {
        User user = users.findById(me.id()).orElseThrow(() -> ApiException.notFound("User"));
        if (!passwords.matches(body.currentPassword(), user.getPassword())) {
            throw ApiException.badRequest("Invalid current password");
        }
        user.setPassword(passwords.encode(body.newPassword()));
        return success("Password changed successfully");
    }

    /** Password reset e-mails are not implemented; the reply never reveals whether an account exists. */
    @PostMapping("/forgot-password")
    Map<String, Object> forgotPassword(@Valid @RequestBody ForgotPassword body) {
        return success("If the email exists, a reset link has been sent");
    }

    @PostMapping("/reset-password")
    Map<String, Object> resetPassword(@Valid @RequestBody ResetPassword body) {
        throw new ApiException(HttpStatus.NOT_IMPLEMENTED, "Password reset is not available yet");
    }

    @PostMapping("/mfa/setup")
    @Transactional
    public Map<String, Object> setupMfa(@AuthenticationPrincipal AuthUser me) {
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

    @PostMapping("/mfa/verify")
    @Transactional
    public Map<String, Object> verifyMfa(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody MfaToken body) {
        Mfa mfa = mfaSettings.findByUserId(me.id())
                .filter(m -> m.getSecret() != null)
                .orElseThrow(() -> ApiException.badRequest("MFA not set up"));
        if (!Totp.verify(mfa.getSecret(), body.token())) {
            throw ApiException.badRequest("Invalid token");
        }
        mfa.setEnabled(true);
        return success("MFA enabled successfully");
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

    private static Map<String, Object> success(String message, Object... pairs) {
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
}
