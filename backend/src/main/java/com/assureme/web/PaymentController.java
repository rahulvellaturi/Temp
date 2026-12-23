package com.assureme.web;

import com.assureme.model.Payment;
import com.assureme.model.PaymentStatus;
import com.assureme.model.Policy;
import com.assureme.repository.BillingStatementRepository;
import com.assureme.repository.PaymentRepository;
import com.assureme.repository.PolicyRepository;
import com.assureme.repository.UserRepository;
import com.assureme.security.AuthUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    public record NewPayment(String policyId, @NotNull @Positive Double amount,
            @NotBlank String paymentMethodToken) {}

    private final PaymentRepository payments;
    private final BillingStatementRepository statements;
    private final PolicyRepository policies;
    private final UserRepository users;

    private final Notifier notifier;

    PaymentController(PaymentRepository payments, BillingStatementRepository statements, PolicyRepository policies,
            UserRepository users, Notifier notifier) {
        this.notifier = notifier;
        this.payments = payments;
        this.statements = statements;
        this.policies = policies;
        this.users = users;
    }

    @GetMapping
    Map<String, Object> list(@AuthenticationPrincipal AuthUser me) {
        return Map.of("payments", payments.findByUserIdOrderByPaymentDateDesc(me.id()).stream()
                .map(p -> Views.PaymentView.of(p, Views.PolicyRef.of(p.getPolicy())))
                .toList());
    }

    /** No payment gateway is connected: the payment is recorded as completed without charging anything. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> pay(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody NewPayment body) {
        Policy policy = null;
        if (body.policyId() != null) {
            policy = policies.findByIdAndUserId(body.policyId(), me.id())
                    .orElseThrow(() -> ApiException.notFound("Policy"));
        }
        Payment payment = new Payment();
        payment.setUser(users.getReferenceById(me.id()));
        payment.setPolicy(policy);
        payment.setAmount(body.amount());
        payment.setStatus(PaymentStatus.COMPLETED);
        payment.setMethod("Credit Card");
        payment.setTransactionId("txn_" + UUID.randomUUID());
        Payment saved = payments.saveAndFlush(payment);
        String amount = java.text.NumberFormat.getCurrencyInstance(java.util.Locale.US).format(body.amount());
        notifier.toUser(me.id(), "PAYMENT", "Payment received", "We received your payment of " + amount + ".",
                "/client/payments");
        notifier.toRoles("PAYMENT", "Premium payment", amount + " was paid by a client.", "/admin",
                com.assureme.model.UserRole.BILLING_SPECIALIST);
        return Map.of("message", "Payment processed successfully", "payment",
                Views.PaymentView.of(saved, Views.PolicyRef.of(policy)));
    }

    @GetMapping("/billing/statements")
    Map<String, Object> statements(@AuthenticationPrincipal AuthUser me) {
        return Map.of("statements", statements.findByUserIdOrderByStatementDateDesc(me.id()).stream()
                .map(Views.StatementView::of)
                .toList());
    }
}
