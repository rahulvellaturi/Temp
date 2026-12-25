package com.assureme.service;

import com.assureme.dto.Requests;
import com.assureme.dto.Views;
import com.assureme.model.*;
import com.assureme.repository.BillingStatementRepository;
import com.assureme.repository.PaymentRepository;
import com.assureme.repository.UserRepository;
import com.assureme.security.AuthUser;
import java.text.NumberFormat;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class PaymentService {
    private final PaymentRepository payments;
    private final BillingStatementRepository statements;
    private final UserRepository users;
    private final PolicyService policies;
    private final NotificationService notifier;

    @Transactional(readOnly = true)
    public Map<String, Object> history(AuthUser me) {
        return Map.of("payments", payments.findByUserIdOrderByPaymentDateDesc(me.id()).stream()
                .map(p -> Views.PaymentView.of(p, Views.PolicyRef.of(p.getPolicy())))
                .toList());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> statements(AuthUser me) {
        return Map.of("statements", statements.findByUserIdOrderByStatementDateDesc(me.id()).stream()
                .map(Views.StatementView::of)
                .toList());
    }

    /** No payment gateway is connected: the payment is recorded as completed without charging anything. */
    public Map<String, Object> pay(AuthUser me, Requests.NewPayment body) {
        Policy policy = body.policyId() == null ? null : policies.owned(body.policyId(), me);
        Payment payment = new Payment();
        payment.setUser(users.getReferenceById(me.id()));
        payment.setPolicy(policy);
        payment.setAmount(body.amount());
        payment.setStatus(PaymentStatus.COMPLETED);
        payment.setMethod("Credit Card");
        payment.setTransactionId("txn_" + UUID.randomUUID());
        Payment saved = payments.saveAndFlush(payment);
        String amount = NumberFormat.getCurrencyInstance(Locale.US).format(body.amount());
        notifier.toUser(me.id(), "PAYMENT", "Payment received", "We received your payment of " + amount + ".",
                "/client/payments");
        notifier.toRoles("PAYMENT", "Premium payment", amount + " was paid by a client.", "/admin",
                UserRole.BILLING_SPECIALIST);
        return Map.of("message", "Payment processed successfully", "payment",
                Views.PaymentView.of(saved, Views.PolicyRef.of(policy)));
    }
}
