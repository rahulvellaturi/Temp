package com.assureme.config;

import com.assureme.model.*;
import com.assureme.repository.*;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * A larger demo book of business, dated relative to today: realistic products, customers, claims and
 * twelve months of premiums. Fictional people and figures. Dev profile only.
 */
@Component
@Order(1)
@ConditionalOnProperty(name = "app.seed-portfolio", havingValue = "true")
public class PortfolioSeeder implements ApplicationRunner {

    private record Product(String code, PolicyType type, String plan, double premium, double deductible,
            String limit, String insured, Map<String, Object> extras) {}

    private static final List<Product> PRODUCTS = List.of(
            new Product("AUTO", PolicyType.AUTO, "Personal Auto - Full Coverage", 1680, 500, "$300,000",
                    "2023 Honda CR-V", Map.of("bodilyInjury", "100/300", "propertyDamage", "$100,000",
                            "uninsuredMotorist", "Included", "roadside", "24/7")),
            new Product("HOME", PolicyType.HOME, "Homeowners HO-3", 1950, 1500, "$450,000",
                    "Single-family home", Map.of("dwelling", "$450,000", "personalProperty", "$225,000",
                            "liability", "$300,000", "lossOfUse", "$90,000")),
            new Product("RENT", PolicyType.HOME, "Renters HO-4", 216, 500, "$100,000",
                    "Apartment contents", Map.of("personalProperty", "$40,000", "liability", "$100,000")),
            new Product("LIFE", PolicyType.LIFE, "20-Year Term Life", 420, 0, "$500,000",
                    "Insured person", Map.of("term", "20 years", "accidentalDeath", "Rider included")),
            new Product("HLTH", PolicyType.HEALTH, "Silver PPO Health Plan", 5400, 3000, "$1,000,000",
                    "Member and family", Map.of("outOfPocketMax", "$8,700", "primaryCare", "$30 copay",
                            "specialist", "$60 copay")),
            new Product("UMBR", PolicyType.OTHER, "Personal Umbrella", 380, 0, "$1,000,000",
                    "Household liability", Map.of("requires", "Auto and home policies")),
            new Product("PET", PolicyType.OTHER, "Pet Accident and Illness", 540, 250, "$10,000",
                    "Family dog", Map.of("reimbursement", "80%")),
            new Product("TRVL", PolicyType.OTHER, "Annual Multi-Trip Travel", 265, 100, "$50,000",
                    "Trips up to 45 days", Map.of("medical", "$50,000", "cancellation", "$5,000")),
            new Product("BOP", PolicyType.OTHER, "Business Owner's Policy", 2400, 1000, "$2,000,000",
                    "Neighborhood bakery", Map.of("generalLiability", "$1,000,000 per occurrence",
                            "businessIncome", "12 months")));

    private static final String[][] PEOPLE = {
            {"Maria", "Garcia", "Austin", "TX"}, {"David", "Kim", "Seattle", "WA"},
            {"Priya", "Patel", "Edison", "NJ"}, {"Marcus", "Johnson", "Atlanta", "GA"},
            {"Sofia", "Rossi", "Boston", "MA"}, {"Liam", "O'Connor", "Chicago", "IL"},
            {"Aisha", "Rahman", "Columbus", "OH"}, {"Noah", "Williams", "Denver", "CO"},
            {"Mei", "Chen", "San Jose", "CA"}, {"Lucas", "Silva", "Miami", "FL"},
            {"Hannah", "Schmidt", "Portland", "OR"}, {"Omar", "Haddad", "Phoenix", "AZ"}};

    private static final String[][] LOSSES = {
            {"AUTO", "Windshield cracked by road debris on the highway."},
            {"HOME", "Hail damaged the roof and two skylights."},
            {"RENT", "Laptop and camera stolen during a break-in."},
            {"HLTH", "Emergency room visit after a cycling fall."},
            {"PET", "Dog swallowed a toy and needed surgery."},
            {"BOP", "Oven fire closed the kitchen for a week."},
            {"TRVL", "Trip cancelled after a documented illness."},
            {"AUTO", "Parked car was hit and the other driver left."}};

    private final UserRepository users;
    private final PolicyRepository policies;
    private final ClaimRepository claims;
    private final PaymentRepository payments;
    private final BillingStatementRepository statements;
    private final PasswordEncoder passwords;

    PortfolioSeeder(UserRepository users, PolicyRepository policies, ClaimRepository claims,
            PaymentRepository payments, BillingStatementRepository statements, PasswordEncoder passwords) {
        this.users = users;
        this.policies = policies;
        this.claims = claims;
        this.payments = payments;
        this.statements = statements;
        this.passwords = passwords;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        // Separate from the check below so databases that were seeded earlier get these too
        addStarterPolicies();
        if (policies.findByPolicyNumber("AUTO-DEMO-001").isPresent()) {
            return;
        }
        User adjuster = users.findByEmail("adjuster@assureme.com").orElse(null);
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        Map<String, List<Policy>> byCode = new HashMap<>();

        // John gets a full household so one login shows every kind of screen
        User john = users.findByEmail("john.doe@example.com").orElseThrow();
        List<User> clients = new ArrayList<>();
        for (String[] p : PEOPLE) {
            String email = (p[0] + "." + p[1].replace("'", "")).toLowerCase(Locale.ROOT) + "@example.com";
            clients.add(user(email, "client123", p[0], p[1], UserRole.CLIENT, p[2], p[3]));
        }

        Map<String, Integer> counters = new HashMap<>();
        int index = 0;
        for (String code : List.of("AUTO", "HOME", "LIFE", "HLTH", "PET", "UMBR")) {
            policy(code, john, today.minusMonths(2 + index++), byCode, counters);
        }
        for (int i = 0; i < clients.size(); i++) {
            for (int k = 0; k < 2; k++) {
                Product product = PRODUCTS.get((i + k * 4) % PRODUCTS.size());
                // Spread start dates so some are up for renewal and a few have lapsed
                policy(product.code(), clients.get(i), today.minusDays(20L + (i * 61L + k * 137L) % 390),
                        byCode, counters);
            }
        }

        // Several wait for review, so the demo always has claims to decide
        ClaimStatus[] stages = {ClaimStatus.UNDER_REVIEW, ClaimStatus.UNDER_REVIEW, ClaimStatus.SUBMITTED,
                ClaimStatus.UNDER_REVIEW, ClaimStatus.APPROVED, ClaimStatus.UNDER_REVIEW, ClaimStatus.PAID,
                ClaimStatus.REJECTED};
        for (int i = 0; i < LOSSES.length; i++) {
            List<Policy> matching = byCode.getOrDefault(LOSSES[i][0], List.of());
            if (matching.isEmpty()) {
                continue;
            }
            Policy policy = matching.get(i % matching.size());
            Claim claim = new Claim();
            claim.setClaimNumber("CLM-DEMO-%03d".formatted(i + 1));
            claim.setPolicy(policy);
            claim.setUser(policy.getUser());
            claim.setStatus(stages[i % stages.length]);
            claim.setAssignedAdjuster(claim.getStatus() == ClaimStatus.SUBMITTED ? null : adjuster);
            claim.setIncidentDate(at(today.minusDays(5 + i * 9L)));
            claim.setIncidentLocation(policy.getUser().getCity() == null ? "Los Angeles, CA"
                    : policy.getUser().getCity() + ", " + policy.getUser().getState());
            claim.setDescription(LOSSES[i][1]);
            if (claim.getStatus() == ClaimStatus.APPROVED || claim.getStatus() == ClaimStatus.PAID
                    || claim.getStatus() == ClaimStatus.CLOSED) {
                claim.setPayoutAmount(900.0 + i * 1350);
            }
            claims.save(claim);
        }

        int txn = 0;
        for (List<Policy> group : byCode.values()) {
            for (Policy policy : group) {
                double monthly = Math.round(policy.getPremiumAmount() / 12 * 100) / 100.0;
                for (int month = 11; month >= 0; month--) {
                    LocalDate paidOn = today.minusMonths(month).minusDays(txn % 20);
                    if (at(paidOn).isBefore(policy.getStartDate())) {
                        continue;
                    }
                    Payment payment = new Payment();
                    payment.setUser(policy.getUser());
                    payment.setPolicy(policy);
                    payment.setAmount(monthly);
                    payment.setStatus(PaymentStatus.COMPLETED);
                    payment.setMethod(txn % 3 == 0 ? "Bank Transfer" : "Credit Card");
                    payment.setTransactionId("txn_demo_" + txn++);
                    payment.setPaymentDate(at(paidOn));
                    payments.save(payment);
                }
                if (policy.getEndDate().isAfter(Instant.now())) {
                    BillingStatement due = new BillingStatement();
                    due.setUser(policy.getUser());
                    due.setPolicy(policy);
                    due.setAmountDue(monthly);
                    due.setDueDate(at(today.plusDays(3 + txn % 25)));
                    statements.save(due);
                }
            }
        }
    }

    /** Gives the plain "Client" demo login one policy of each main kind, each with a premium due. */
    private void addStarterPolicies() {
        if (policies.findByPolicyNumber("AUTO-DEMO-101").isPresent()) {
            return;
        }
        users.findByEmail("client@assureme.com").ifPresent(client -> {
            LocalDate today = LocalDate.now(ZoneOffset.UTC);
            Map<String, List<Policy>> added = new LinkedHashMap<>();
            Map<String, Integer> numbering = new HashMap<>(Map.of("AUTO", 100, "HOME", 100, "LIFE", 100, "HLTH", 100));
            int month = 1;
            for (String code : List.of("AUTO", "HOME", "LIFE", "HLTH")) {
                policy(code, client, today.minusMonths(month++), added, numbering);
            }
            int days = 5;
            for (List<Policy> group : added.values()) {
                Policy policy = group.get(0);
                BillingStatement due = new BillingStatement();
                due.setUser(client);
                due.setPolicy(policy);
                due.setAmountDue(Math.round(policy.getPremiumAmount() / 12 * 100) / 100.0);
                due.setDueDate(at(today.plusDays(days += 4)));
                statements.save(due);
            }
        });
    }

    private void policy(String code, User owner, LocalDate start, Map<String, List<Policy>> byCode,
            Map<String, Integer> counters) {
        Product product = PRODUCTS.stream().filter(p -> p.code().equals(code)).findFirst().orElseThrow();
        int number = counters.merge(code, 1, Integer::sum);
        Policy policy = new Policy();
        policy.setPolicyNumber("%s-DEMO-%03d".formatted(code, number));
        policy.setUser(owner);
        policy.setPolicyType(product.type());
        policy.setStartDate(at(start));
        policy.setEndDate(at(start.plusYears(1)));
        policy.setRenewalDate(at(start.plusYears(1)));
        policy.setPremiumAmount(product.premium());
        policy.setDeductible(product.deductible());
        Map<String, Object> coverage = new LinkedHashMap<>(product.extras());
        coverage.put("limit", product.limit());
        coverage.put("description", product.plan() + " - " + product.insured());
        policy.setCoverageDetails(coverage);
        byCode.computeIfAbsent(code, c -> new ArrayList<>()).add(policies.save(policy));
    }

    private User user(String email, String password, String first, String last, UserRole role, String city,
            String state) {
        return users.findByEmail(email).orElseGet(() -> {
            User user = new User();
            user.setEmail(email);
            user.setPassword(passwords.encode(password));
            user.setFirstName(first);
            user.setLastName(last);
            user.setRole(role);
            user.setCity(city);
            user.setState(state);
            return users.saveAndFlush(user);
        });
    }

    private static Instant at(LocalDate date) {
        return date.atStartOfDay().toInstant(ZoneOffset.UTC);
    }
}
