package com.assureme.service;

import com.assureme.exception.ApiException;
import com.assureme.model.PaymentMethod;
import com.assureme.repository.PaymentMethodRepository;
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
    private final PaymentMethodRepository methods;
    private final StripeCheckout stripe;

    @Transactional(readOnly = true)
    public Map<String, Object> methods(AuthUser me) {
        return Map.of("methods", methods.findByUserIdOrderByCreatedAt(me.id()));
    }

    public Map<String, Object> addMethod(AuthUser me, Requests.NewPaymentMethod body) {
        PaymentMethod method = new PaymentMethod();
        method.setUserId(me.id());
        method.setNickname(body.nickname());
        method.setLastFour(body.lastFour());
        method.setExpiryMonth(body.expiryMonth());
        method.setExpiryYear(body.expiryYear());
        return Map.of("method", methods.saveAndFlush(method));
    }

    public Map<String, Object> removeMethod(AuthUser me, String id) {
        methods.delete(methods.findByIdAndUserId(id, me.id())
                .orElseThrow(() -> ApiException.notFound("Payment method")));
        return Map.of("message", "Payment method removed");
    }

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
        if (stripe.enabled()) {
            throw ApiException.badRequest("Pay through the secure checkout");
        }
        return record(me, body.policyId(), body.amount(), "txn_" + UUID.randomUUID(),
                methods.findByIdAndUserId(body.paymentMethodToken(), me.id())
                        .map(m -> "Card ending " + m.getLastFour())
                        .orElse("Credit Card"));
    }

    public Map<String, Object> config() {
        return Map.of("checkout", stripe.enabled());
    }

    public Map<String, Object> checkout(AuthUser me, String policyId, double amount) {
        policies.owned(policyId, me);
        return Map.of("url", stripe.start(me.id(), policyId, amount));
    }

    /** Called when the customer returns from Stripe; the amount and state come from Stripe, not the browser. */
    public Map<String, Object> confirm(AuthUser me, String sessionId) {
        if (payments.existsByTransactionId(sessionId)) {
            return Map.of("message", "Payment already recorded");
        }
        StripeCheckout.Session session = stripe.paid(sessionId, me.id());
        return record(me, session.policyId(), session.amount(), sessionId, "Stripe checkout");
    }

    private Map<String, Object> record(AuthUser me, String policyId, double total, String transactionId,
            String method) {
        Policy policy = policyId == null ? null : policies.owned(policyId, me);
        if (policy != null) {
            settle(me.id(), policy.getId(), total);
        }
        Payment payment = new Payment();
        payment.setUser(users.getReferenceById(me.id()));
        payment.setPolicy(policy);
        payment.setAmount(total);
        payment.setStatus(PaymentStatus.COMPLETED);
        payment.setMethod(method);
        payment.setTransactionId(transactionId);
        Payment saved = payments.saveAndFlush(payment);
        String amount = NumberFormat.getCurrencyInstance(Locale.US).format(total);
        notifier.toUser(me.id(), "PAYMENT", "Payment received", "We received your payment of " + amount + ".",
                "/client/payments");
        notifier.toRoles("PAYMENT", "Premium payment", amount + " was paid by a client.", "/admin",
                UserRole.BILLING_SPECIALIST);
        return Map.of("message", "Payment processed successfully", "payment",
                Views.PaymentView.of(saved, Views.PolicyRef.of(policy)));
    }

    /** Applies a payment to the oldest unpaid statements first. */
    private void settle(String userId, String policyId, double amount) {
        double left = amount;
        var due = statements.findByUserIdOrderByStatementDateDesc(userId).stream()
                .filter(s -> !s.isPaid() && s.getPolicy() != null && s.getPolicy().getId().equals(policyId))
                .sorted(java.util.Comparator.comparing(s -> s.getDueDate()))
                .toList();
        for (var statement : due) {
            if (left <= 0) {
                return;
            }
            double owed = statement.getAmountDue();
            if (left + 0.005 >= owed) {
                statement.setPaid(true);
            } else {
                statement.setAmountDue(Math.round((owed - left) * 100) / 100.0);
            }
            left -= owed;
        }
    }
}
