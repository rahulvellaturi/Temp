package com.assureme.web;

import com.assureme.model.*;
import com.assureme.repository.*;
import com.assureme.security.AuthUser;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** Staff-only endpoints; SecurityConfig restricts /api/admin/** to staff roles. */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    public record UserStatus(@NotNull Boolean isActive) {}

    public record RequestDecision(@NotNull ChangeRequestStatus status, String adminNotes) {}

    public record ClaimDecision(@NotNull ClaimStatus status, @Positive Double payoutAmount) {}

    public record Adjuster(@NotBlank String adjusterId) {}

    private static final Set<ClaimStatus> RESOLVED =
            EnumSet.of(ClaimStatus.APPROVED, ClaimStatus.REJECTED, ClaimStatus.PAID, ClaimStatus.CLOSED);

    private final UserRepository users;
    private final PolicyRepository policies;
    private final ClaimRepository claims;
    private final PaymentRepository payments;
    private final PolicyChangeRequestRepository changeRequests;
    private final AuditLogRepository auditLogs;

    private final Notifier notifier;

    AdminController(UserRepository users, PolicyRepository policies, ClaimRepository claims,
            PaymentRepository payments, PolicyChangeRequestRepository changeRequests, AuditLogRepository auditLogs,
            Notifier notifier) {
        this.notifier = notifier;
        this.users = users;
        this.policies = policies;
        this.claims = claims;
        this.payments = payments;
        this.changeRequests = changeRequests;
        this.auditLogs = auditLogs;
    }

    @GetMapping("/dashboard")
    Map<String, Object> dashboard() {
        Instant monthStart = LocalDate.now(ZoneOffset.UTC).withDayOfMonth(1).atStartOfDay().toInstant(ZoneOffset.UTC);
        long totalUsers = users.count();
        long totalPolicies = policies.count();
        long totalClaims = claims.count();
        List<Claim> resolved = claims.findByStatusIn(RESOLVED);
        long resolutionMillis = resolved.stream()
                .mapToLong(c -> Duration.between(c.getSubmittedAt(), c.getUpdatedAt()).toMillis())
                .sum();

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalUsers", totalUsers);
        stats.put("activeUsers", users.countByActiveTrue());
        stats.put("totalPolicies", totalPolicies);
        stats.put("activePolicies", policies.countByStatus(PolicyStatus.ACTIVE));
        stats.put("totalClaims", totalClaims);
        stats.put("pendingClaims", totalClaims - resolved.size());
        stats.put("totalRevenue", payments.sumAmount(PaymentStatus.COMPLETED, Instant.EPOCH));
        stats.put("monthlyRevenue", payments.sumAmount(PaymentStatus.COMPLETED, monthStart));
        stats.put("userGrowth", growth(users.countByCreatedAtGreaterThanEqual(monthStart), totalUsers));
        stats.put("policyGrowth", growth(policies.countByCreatedAtGreaterThanEqual(monthStart), totalPolicies));
        stats.put("claimResolutionRate",
                totalClaims == 0 ? 0 : Math.round(resolved.size() * 100.0 / totalClaims));
        stats.put("averageClaimTime",
                resolved.isEmpty() ? 0 : Math.round(resolutionMillis / (double) resolved.size() / 86_400_000));

        return Map.of("stats", stats, "recentActivity", recentActivity());
    }

    private List<Map<String, Object>> recentActivity() {
        record Event(Instant at, Map<String, Object> json) {}
        List<Event> events = new ArrayList<>();
        java.util.function.BiConsumer<Instant, Object[]> add = (at, v) -> {
            Map<String, Object> json = new LinkedHashMap<>();
            json.put("id", v[0]);
            json.put("type", v[1]);
            json.put("description", v[2]);
            json.put("timestamp", at);
            User user = (User) v[3];
            json.put("user", user.getFirstName() + " " + user.getLastName());
            if (v.length > 4) json.put("amount", v[4]);
            events.add(new Event(at, json));
        };
        users.findTop5ByOrderByCreatedAtDesc().forEach(u -> add.accept(u.getCreatedAt(),
                new Object[] {"user-" + u.getId(), "USER_REGISTERED", "New account registered", u}));
        policies.findTop5ByOrderByCreatedAtDesc().forEach(p -> add.accept(p.getCreatedAt(),
                new Object[] {"policy-" + p.getId(), "POLICY_CREATED",
                    "Policy " + p.getPolicyNumber() + " created", p.getUser()}));
        claims.findTop5ByOrderBySubmittedAtDesc().forEach(c -> add.accept(c.getSubmittedAt(),
                new Object[] {"claim-" + c.getId(), "CLAIM_FILED",
                    "Claim " + c.getClaimNumber() + " filed", c.getUser()}));
        payments.findTop5ByStatusOrderByPaymentDateDesc(PaymentStatus.COMPLETED).forEach(p -> add.accept(
                p.getPaymentDate(), new Object[] {"payment-" + p.getId(), "PAYMENT_RECEIVED",
                    "Premium payment received", p.getUser(), p.getAmount()}));
        return events.stream()
                .sorted(Comparator.comparing(Event::at).reversed())
                .limit(10)
                .map(Event::json)
                .toList();
    }

    /** Share of records that already existed before this month which were added during it. */
    private static long growth(long added, long total) {
        return total > added ? Math.round(added * 100.0 / (total - added)) : 0;
    }

    @GetMapping("/analytics")
    Map<String, Object> analytics() {
        java.time.YearMonth current = java.time.YearMonth.now(ZoneOffset.UTC);
        Map<java.time.YearMonth, Double> byMonth = new LinkedHashMap<>();
        for (int i = 11; i >= 0; i--) byMonth.put(current.minusMonths(i), 0.0);
        payments.findAll().stream()
                .filter(p -> p.getStatus() == PaymentStatus.COMPLETED && p.getPaymentDate() != null)
                .forEach(p -> byMonth.computeIfPresent(
                        java.time.YearMonth.from(p.getPaymentDate().atZone(ZoneOffset.UTC)),
                        (month, total) -> total + p.getAmount()));
        Map<PolicyType, Long> types = new EnumMap<>(PolicyType.class);
        policies.findAll().forEach(p -> types.merge(p.getPolicyType(), 1L, Long::sum));
        Map<ClaimStatus, Long> statuses = new EnumMap<>(ClaimStatus.class);
        claims.findAll().forEach(c -> statuses.merge(c.getStatus(), 1L, Long::sum));
        return Map.of(
                "revenue", byMonth.entrySet().stream()
                        .map(e -> Map.of("month", e.getKey().toString(), "amount", e.getValue())).toList(),
                "policiesByType", types.entrySet().stream()
                        .map(e -> Map.of("name", e.getKey().name(), "value", e.getValue())).toList(),
                "claimsByStatus", statuses.entrySet().stream()
                        .map(e -> Map.of("name", e.getKey().name(), "value", e.getValue())).toList());
    }

    @GetMapping("/audit-logs")
    @Transactional(readOnly = true)
    public Map<String, Object> auditLogList() {
        var rows = auditLogs.findAll(pageOf(1, 100, "timestamp")).stream().map(a -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", a.getId());
            row.put("actor", a.getAdminUser() == null ? "System"
                    : a.getAdminUser().getFirstName() + " " + a.getAdminUser().getLastName());
            row.put("action", a.getAction());
            row.put("target", a.getTargetType());
            row.put("targetId", a.getTargetId());
            row.put("timestamp", a.getTimestamp());
            return row;
        }).toList();
        return Map.of("logs", rows);
    }

    @GetMapping("/users")
    Map<String, Object> users(@AuthenticationPrincipal AuthUser me,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UserRole role, @RequestParam(required = false) Boolean isActive,
            @RequestParam(defaultValue = "1") int page, @RequestParam(defaultValue = "20") int limit) {
        Specification<User> filter = (root, query, cb) -> {
            List<Predicate> where = new ArrayList<>();
            if (has(search)) {
                where.add(contains(cb, search, root.get("firstName"), root.get("lastName"), root.get("email")));
            }
            // Agents work with customers only; they have no business seeing staff accounts
            UserRole wanted = me.role() == UserRole.AGENT ? UserRole.CLIENT : role;
            if (wanted != null) where.add(cb.equal(root.get("role"), wanted));
            if (isActive != null) where.add(cb.equal(root.get("active"), isActive));
            return cb.and(where.toArray(Predicate[]::new));
        };
        var result = users.findAll(filter, pageOf(page, limit, "createdAt"));
        List<Map<String, Object>> rows = result.stream().map(u -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", u.getId());
            row.put("email", u.getEmail());
            row.put("firstName", u.getFirstName());
            row.put("lastName", u.getLastName());
            row.put("phone", u.getPhone());
            row.put("address", u.getAddress());
            row.put("city", u.getCity());
            row.put("state", u.getState());
            row.put("zipCode", u.getZipCode());
            row.put("role", u.getRole());
            row.put("isActive", u.isActive());
            row.put("createdAt", u.getCreatedAt());
            row.put("updatedAt", u.getUpdatedAt());
            row.put("_count", Map.of("policies", u.getPolicies().size(), "claims", u.getClaims().size()));
            row.put("policies", u.getPolicies().stream()
                    .map(p -> Map.of("premiumAmount", p.getPremiumAmount()))
                    .toList());
            return row;
        }).toList();
        return paged("users", rows, result.getTotalElements(), result.getTotalPages(), page);
    }

    @PutMapping("/users/{id}/status")
    @Transactional
    public Map<String, Object> userStatus(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody UserStatus body) {
        User user = users.findById(id).orElseThrow(() -> ApiException.notFound("User"));
        if (user.getId().equals(me.id())) {
            throw ApiException.badRequest("You cannot change the status of your own account");
        }
        boolean administrator = user.getRole() == UserRole.ADMIN || user.getRole() == UserRole.SUPER_ADMIN;
        if (administrator && me.role() != UserRole.SUPER_ADMIN) {
            throw new ApiException(org.springframework.http.HttpStatus.FORBIDDEN,
                    "Only a super administrator can manage administrators");
        }
        user.setActive(body.isActive());
        audit(me, "UPDATE_USER_STATUS", "User", id, Map.of("isActive", body.isActive()));
        return Map.of("message", "User status updated successfully", "user", Views.UserView.of(user));
    }

    @GetMapping("/policies")
    Map<String, Object> policies(@RequestParam(required = false) String search,
            @RequestParam(required = false) PolicyType policyType,
            @RequestParam(required = false) PolicyStatus status, @RequestParam(required = false) String userId,
            @RequestParam(defaultValue = "1") int page, @RequestParam(defaultValue = "20") int limit) {
        Specification<Policy> filter = (root, query, cb) -> {
            List<Predicate> where = new ArrayList<>();
            if (has(search)) {
                var user = root.join("user");
                where.add(contains(cb, search, root.get("policyNumber"), user.get("firstName"),
                        user.get("lastName"), user.get("email")));
            }
            if (policyType != null) where.add(cb.equal(root.get("policyType"), policyType));
            if (status != null) where.add(cb.equal(root.get("status"), status));
            if (has(userId)) where.add(cb.equal(root.get("user").get("id"), userId));
            return cb.and(where.toArray(Predicate[]::new));
        };
        var result = policies.findAll(filter, pageOf(page, limit, "createdAt"));
        var rows = result.stream()
                .map(p -> Views.PolicyView.of(p, Views.Person.of(p.getUser()), null,
                        p.getClaims().stream()
                                .map(c -> Collections.singletonMap("payoutAmount", c.getPayoutAmount()))
                                .toList(),
                        null, null))
                .toList();
        return paged("policies", rows, result.getTotalElements(), result.getTotalPages(), page);
    }

    @GetMapping("/policy-requests")
    Map<String, Object> policyRequests(@RequestParam(required = false) ChangeRequestStatus status,
            @RequestParam(defaultValue = "1") int page, @RequestParam(defaultValue = "20") int limit) {
        Specification<PolicyChangeRequest> filter = (root, query, cb) ->
                status == null ? cb.conjunction() : cb.equal(root.get("status"), status);
        var result = changeRequests.findAll(filter, pageOf(page, limit, "submittedAt"));
        var rows = result.stream()
                .map(r -> Views.ChangeRequestView.of(r, Views.Person.of(r.getUser()),
                        Views.PolicyRef.of(r.getPolicy())))
                .toList();
        return paged("requests", rows, result.getTotalElements(), result.getTotalPages(), page);
    }

    @PutMapping("/policy-requests/{id}/status")
    @Transactional
    public Map<String, Object> decide(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody RequestDecision body) {
        PolicyChangeRequest request = changeRequests.findById(id)
                .orElseThrow(() -> ApiException.notFound("Change request"));
        request.setStatus(body.status());
        request.setAdminNotes(body.adminNotes());
        request.setProcessedAt(Instant.now());
        request.setProcessedBy(me.id());
        notifier.toUser(request.getUser().getId(), "POLICY", "Change request " + Notifier.words(body.status()),
                "Your request for policy " + request.getPolicy().getPolicyNumber() + " was "
                        + Notifier.words(body.status()) + ".", "/client/policies");
        // Approval records the decision only; the requested change is not applied to the policy
        Map<String, Object> details = new HashMap<>();
        details.put("status", body.status());
        details.put("adminNotes", body.adminNotes());
        audit(me, "PROCESS_POLICY_CHANGE_REQUEST", "PolicyChangeRequest", id, details);
        return Map.of("message", "Change request processed successfully", "request",
                Views.ChangeRequestView.of(request, Views.Person.of(request.getUser()),
                        Views.PolicyView.of(request.getPolicy())));
    }

    @GetMapping("/claims")
    Map<String, Object> claims(@RequestParam(required = false) String search,
            @RequestParam(required = false) ClaimStatus status, @RequestParam(required = false) String adjusterId,
            @RequestParam(defaultValue = "1") int page, @RequestParam(defaultValue = "20") int limit) {
        Specification<Claim> filter = (root, query, cb) -> {
            List<Predicate> where = new ArrayList<>();
            if (has(search)) {
                var user = root.join("user");
                where.add(contains(cb, search, root.get("claimNumber"), user.get("firstName"), user.get("lastName")));
            }
            if (status != null) where.add(cb.equal(root.get("status"), status));
            if (has(adjusterId)) where.add(cb.equal(root.get("assignedAdjuster").get("id"), adjusterId));
            return cb.and(where.toArray(Predicate[]::new));
        };
        var result = claims.findAll(filter, pageOf(page, limit, "submittedAt"));
        var rows = result.stream()
                .map(c -> Views.ClaimView.of(c, Views.PolicyRef.of(c.getPolicy()), Views.Person.of(c.getUser()),
                        Views.Person.of(c.getAssignedAdjuster()),
                        c.getDocuments().stream().map(Views.DocumentView::of).toList(), null, null))
                .toList();
        return paged("claims", rows, result.getTotalElements(), result.getTotalPages(), page);
    }

    @PutMapping("/claims/{id}/status")
    @Transactional
    public Map<String, Object> claimStatus(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody ClaimDecision body) {
        Claim claim = claims.findById(id).orElseThrow(() -> ApiException.notFound("Claim"));
        claim.setStatus(body.status());
        Map<String, Object> details = new HashMap<>();
        details.put("status", body.status());
        if (body.payoutAmount() != null) {
            claim.setPayoutAmount(body.payoutAmount());
            details.put("payoutAmount", body.payoutAmount());
        }
        audit(me, "UPDATE_CLAIM_STATUS", "Claim", id, details);
        notifier.toUser(claim.getUser().getId(), "CLAIM", "Claim " + Notifier.words(body.status()),
                "Claim " + claim.getClaimNumber() + " is now " + Notifier.words(body.status()) + ".", "/client/claims");
        claims.flush();
        return Map.of("message", "Claim status updated successfully", "claim",
                Views.ClaimView.of(claim, Views.PolicyRef.of(claim.getPolicy()), Views.Person.of(claim.getUser()),
                        null, null, null, null));
    }

    @PutMapping("/claims/{id}/assign-adjuster")
    @Transactional
    public Map<String, Object> assignAdjuster(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody Adjuster body) {
        User adjuster = users.findById(body.adjusterId())
                .filter(User::isActive)
                .filter(u -> u.getRole() == UserRole.CLAIMS_ADJUSTER || u.getRole() == UserRole.ADMIN
                        || u.getRole() == UserRole.SUPER_ADMIN)
                .orElseThrow(() -> new ApiException(org.springframework.http.HttpStatus.NOT_FOUND,
                        "Adjuster not found or invalid role"));
        Claim claim = claims.findById(id).orElseThrow(() -> ApiException.notFound("Claim"));
        claim.setAssignedAdjuster(adjuster);
        claim.setStatus(ClaimStatus.ADJUSTER_ASSIGNED);
        audit(me, "ASSIGN_CLAIM_ADJUSTER", "Claim", id, Map.of("adjusterId", adjuster.getId()));
        claims.flush();
        return Map.of("message", "Adjuster assigned successfully", "claim",
                Views.ClaimView.of(claim, null, null, Views.Person.of(adjuster), null, null, null));
    }

    private void audit(AuthUser admin, String action, String type, String targetId, Map<String, Object> details) {
        AuditLog entry = new AuditLog();
        entry.setAdminUser(users.getReferenceById(admin.id()));
        entry.setAction(action);
        entry.setTargetType(type);
        entry.setTargetId(targetId);
        entry.setDetails(details);
        auditLogs.save(entry);
    }

    private static boolean has(String value) {
        return value != null && !value.isBlank();
    }

    /** Case-insensitive "contains" across several columns, with LIKE wildcards in the input escaped. */
    @SafeVarargs
    private static Predicate contains(CriteriaBuilder cb, String search, Expression<String>... columns) {
        String pattern = "%" + search.toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        return cb.or(Arrays.stream(columns)
                .map(column -> cb.like(cb.lower(column), pattern, '\\'))
                .toArray(Predicate[]::new));
    }

    private static Pageable pageOf(int page, int limit, String newestBy) {
        return PageRequest.of(Math.max(page, 1) - 1, Math.clamp(limit, 1, 100),
                Sort.by(Sort.Direction.DESC, newestBy));
    }

    private static Map<String, Object> paged(String key, List<?> rows, long total, int totalPages, int page) {
        return Map.of(key, rows, "totalCount", total, "currentPage", Math.max(page, 1), "totalPages", totalPages);
    }
}
