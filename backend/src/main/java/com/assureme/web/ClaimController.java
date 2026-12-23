package com.assureme.web;

import com.assureme.model.Claim;
import com.assureme.model.InvolvedParty;
import com.assureme.model.Policy;
import com.assureme.repository.ClaimRepository;
import com.assureme.repository.PolicyRepository;
import com.assureme.repository.UserRepository;
import com.assureme.security.AuthUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import java.util.UUID;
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
@RequestMapping("/api/claims")
public class ClaimController {

    public record Party(@NotBlank String name, String contact, String role) {}

    public record NewClaim(@NotBlank String policyId, @NotBlank String incidentDate,
            @NotBlank String incidentLocation, @NotBlank @Size(min = 10) String description,
            List<@Valid Party> involvedParties) {}

    private final ClaimRepository claims;
    private final PolicyRepository policies;
    private final UserRepository users;

    private final Notifier notifier;

    ClaimController(ClaimRepository claims, PolicyRepository policies, UserRepository users,
            Notifier notifier) {
        this.notifier = notifier;
        this.claims = claims;
        this.policies = policies;
        this.users = users;
    }

    @GetMapping
    Map<String, Object> list(@AuthenticationPrincipal AuthUser me) {
        return Map.of("claims", claims.findByUserIdOrderBySubmittedAtDesc(me.id()).stream()
                .map(c -> Views.ClaimView.of(c, Views.PolicyRef.of(c.getPolicy()), null, null,
                        c.getDocuments().stream().map(Views.DocumentView::of).toList(), null, null))
                .toList());
    }

    @GetMapping("/{id}")
    Map<String, Object> one(@AuthenticationPrincipal AuthUser me, @PathVariable String id) {
        Claim c = claims.findByIdAndUserId(id, me.id()).orElseThrow(() -> ApiException.notFound("Claim"));
        return Map.of("claim", Views.ClaimView.of(c, Views.PolicyRef.of(c.getPolicy()), null,
                Views.Person.of(c.getAssignedAdjuster()),
                c.getDocuments().stream().map(Views.DocumentView::of).toList(),
                c.getMessages().stream().filter(m -> !m.isInternal()).map(Views.MessageView::of).toList(),
                c.getInvolvedParties().stream().map(Views.PartyView::of).toList()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> create(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody NewClaim body) {
        Policy policy = policies.findByIdAndUserId(body.policyId(), me.id())
                .orElseThrow(() -> ApiException.notFound("Policy"));
        Claim claim = new Claim();
        claim.setClaimNumber("CLM-" + System.currentTimeMillis() + "-"
                + UUID.randomUUID().toString().substring(0, 4).toUpperCase());
        claim.setPolicy(policy);
        claim.setUser(users.getReferenceById(me.id()));
        claim.setIncidentDate(parseDate(body.incidentDate()));
        claim.setIncidentLocation(body.incidentLocation());
        claim.setDescription(body.description());
        if (body.involvedParties() != null) {
            for (Party party : body.involvedParties()) {
                InvolvedParty entity = new InvolvedParty();
                entity.setClaim(claim);
                entity.setName(party.name());
                entity.setContact(party.contact());
                entity.setRole(party.role());
                claim.getInvolvedParties().add(entity);
            }
        }
        Claim saved = claims.saveAndFlush(claim);
        notifier.toUser(me.id(), "CLAIM", "Claim received",
                "We received claim " + saved.getClaimNumber() + ". An adjuster will review it.", "/client/claims");
        notifier.toRoles("CLAIM", "New claim filed", saved.getClaimNumber() + " on policy "
                + policy.getPolicyNumber() + " is waiting for review.", "/admin/claims",
                com.assureme.model.UserRole.CLAIMS_ADJUSTER, com.assureme.model.UserRole.ADMIN,
                com.assureme.model.UserRole.SUPER_ADMIN);
        return Map.of("message", "Claim submitted successfully", "claim",
                Views.ClaimView.of(saved, Views.PolicyRef.of(policy), null, null, null, null,
                        saved.getInvolvedParties().stream().map(Views.PartyView::of).toList()));
    }

    /** Accepts a full timestamp or a plain date such as 2024-01-15. */
    private static Instant parseDate(String value) {
        try {
            return value.length() == 10
                    ? LocalDate.parse(value).atStartOfDay().toInstant(ZoneOffset.UTC)
                    : Instant.parse(value);
        } catch (DateTimeParseException e) {
            throw ApiException.badRequest("Invalid incident date");
        }
    }
}
