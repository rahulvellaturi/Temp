package com.assureme.web;

import com.assureme.model.Policy;
import com.assureme.model.PolicyChangeRequest;
import com.assureme.repository.PolicyChangeRequestRepository;
import com.assureme.repository.PolicyRepository;
import com.assureme.repository.UserRepository;
import com.assureme.security.AuthUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/policies")
public class PolicyController {

    public record NewChangeRequest(@NotBlank String requestType, @NotNull Map<String, Object> requestDetails) {}

    private final PolicyRepository policies;
    private final PolicyChangeRequestRepository changeRequests;
    private final UserRepository users;

    public record QuoteRequest(@NotBlank String product, @NotBlank String details) {}

    private final Notifier notifier;

    PolicyController(PolicyRepository policies, PolicyChangeRequestRepository changeRequests, UserRepository users,
            Notifier notifier) {
        this.notifier = notifier;
        this.policies = policies;
        this.changeRequests = changeRequests;
        this.users = users;
    }

    @GetMapping
    Map<String, Object> list(@AuthenticationPrincipal AuthUser me) {
        return Map.of("policies", policies.findByUserId(me.id()).stream()
                .map(p -> Views.PolicyView.of(p, null,
                        p.getDocuments().stream().map(Views.DocumentView::of).toList(), null, null, null))
                .toList());
    }

    @GetMapping("/requests")
    Map<String, Object> requests(@AuthenticationPrincipal AuthUser me) {
        return Map.of("requests", changeRequests.findByUserIdOrderBySubmittedAtDesc(me.id()).stream()
                .map(r -> Views.ChangeRequestView.of(r, null, Views.PolicyRef.of(r.getPolicy())))
                .toList());
    }

    @GetMapping("/{id}")
    Map<String, Object> one(@AuthenticationPrincipal AuthUser me, @PathVariable String id) {
        Policy p = owned(id, me);
        return Map.of("policy", Views.PolicyView.of(p, null,
                p.getDocuments().stream().map(Views.DocumentView::of).toList(),
                p.getClaims().stream().map(Views.ClaimView::of).toList(),
                p.getPayments().stream().map(x -> Views.PaymentView.of(x, null)).toList(),
                p.getChangeRequests().stream().map(r -> Views.ChangeRequestView.of(r, null, null)).toList()));
    }

    /** A lead for the sales team: agents and underwriters are told who asked and for what. */
    @PostMapping("/quote-requests")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> requestQuote(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody QuoteRequest body) {
        notifier.toRoles("QUOTE", "Quote requested: " + body.product(), me.email() + " - " + body.details(),
                "/admin/users", com.assureme.model.UserRole.AGENT, com.assureme.model.UserRole.UNDERWRITER);
        notifier.toUser(me.id(), "QUOTE", "Quote request sent",
                "Your " + body.product() + " quote request is with our agents.", "/client/policies");
        return Map.of("message", "Quote request sent");
    }

    @PostMapping("/{id}/change-request")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> requestChange(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody NewChangeRequest body) {
        PolicyChangeRequest request = new PolicyChangeRequest();
        request.setPolicy(owned(id, me));
        request.setUser(users.getReferenceById(me.id()));
        request.setRequestType(body.requestType());
        request.setRequestDetails(body.requestDetails());
        changeRequests.save(request);
        notifier.toRoles("POLICY", "Policy change requested", "A client asked to change a policy.", "/admin/policies",
                com.assureme.model.UserRole.UNDERWRITER, com.assureme.model.UserRole.ADMIN);
        return Map.of("message", "Change request submitted successfully", "requestId", request.getId());
    }

    private Policy owned(String id, AuthUser me) {
        return policies.findByIdAndUserId(id, me.id()).orElseThrow(() -> ApiException.notFound("Policy"));
    }
}
