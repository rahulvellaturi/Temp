package com.assureme.web;

import com.assureme.dto.Requests;
import com.assureme.model.*;
import com.assureme.security.AuthUser;
import com.assureme.service.*;
import jakarta.validation.Valid;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService auth;
    private final com.assureme.service.PasswordResetService resets;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> register(@Valid @RequestBody Requests.Register body) {
        return auth.register(body);
    }

    @PostMapping("/login")
    Map<String, Object> login(@Valid @RequestBody Requests.Login body) {
        return auth.login(body);
    }

    @GetMapping("/me")
    Map<String, Object> me(@AuthenticationPrincipal AuthUser me) {
        return auth.current(me);
    }

    @PutMapping("/change-password")
    Map<String, Object> changePassword(@AuthenticationPrincipal AuthUser me,
            @Valid @RequestBody Requests.ChangePassword body) {
        return auth.changePassword(me, body);
    }

    /** The reply never reveals whether an account exists. */
    @PostMapping("/forgot-password")
    Map<String, Object> forgotPassword(@Valid @RequestBody Requests.ForgotPassword body) {
        resets.request(body.email());
        return AuthService.success("If the email exists, a reset link has been created");
    }

    @PostMapping("/reset-password")
    Map<String, Object> resetPassword(@Valid @RequestBody Requests.ResetPassword body) {
        resets.reset(body.token(), body.password());
        return AuthService.success("Password updated");
    }

    @PostMapping("/mfa/setup")
    Map<String, Object> setupMfa(@AuthenticationPrincipal AuthUser me) {
        return auth.setupMfa(me);
    }

    @PostMapping("/mfa/verify")
    Map<String, Object> verifyMfa(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody Requests.MfaToken body) {
        return auth.verifyMfa(me, body.token());
    }

    @org.springframework.web.bind.annotation.GetMapping("/mfa")
    java.util.Map<String, Object> mfaStatus(@AuthenticationPrincipal AuthUser me) {
        return auth.mfaStatus(me);
    }

    @PostMapping("/mfa/disable")
    java.util.Map<String, Object> disableMfa(@AuthenticationPrincipal AuthUser me,
            @Valid @RequestBody Requests.MfaToken body) {
        return auth.disableMfa(me, body.token());
    }
}
