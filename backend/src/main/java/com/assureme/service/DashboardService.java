package com.assureme.service;

import com.assureme.model.*;
import com.assureme.repository.*;
import java.time.*;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Figures shown on the staff dashboard. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {
    private static final Set<ClaimStatus> RESOLVED =
            EnumSet.of(ClaimStatus.APPROVED, ClaimStatus.REJECTED, ClaimStatus.PAID, ClaimStatus.CLOSED);

    private final UserRepository users;
    private final PolicyRepository policies;
    private final ClaimRepository claims;
    private final PaymentRepository payments;

    private record Event(Instant at, Map<String, Object> json) {}

    public Map<String, Object> summary() {
        Instant monthStart = LocalDate.now(ZoneOffset.UTC).withDayOfMonth(1).atStartOfDay().toInstant(ZoneOffset.UTC);
        long totalUsers = users.count();
        long totalPolicies = policies.count();
        long totalClaims = claims.count();
        List<Claim> resolved = claims.findByStatusIn(RESOLVED);
        double resolutionDays = resolved.stream()
                .mapToLong(c -> Duration.between(c.getSubmittedAt(), c.getUpdatedAt()).toMillis())
                .average()
                .orElse(0) / 86_400_000;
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
        stats.put("claimResolutionRate", totalClaims == 0 ? 0 : Math.round(resolved.size() * 100.0 / totalClaims));
        stats.put("averageClaimTime", Math.round(resolutionDays));
        return Map.of("stats", stats, "recentActivity", recentActivity());
    }

    private List<Map<String, Object>> recentActivity() {
        return Stream.of(
                        users.findTop5ByOrderByCreatedAtDesc().stream().map(u -> event(u.getCreatedAt(),
                                "user-" + u.getId(), "USER_REGISTERED", "New account registered", u, null)),
                        policies.findTop5ByOrderByCreatedAtDesc().stream().map(p -> event(p.getCreatedAt(),
                                "policy-" + p.getId(), "POLICY_CREATED",
                                "Policy " + p.getPolicyNumber() + " created", p.getUser(), null)),
                        claims.findTop5ByOrderBySubmittedAtDesc().stream().map(c -> event(c.getSubmittedAt(),
                                "claim-" + c.getId(), "CLAIM_FILED", "Claim " + c.getClaimNumber() + " filed",
                                c.getUser(), null)),
                        payments.findTop5ByStatusOrderByPaymentDateDesc(PaymentStatus.COMPLETED).stream()
                                .map(p -> event(p.getPaymentDate(), "payment-" + p.getId(), "PAYMENT_RECEIVED",
                                        "Premium payment received", p.getUser(), p.getAmount())))
                .flatMap(Function.identity())
                .sorted(Comparator.comparing(Event::at).reversed())
                .limit(10)
                .map(Event::json)
                .toList();
    }

    private static Event event(Instant at, String id, String type, String description, User user, Double amount) {
        Map<String, Object> json = new LinkedHashMap<>();
        json.put("id", id);
        json.put("type", type);
        json.put("description", description);
        json.put("timestamp", at);
        json.put("user", user.getFirstName() + " " + user.getLastName());
        if (amount != null) json.put("amount", amount);
        return new Event(at, json);
    }

    /** Share of records that already existed before this month which were added during it. */
    private static long growth(long added, long total) {
        return total > added ? Math.round(added * 100.0 / (total - added)) : 0;
    }

    public Map<String, Object> analytics() {
        YearMonth current = YearMonth.now(ZoneOffset.UTC);
        Map<YearMonth, Double> byMonth = new LinkedHashMap<>();
        for (int i = 11; i >= 0; i--) byMonth.put(current.minusMonths(i), 0.0);
        payments.findAll().stream()
                .filter(p -> p.getStatus() == PaymentStatus.COMPLETED && p.getPaymentDate() != null)
                .forEach(p -> byMonth.computeIfPresent(YearMonth.from(p.getPaymentDate().atZone(ZoneOffset.UTC)),
                        (month, total) -> total + p.getAmount()));
        return Map.of(
                "revenue", byMonth.entrySet().stream()
                        .map(e -> Map.of("month", e.getKey().toString(), "amount", e.getValue())).toList(),
                "policiesByType", slices(policies.findAll().stream().map(Policy::getPolicyType)),
                "claimsByStatus", slices(claims.findAll().stream().map(Claim::getStatus)));
    }

    private static <E extends Enum<E>> List<Map<String, Object>> slices(Stream<E> values) {
        Map<E, Long> counts = new TreeMap<>();
        values.forEach(v -> counts.merge(v, 1L, Long::sum));
        return counts.entrySet().stream()
                .map(e -> Map.<String, Object>of("name", e.getKey().name(), "value", e.getValue()))
                .toList();
    }
}
