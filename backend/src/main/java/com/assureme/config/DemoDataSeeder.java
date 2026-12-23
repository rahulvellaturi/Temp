package com.assureme.config;

import com.assureme.model.*;
import com.assureme.repository.*;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the demo logins and sample records shown on the login page. Runs only when
 * app.seed-demo-data is true (the "dev" profile); the passwords are public, so never enable it on a
 * real server. Safe to run repeatedly: existing records are left alone.
 */
@org.springframework.core.annotation.Order(0)
@Component
@ConditionalOnProperty(name = "app.seed-demo-data", havingValue = "true")
public class DemoDataSeeder implements ApplicationRunner {

    private final UserRepository users;
    private final PolicyRepository policies;
    private final ClaimRepository claims;
    private final PaymentRepository payments;
    private final MessageRepository messages;
    private final PolicyChangeRequestRepository changeRequests;
    private final PasswordEncoder passwords;

    DemoDataSeeder(UserRepository users, PolicyRepository policies, ClaimRepository claims,
            PaymentRepository payments, MessageRepository messages, PolicyChangeRequestRepository changeRequests,
            PasswordEncoder passwords) {
        this.users = users;
        this.policies = policies;
        this.claims = claims;
        this.payments = payments;
        this.messages = messages;
        this.changeRequests = changeRequests;
        this.passwords = passwords;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        user("client@assureme.com", "client123", "Demo", "Client", UserRole.CLIENT, "+1555000001");
        User john = user("john.doe@example.com", "client123", "John", "Doe", UserRole.CLIENT, "+1555123456");
        User jane = user("jane.smith@example.com", "client123", "Jane", "Smith", UserRole.CLIENT, "+1555654321");
        user("manager@assureme.com", "admin123", "Operations", "Manager", UserRole.ADMIN, "+1555000002");
        user("admin@assureme.com", "admin123", "Super", "Admin", UserRole.SUPER_ADMIN, "+1234567890");
        User adjuster = user("adjuster@assureme.com", "adjuster123", "Claims", "Adjuster",
                UserRole.CLAIMS_ADJUSTER, "+1234567891");
        user("billing@assureme.com", "billing123", "Billing", "Specialist", UserRole.BILLING_SPECIALIST,
                "+1555000003");

        user("agent@assureme.com", "agent123", "Riley", "Agent", UserRole.AGENT, "+1555000004");
        user("underwriter@assureme.com", "under123", "Uma", "Underwriter", UserRole.UNDERWRITER, "+1555000005");
        user("support@assureme.com", "support123", "Sam", "Support", UserRole.CUSTOMER_SUPPORT, "+1555000006");
        user("auditor@assureme.com", "audit123", "Avery", "Auditor", UserRole.AUDITOR, "+1555000007");

        Policy auto = policy("AUTO-2024-001", john, PolicyType.AUTO, 1200, 500,
                Map.of("liability", Map.of(
                                "bodilyInjury", "$250,000 per person / $500,000 per accident",
                                "propertyDamage", "$100,000 per accident"),
                        "comprehensive", "$50,000", "collision", "$50,000"),
                Map.of("vehicles", List.of(Map.of(
                        "year", 2020, "make", "Toyota", "model", "Camry", "vin", "1HGCM82633A123456"))));
        Policy home = policy("HOME-2024-001", jane, PolicyType.HOME, 1800, 1000,
                Map.of("dwelling", "$400,000", "personalProperty", "$200,000", "liability", "$300,000",
                        "additionalLivingExpenses", "$80,000"),
                Map.of("properties", List.of(Map.of("address", "456 Oak Avenue", "city", "San Francisco",
                        "state", "CA", "zipCode", "94102", "yearBuilt", 1995, "squareFootage", 2500))));

        Claim first = claim("CLM-2024-001", auto, john, adjuster, "2024-01-15",
                "Hollywood Blvd & Vine St, Los Angeles, CA",
                "Rear-end collision at intersection during morning traffic. Other driver ran red light.",
                ClaimStatus.UNDER_REVIEW, null);
        claim("CLM-2024-002", home, jane, adjuster, "2024-02-01", "456 Oak Avenue, San Francisco, CA",
                "Water damage from burst pipe in kitchen. Damage to flooring and cabinets.",
                ClaimStatus.APPROVED, 15000.0);

        payment("txn_1234567890", john, auto, 100, "Credit Card");
        payment("txn_0987654321", jane, home, 150, "Bank Transfer");

        if (messages.count() == 0) {
            message(john, adjuster, first,
                    "Hi, I wanted to check on the status of my claim. Do you need any additional documentation?");
            message(adjuster, john, first, "Hello John, your claim is being processed. We may need photos of the "
                    + "damage. I'll update you within 2 business days.");
        }
        if (changeRequests.count() == 0) {
            PolicyChangeRequest request = new PolicyChangeRequest();
            request.setPolicy(auto);
            request.setUser(john);
            request.setRequestType("Add Vehicle");
            request.setRequestDetails(Map.of("newVehicle", Map.of(
                    "year", 2023, "make", "Honda", "model", "Civic", "vin", "2HGFC2F59NH123456")));
            changeRequests.save(request);
        }
    }

    private User user(String email, String password, String firstName, String lastName, UserRole role,
            String phone) {
        return users.findByEmail(email).orElseGet(() -> {
            User user = new User();
            user.setEmail(email);
            user.setPassword(passwords.encode(password));
            user.setFirstName(firstName);
            user.setLastName(lastName);
            user.setRole(role);
            user.setPhone(phone);
            return users.saveAndFlush(user);
        });
    }

    private Policy policy(String number, User owner, PolicyType type, double premium, double deductible,
            Map<String, Object> coverage, Map<String, Object> assets) {
        return policies.findByPolicyNumber(number).orElseGet(() -> {
            Policy policy = new Policy();
            policy.setPolicyNumber(number);
            policy.setUser(owner);
            policy.setPolicyType(type);
            policy.setStartDate(day("2024-01-01"));
            policy.setEndDate(day("2024-12-31"));
            policy.setRenewalDate(day("2024-12-31"));
            policy.setPremiumAmount(premium);
            policy.setDeductible(deductible);
            policy.setCoverageDetails(coverage);
            policy.setInsuredAssets(assets);
            return policies.saveAndFlush(policy);
        });
    }

    private Claim claim(String number, Policy policy, User owner, User adjuster, String incidentDay,
            String location, String description, ClaimStatus status, Double payout) {
        return claims.findByClaimNumber(number).orElseGet(() -> {
            Claim claim = new Claim();
            claim.setClaimNumber(number);
            claim.setPolicy(policy);
            claim.setUser(owner);
            claim.setAssignedAdjuster(adjuster);
            claim.setIncidentDate(day(incidentDay));
            claim.setIncidentLocation(location);
            claim.setDescription(description);
            claim.setStatus(status);
            claim.setPayoutAmount(payout);
            return claims.saveAndFlush(claim);
        });
    }

    private void payment(String transactionId, User user, Policy policy, double amount, String method) {
        if (payments.existsByTransactionId(transactionId)) {
            return;
        }
        Payment payment = new Payment();
        payment.setUser(user);
        payment.setPolicy(policy);
        payment.setAmount(amount);
        payment.setStatus(PaymentStatus.COMPLETED);
        payment.setMethod(method);
        payment.setTransactionId(transactionId);
        payment.setPaymentDate(day("2024-01-01"));
        payments.save(payment);
    }

    private void message(User from, User to, Claim claim, String content) {
        Message message = new Message();
        message.setSender(from);
        message.setReceiver(to);
        message.setClaim(claim);
        message.setContent(content);
        messages.save(message);
    }

    private static Instant day(String date) {
        return Instant.parse(date + "T00:00:00Z");
    }
}
