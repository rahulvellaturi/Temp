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
}
