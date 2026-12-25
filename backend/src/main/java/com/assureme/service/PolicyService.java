package com.assureme.service;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import com.assureme.dto.Requests;
import com.assureme.dto.Views;
import com.assureme.exception.ApiException;
import com.assureme.model.*;
import com.assureme.repository.PolicyChangeRequestRepository;
import com.assureme.repository.PolicyRepository;
import com.assureme.repository.UserRepository;
import com.assureme.security.AuthUser;
import java.text.NumberFormat;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class PolicyService {
    private static final String CLIENT_PAGE = "/client/policies";

    private final PolicyRepository policies;
    private final PolicyChangeRequestRepository changeRequests;
    private final UserRepository users;
    private final NotificationService notifier;
    private final AuditService audit;

    Policy get(String id) {
        return policies.findById(id).orElseThrow(() -> ApiException.notFound("Policy"));
    }

    Policy owned(String id, AuthUser me) {
        return policies.findByIdAndUserId(id, me.id()).orElseThrow(() -> ApiException.notFound("Policy"));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> mine(AuthUser me) {
        return Map.of("policies", policies.findByUserId(me.id()).stream()
                .map(p -> Views.PolicyView.of(p, null,
                        p.getDocuments().stream().map(Views.DocumentView::of).toList(), null, null, null))
                .toList());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> details(AuthUser me, String id) {
        Policy p = owned(id, me);
        return Map.of("policy", Views.PolicyView.of(p, null,
                p.getDocuments().stream().map(Views.DocumentView::of).toList(),
                p.getClaims().stream().map(Views.ClaimView::of).toList(),
                p.getPayments().stream().map(x -> Views.PaymentView.of(x, null)).toList(),
                p.getChangeRequests().stream().map(r -> Views.ChangeRequestView.of(r, null, null)).toList()));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> myRequests(AuthUser me) {
        return Map.of("requests", changeRequests.findByUserIdOrderBySubmittedAtDesc(me.id()).stream()
                .map(r -> Views.ChangeRequestView.of(r, null, Views.PolicyRef.of(r.getPolicy())))
                .toList());
    }

    /** A lead for the sales team: agents and underwriters are told who asked and for what. */
    public Map<String, Object> requestQuote(AuthUser me, Requests.QuoteRequest body) {
        notifier.toRoles("QUOTE", "Quote requested: " + body.product(), me.email() + " - " + body.details(),
                "/admin/users", UserRole.AGENT, UserRole.UNDERWRITER);
        notifier.toUser(me.id(), "QUOTE", "Quote request sent",
                "Your " + body.product() + " quote request is with our agents.", CLIENT_PAGE);
        return Map.of("message", "Quote request sent");
    }

    public Map<String, Object> requestChange(AuthUser me, String id, Requests.NewChangeRequest body) {
        PolicyChangeRequest request = new PolicyChangeRequest();
        request.setPolicy(owned(id, me));
        request.setUser(users.getReferenceById(me.id()));
        request.setRequestType(body.requestType());
        request.setRequestDetails(body.requestDetails());
        changeRequests.save(request);
        notifier.toRoles("POLICY", "Policy change requested", "A client asked to change a policy.",
                "/admin/underwriting", UserRole.UNDERWRITER, UserRole.ADMIN);
        return Map.of("message", "Change request submitted successfully", "requestId", request.getId());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> search(String search, PolicyType type, PolicyStatus status, String userId, int page,
            int limit) {
        var filter = new Queries.Filter<Policy>()
                .search(search, r -> {
                    var user = r.join("user");
                    return Queries.list(r.get("policyNumber"), user.get("firstName"), user.get("lastName"),
                            user.get("email"));
                })
                .eq(r -> r.get("policyType"), type)
                .eq(r -> r.get("status"), status)
                .eq(r -> r.get("user").get("id"), userId);
        return Queries.paged("policies", policies.findAll(filter.build(), Queries.newest(page, limit, "createdAt")),
                p -> Views.PolicyView.of(p, Views.Person.of(p.getUser()), null, p.getClaims().stream()
                        .map(c -> Collections.singletonMap("payoutAmount", c.getPayoutAmount()))
                        .toList(), null, null),
                page);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> changeRequests(ChangeRequestStatus status, int page, int limit) {
        var filter = new Queries.Filter<PolicyChangeRequest>().eq(r -> r.get("status"), status);
        return Queries.paged("requests",
                changeRequests.findAll(filter.build(), Queries.newest(page, limit, "submittedAt")),
                r -> Views.ChangeRequestView.of(r, Views.Person.of(r.getUser()), Views.PolicyRef.of(r.getPolicy())),
                page);
    }

    /** Approval records the decision only; the requested change is not applied to the policy. */
    public Map<String, Object> decide(AuthUser me, String id, Requests.RequestDecision body) {
        PolicyChangeRequest request = changeRequests.findById(id)
                .orElseThrow(() -> ApiException.notFound("Change request"));
        request.setStatus(body.status());
        request.setAdminNotes(body.adminNotes());
        request.setProcessedAt(Instant.now());
        request.setProcessedBy(me.id());
        String outcome = NotificationService.words(body.status());
        notifier.toUser(request.getUser().getId(), "POLICY", "Change request " + outcome,
                "Your request for policy " + request.getPolicy().getPolicyNumber() + " was " + outcome + ".",
                CLIENT_PAGE);
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("status", body.status());
        details.put("adminNotes", body.adminNotes());
        audit.record(me, "PROCESS_POLICY_CHANGE_REQUEST", "PolicyChangeRequest", id, details);
        return Map.of("message", "Change request processed successfully", "request", Views.ChangeRequestView
                .of(request, Views.Person.of(request.getUser()), Views.PolicyView.of(request.getPolicy())));
    }

    public Map<String, Object> create(AuthUser me, Requests.NewPolicy body) {
        User client = users.findById(body.userId())
                .filter(u -> u.getRole() == UserRole.CLIENT)
                .orElseThrow(() -> ApiException.notFound("Client"));
        if (!body.endDate().isAfter(body.startDate())) {
            throw ApiException.badRequest("End date must be after the start date");
        }
        Policy policy = new Policy();
        policy.setPolicyNumber(body.policyType() + "-" + body.startDate().getYear() + "-"
                + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT));
        policy.setUser(client);
        policy.setPolicyType(body.policyType());
        policy.setStartDate(midnight(body.startDate()));
        policy.setEndDate(midnight(body.endDate()));
        policy.setRenewalDate(policy.getEndDate());
        apply(policy, body.premiumAmount(), body.deductible(), body.coverage(), body.description());
        policies.saveAndFlush(policy);
        audit.record(me, "CREATE_POLICY", "Policy", policy.getId());
        notifier.toUser(client.getId(), "POLICY", "New policy issued",
                "Your policy " + policy.getPolicyNumber() + " is now on your account.", CLIENT_PAGE);
        return Map.of("policy", Views.PolicyView.of(policy));
    }

    public Map<String, Object> update(AuthUser me, String id, Requests.PolicyChanges body) {
        Policy policy = get(id);
        apply(policy, body.premiumAmount(), body.deductible(), body.coverage(), body.description());
        policies.flush();
        audit.record(me, "UPDATE_POLICY", "Policy", id);
        return Map.of("policy", Views.PolicyView.of(policy));
    }

    public Map<String, Object> setStatus(AuthUser me, String id, PolicyStatus status) {
        Policy policy = get(id);
        policy.setStatus(status);
        policies.flush();
        audit.record(me, "UPDATE_POLICY_STATUS", "Policy", id);
        notifier.toUser(policy.getUser().getId(), "POLICY", "Policy status changed",
                "Policy " + policy.getPolicyNumber() + " is now " + NotificationService.words(status) + ".",
                CLIENT_PAGE);
        return Map.of("policy", Views.PolicyView.of(policy));
    }

    /** Moves policies to "pending renewal" 30 days before they end, and to "expired" afterwards. */
    @EventListener(ApplicationReadyEvent.class)
    @Scheduled(initialDelay = 3_600_000, fixedDelay = 3_600_000)
    public void refreshStatuses() {
        Instant now = Instant.now();
        for (Policy policy : policies.findAll()) {
            if (policy.getStatus() == PolicyStatus.CANCELLED || policy.getEndDate() == null) {
                continue;
            }
            policy.setStatus(policy.getEndDate().isBefore(now) ? PolicyStatus.EXPIRED
                    : policy.getEndDate().isBefore(now.plus(Duration.ofDays(30))) ? PolicyStatus.PENDING_RENEWAL
                            : PolicyStatus.ACTIVE);
        }
    }

    private static Instant midnight(LocalDate date) {
        return date.atStartOfDay().toInstant(ZoneOffset.UTC);
    }

    private static void apply(Policy policy, double premium, double deductible, double coverage,
            String description) {
        policy.setPremiumAmount(premium);
        policy.setDeductible(deductible);
        Map<String, Object> details = policy.getCoverageDetails() == null
                ? new LinkedHashMap<>()
                : new LinkedHashMap<>(policy.getCoverageDetails());
        details.put("limit", "$" + NumberFormat.getIntegerInstance(Locale.US).format(coverage));
        details.put("description", description);
        policy.setCoverageDetails(details);
    }
}
