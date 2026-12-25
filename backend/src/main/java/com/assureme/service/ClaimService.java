package com.assureme.service;

import com.assureme.dto.Requests;
import com.assureme.dto.Views;
import com.assureme.exception.ApiException;
import com.assureme.model.*;
import com.assureme.repository.ClaimRepository;
import com.assureme.repository.UserRepository;
import com.assureme.security.AuthUser;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class ClaimService {
    private final ClaimRepository claims;
    private final UserRepository users;
    private final PolicyService policies;
    private final NotificationService notifier;
    private final AuditService audit;

    private Claim get(String id) {
        return claims.findById(id).orElseThrow(() -> ApiException.notFound("Claim"));
    }

    Claim owned(String id, AuthUser me) {
        return claims.findByIdAndUserId(id, me.id()).orElseThrow(() -> ApiException.notFound("Claim"));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> mine(AuthUser me) {
        return Map.of("claims", claims.findByUserIdOrderBySubmittedAtDesc(me.id()).stream()
                .map(c -> Views.ClaimView.of(c, Views.PolicyRef.of(c.getPolicy()), null,
                        Views.Person.of(c.getAssignedAdjuster()), documents(c), null,
                        null))
                .toList());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> details(AuthUser me, String id) {
        Claim c = owned(id, me);
        return Map.of("claim", Views.ClaimView.of(c, Views.PolicyRef.of(c.getPolicy()), null,
                Views.Person.of(c.getAssignedAdjuster()), documents(c),
                c.getMessages().stream().filter(m -> !m.isInternal()).map(Views.MessageView::of).toList(),
                parties(c)));
    }

    public Map<String, Object> file(AuthUser me, Requests.NewClaim body) {
        Policy policy = policies.owned(body.policyId(), me);
        Claim claim = new Claim();
        claim.setClaimNumber("CLM-" + System.currentTimeMillis() + "-"
                + UUID.randomUUID().toString().substring(0, 4).toUpperCase());
        claim.setPolicy(policy);
        claim.setUser(users.getReferenceById(me.id()));
        claim.setIncidentDate(incidentDate(body.incidentDate(), policy));
        claim.setIncidentLocation(body.incidentLocation());
        claim.setDescription(body.description());
        if (body.involvedParties() != null) {
            for (Requests.Party party : body.involvedParties()) {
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
                UserRole.CLAIMS_ADJUSTER, UserRole.ADMIN, UserRole.SUPER_ADMIN);
        return Map.of("message", "Claim submitted successfully", "claim", Views.ClaimView.of(saved,
                Views.PolicyRef.of(policy), null, null, null, null, parties(saved)));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> search(String search, ClaimStatus status, String adjusterId, int page, int limit) {
        var filter = new Queries.Filter<Claim>()
                .search(search, r -> {
                    var user = r.join("user");
                    return Queries.list(r.get("claimNumber"), user.get("firstName"), user.get("lastName"));
                })
                .eq(r -> r.get("status"), status)
                .eq(r -> r.get("assignedAdjuster").get("id"), adjusterId);
        return Queries.paged("claims", claims.findAll(filter.build(), Queries.newest(page, limit, "submittedAt")),
                c -> Views.ClaimView.of(c, Views.PolicyRef.of(c.getPolicy()), Views.Person.of(c.getUser()),
                        Views.Person.of(c.getAssignedAdjuster()), documents(c), null, null),
                page);
    }

    public Map<String, Object> decide(AuthUser me, String id, Requests.ClaimDecision body) {
        Claim claim = get(id);
        claim.setStatus(body.status());
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("status", body.status());
        if (body.payoutAmount() != null) {
            claim.setPayoutAmount(body.payoutAmount());
            details.put("payoutAmount", body.payoutAmount());
        }
        audit.record(me, "UPDATE_CLAIM_STATUS", "Claim", id, details);
        String status = NotificationService.words(body.status());
        notifier.toUser(claim.getUser().getId(), "CLAIM", "Claim " + status,
                "Claim " + claim.getClaimNumber() + " is now " + status + ".", "/client/claims");
        claims.flush();
        return Map.of("message", "Claim status updated successfully", "claim", Views.ClaimView.of(claim,
                Views.PolicyRef.of(claim.getPolicy()), Views.Person.of(claim.getUser()), null, null, null, null));
    }

    public Map<String, Object> assign(AuthUser me, String id, String adjusterId) {
        User adjuster = users.findById(adjusterId)
                .filter(User::isActive)
                .filter(u -> u.getRole() == UserRole.CLAIMS_ADJUSTER || u.getRole() == UserRole.ADMIN
                        || u.getRole() == UserRole.SUPER_ADMIN)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Adjuster not found or invalid role"));
        Claim claim = get(id);
        claim.setAssignedAdjuster(adjuster);
        claim.setStatus(ClaimStatus.ADJUSTER_ASSIGNED);
        audit.record(me, "ASSIGN_CLAIM_ADJUSTER", "Claim", id, Map.of("adjusterId", adjuster.getId()));
        claims.flush();
        return Map.of("message", "Adjuster assigned successfully", "claim",
                Views.ClaimView.of(claim, null, null, Views.Person.of(adjuster), null, null, null));
    }

    private static List<Views.DocumentView> documents(Claim c) {
        return c.getDocuments().stream().map(Views.DocumentView::of).toList();
    }

    private static List<Views.PartyView> parties(Claim c) {
        return c.getInvolvedParties().stream().map(Views.PartyView::of).toList();
    }

    /** Accepts a timestamp or a plain date, which must fall while the policy was in force and not in the future. */
    private static Instant incidentDate(String value, Policy policy) {
        Instant date;
        try {
            date = value.length() == 10
                    ? LocalDate.parse(value).atStartOfDay().toInstant(ZoneOffset.UTC)
                    : Instant.parse(value);
        } catch (DateTimeParseException e) {
            throw ApiException.badRequest("Invalid incident date");
        }
        Instant day = date.truncatedTo(ChronoUnit.DAYS);
        if (date.isAfter(Instant.now().plus(1, ChronoUnit.DAYS))) {
            throw ApiException.badRequest("The incident date cannot be in the future");
        }
        if (day.isBefore(policy.getStartDate().truncatedTo(ChronoUnit.DAYS))
                || (policy.getEndDate() != null && day.isAfter(policy.getEndDate()))) {
            throw ApiException.badRequest("The policy was not in force on the incident date");
        }
        return date;
    }
}
