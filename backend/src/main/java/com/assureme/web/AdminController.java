package com.assureme.web;

import com.assureme.model.*;
import com.assureme.repository.*;
import com.assureme.security.AuthUser;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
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

    public record NewUser(@NotBlank @Email String email, @NotBlank String firstName, @NotBlank String lastName,
            String phone, String address, String city, String state, String zipCode, @NotNull UserRole role) {}

    public record UserEdit(@NotBlank @Email String email, @NotBlank String firstName, @NotBlank String lastName,
            String phone, String address, String city, String state, String zipCode) {}

    public record NewPolicy(@NotBlank String clientId, @NotNull PolicyType type, @NotNull @Positive Double premium,
            @NotNull @Positive Double coverage, @NotNull @PositiveOrZero Double deductible,
            @NotNull LocalDate startDate, @NotNull LocalDate endDate, String description) {}

    /** A null coverage keeps the existing coverage breakdown. */
    public record PolicyEdit(@NotNull @Positive Double premium, @Positive Double coverage,
            @NotNull @PositiveOrZero Double deductible, String description) {}

    public record PolicyState(@NotNull PolicyStatus status) {}

    private static final Set<ClaimStatus> RESOLVED =
            EnumSet.of(ClaimStatus.APPROVED, ClaimStatus.REJECTED, ClaimStatus.PAID, ClaimStatus.CLOSED);

    private final UserRepository users;
    private final PolicyRepository policies;
    private final ClaimRepository claims;
    private final PaymentRepository payments;
    private final PolicyChangeRequestRepository changeRequests;
    private final AuditLogRepository auditLogs;
    private final PasswordEncoder passwords;

    AdminController(UserRepository users, PolicyRepository policies, ClaimRepository claims,
            PaymentRepository payments, PolicyChangeRequestRepository changeRequests, AuditLogRepository auditLogs,
            PasswordEncoder passwords) {
        this.users = users;
        this.policies = policies;
        this.claims = claims;
        this.payments = payments;
        this.changeRequests = changeRequests;
        this.auditLogs = auditLogs;
        this.passwords = passwords;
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

    @GetMapping("/users")
    Map<String, Object> users(@RequestParam(required = false) String search,
            @RequestParam(required = false) UserRole role, @RequestParam(required = false) Boolean isActive,
            @RequestParam(defaultValue = "1") int page, @RequestParam(defaultValue = "20") int limit) {
        Specification<User> filter = (root, query, cb) -> {
            List<Predicate> where = new ArrayList<>();
            if (has(search)) {
                where.add(contains(cb, search, root.get("firstName"), root.get("lastName"), root.get("email")));
            }
            if (role != null) where.add(cb.equal(root.get("role"), role));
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
        requireManagerOf(me, user.getRole());
        if (id.equals(me.id()) && !body.isActive()) {
            throw ApiException.badRequest("You cannot deactivate your own account");
        }
        user.setActive(body.isActive());
        audit(me, "UPDATE_USER_STATUS", "User", id, Map.of("isActive", body.isActive()));
        return Map.of("message", "User status updated successfully", "user", Views.UserView.of(user));
    }

    @PostMapping("/users")
    @Transactional
    public Map<String, Object> createUser(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody NewUser body) {
        requireManagerOf(me, body.role());
        String email = body.email().toLowerCase(Locale.ROOT);
        if (users.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "A user with this email already exists");
        }
        User user = new User();
        user.setEmail(email);
        // No email service yet: the admin passes this one-off password to the user
        byte[] random = new byte[12];
        new SecureRandom().nextBytes(random);
        String temporary = Base64.getUrlEncoder().encodeToString(random);
        user.setPassword(passwords.encode(temporary));
        user.setRole(body.role());
        apply(user, body.firstName(), body.lastName(), body.phone(), body.address(), body.city(), body.state(),
                body.zipCode());
        users.save(user);
        audit(me, "CREATE_USER", "User", user.getId(), Map.of("role", body.role()));
        return Map.of("id", user.getId(), "temporaryPassword", temporary);
    }

    @PutMapping("/users/{id}")
    @Transactional
    public Map<String, Object> editUser(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody UserEdit body) {
        User user = users.findById(id).orElseThrow(() -> ApiException.notFound("User"));
        requireManagerOf(me, user.getRole());
        String email = body.email().toLowerCase(Locale.ROOT);
        if (!email.equalsIgnoreCase(user.getEmail()) && users.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "A user with this email already exists");
        }
        user.setEmail(email);
        apply(user, body.firstName(), body.lastName(), body.phone(), body.address(), body.city(), body.state(),
                body.zipCode());
        audit(me, "UPDATE_USER", "User", id, Map.of("email", email));
        return Map.of("id", id);
    }

    @PostMapping("/policies")
    @Transactional
    public Map<String, Object> createPolicy(@AuthenticationPrincipal AuthUser me,
            @Valid @RequestBody NewPolicy body) {
        requireManagerOf(me, UserRole.CLIENT);
        User client = users.findById(body.clientId())
                .filter(u -> u.isActive() && u.getRole() == UserRole.CLIENT)
                .orElseThrow(() -> ApiException.badRequest("Choose an active client"));
        if (!body.endDate().isAfter(body.startDate())) {
            throw ApiException.badRequest("End date must be after start date");
        }
        String number;
        do {
            number = body.type() + "-" + body.startDate().getYear() + "-"
                    + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT);
        } while (policies.findByPolicyNumber(number).isPresent());
        Policy policy = new Policy();
        policy.setPolicyNumber(number);
        policy.setUser(client);
        policy.setPolicyType(body.type());
        policy.setStartDate(body.startDate().atStartOfDay().toInstant(ZoneOffset.UTC));
        policy.setEndDate(body.endDate().atStartOfDay().toInstant(ZoneOffset.UTC));
        policy.setRenewalDate(policy.getEndDate());
        policy.setPremiumAmount(body.premium());
        policy.setDeductible(body.deductible());
        policy.setCoverageDetails(limit(body.coverage()));
        policy.setInsuredAssets(described(null, body.description()));
        policies.save(policy);
        audit(me, "CREATE_POLICY", "Policy", policy.getId(), Map.of("policyNumber", number));
        return Map.of("id", policy.getId(), "policyNumber", number);
    }

    @PutMapping("/policies/{id}")
    @Transactional
    public Map<String, Object> editPolicy(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody PolicyEdit body) {
        requireManagerOf(me, UserRole.CLIENT);
        Policy policy = policies.findById(id).orElseThrow(() -> ApiException.notFound("Policy"));
        policy.setPremiumAmount(body.premium());
        policy.setDeductible(body.deductible());
        if (body.coverage() != null) policy.setCoverageDetails(limit(body.coverage()));
        policy.setInsuredAssets(described(policy.getInsuredAssets(), body.description()));
        audit(me, "UPDATE_POLICY", "Policy", id, Map.of("premium", body.premium()));
        return Map.of("id", id);
    }

    @PutMapping("/policies/{id}/status")
    @Transactional
    public Map<String, Object> policyStatus(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody PolicyState body) {
        requireManagerOf(me, UserRole.CLIENT);
        Policy policy = policies.findById(id).orElseThrow(() -> ApiException.notFound("Policy"));
        policy.setStatus(body.status());
        audit(me, "UPDATE_POLICY_STATUS", "Policy", id, Map.of("status", body.status()));
        return Map.of("id", id);
    }

    /** Admins manage clients and staff; only a super admin manages admin accounts. */
    private void requireManagerOf(AuthUser me, UserRole target) {
        UserRole mine = users.getReferenceById(me.id()).getRole();
        boolean adminTarget = target == UserRole.ADMIN || target == UserRole.SUPER_ADMIN;
        if (mine != UserRole.SUPER_ADMIN && (mine != UserRole.ADMIN || adminTarget)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have permission to do this");
        }
    }

    private static void apply(User user, String firstName, String lastName, String phone, String address,
            String city, String state, String zipCode) {
        user.setFirstName(firstName);
        user.setLastName(lastName);
        user.setPhone(phone);
        user.setAddress(address);
        user.setCity(city);
        user.setState(state);
        user.setZipCode(zipCode);
    }

    private static Map<String, Object> limit(double coverage) {
        return Map.of("limit", "$" + String.format(Locale.US, "%,d", Math.round(coverage)));
    }

    private static Map<String, Object> described(Map<String, Object> assets, String description) {
        Map<String, Object> copy = assets == null ? new HashMap<>() : new HashMap<>(assets);
        if (description != null) copy.put("description", description);
        return copy;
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
