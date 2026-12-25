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
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {
    private final PaymentService payments;

    @GetMapping
    Map<String, Object> list(@AuthenticationPrincipal AuthUser me) {
        return payments.history(me);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> pay(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody Requests.NewPayment body) {
        return payments.pay(me, body);
    }

    @GetMapping("/billing/statements")
    Map<String, Object> statements(@AuthenticationPrincipal AuthUser me) {
        return payments.statements(me);
    }

    @GetMapping("/methods")
    java.util.Map<String, Object> methods(@AuthenticationPrincipal AuthUser me) {
        return payments.methods(me);
    }

    @PostMapping("/methods")
    @ResponseStatus(org.springframework.http.HttpStatus.CREATED)
    java.util.Map<String, Object> addMethod(@AuthenticationPrincipal AuthUser me,
            @jakarta.validation.Valid @RequestBody com.assureme.dto.Requests.NewPaymentMethod body) {
        return payments.addMethod(me, body);
    }

    @org.springframework.web.bind.annotation.DeleteMapping("/methods/{id}")
    java.util.Map<String, Object> removeMethod(@AuthenticationPrincipal AuthUser me,
            @org.springframework.web.bind.annotation.PathVariable String id) {
        return payments.removeMethod(me, id);
    }

    record Checkout(@jakarta.validation.constraints.NotBlank String policyId,
            @jakarta.validation.constraints.Positive double amount) {}

    @GetMapping("/config")
    java.util.Map<String, Object> config() {
        return payments.config();
    }

    @PostMapping("/checkout")
    java.util.Map<String, Object> checkout(@AuthenticationPrincipal AuthUser me,
            @jakarta.validation.Valid @RequestBody Checkout body) {
        return payments.checkout(me, body.policyId(), body.amount());
    }

    @PostMapping("/checkout/{sessionId}/confirm")
    java.util.Map<String, Object> confirm(@AuthenticationPrincipal AuthUser me,
            @org.springframework.web.bind.annotation.PathVariable String sessionId) {
        return payments.confirm(me, sessionId);
    }
}
