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

/** Staff-only endpoints; SecurityConfig decides which staff roles may call each one. */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {
    private final DashboardService dashboard;
    private final AuditService audit;
    private final UserService users;
    private final PolicyService policies;
    private final ClaimService claims;

    @GetMapping("/dashboard")
    Map<String, Object> dashboard() {
        return dashboard.summary();
    }

    @GetMapping("/analytics")
    Map<String, Object> analytics() {
        return dashboard.analytics();
    }

    @GetMapping("/audit-logs")
    Map<String, Object> auditLogs() {
        return audit.latest();
    }

    @GetMapping("/users")
    Map<String, Object> users(@AuthenticationPrincipal AuthUser me, @RequestParam(required = false) String search,
            @RequestParam(required = false) UserRole role, @RequestParam(required = false) Boolean isActive,
            @RequestParam(defaultValue = "1") int page, @RequestParam(defaultValue = "20") int limit) {
        return users.search(me, search, role, isActive, page, limit);
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> createUser(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody Requests.NewUser body) {
        return users.create(me, body);
    }

    @PutMapping("/users/{id}")
    Map<String, Object> updateUser(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody Requests.UserChanges body) {
        return users.update(me, id, body);
    }

    @PutMapping("/users/{id}/status")
    Map<String, Object> userStatus(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody Requests.UserStatus body) {
        return users.setActive(me, id, body.isActive());
    }

    @GetMapping("/policies")
    Map<String, Object> policies(@RequestParam(required = false) String search,
            @RequestParam(required = false) PolicyType policyType,
            @RequestParam(required = false) PolicyStatus status, @RequestParam(required = false) String userId,
            @RequestParam(defaultValue = "1") int page, @RequestParam(defaultValue = "20") int limit) {
        return policies.search(search, policyType, status, userId, page, limit);
    }

    @PostMapping("/policies")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> createPolicy(@AuthenticationPrincipal AuthUser me,
            @Valid @RequestBody Requests.NewPolicy body) {
        return policies.create(me, body);
    }

    @PutMapping("/policies/{id}")
    Map<String, Object> updatePolicy(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody Requests.PolicyChanges body) {
        return policies.update(me, id, body);
    }

    @PutMapping("/policies/{id}/status")
    Map<String, Object> policyStatus(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody Requests.NewPolicyStatus body) {
        return policies.setStatus(me, id, body.status());
    }

    @GetMapping("/policy-requests")
    Map<String, Object> policyRequests(@RequestParam(required = false) ChangeRequestStatus status,
            @RequestParam(defaultValue = "1") int page, @RequestParam(defaultValue = "20") int limit) {
        return policies.changeRequests(status, page, limit);
    }

    @PutMapping("/policy-requests/{id}/status")
    Map<String, Object> decideRequest(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody Requests.RequestDecision body) {
        return policies.decide(me, id, body);
    }

    @GetMapping("/claims")
    Map<String, Object> claims(@RequestParam(required = false) String search,
            @RequestParam(required = false) ClaimStatus status, @RequestParam(required = false) String adjusterId,
            @RequestParam(defaultValue = "1") int page, @RequestParam(defaultValue = "20") int limit) {
        return claims.search(search, status, adjusterId, page, limit);
    }

    @PutMapping("/claims/{id}/status")
    Map<String, Object> claimStatus(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody Requests.ClaimDecision body) {
        return claims.decide(me, id, body);
    }

    @PutMapping("/claims/{id}/assign-adjuster")
    Map<String, Object> assignAdjuster(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody Requests.Adjuster body) {
        return claims.assign(me, id, body.adjusterId());
    }
}
