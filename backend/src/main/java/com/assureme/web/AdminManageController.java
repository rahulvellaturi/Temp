package com.assureme.web;

import com.assureme.model.*;
import com.assureme.repository.*;
import com.assureme.security.AuthUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** Creating and editing accounts and policies. Only ADMIN and SUPER_ADMIN may use these. */
@RestController
@RequestMapping("/api/admin")
public class AdminManageController {

    public record NewUser(@NotBlank @Email String email, @NotBlank @Size(min = 8) String password,
            @NotBlank String firstName, @NotBlank String lastName, @NotNull UserRole role, String phone,
            String address, String city, String state, String zipCode) {}

    public record UserChanges(@NotBlank @Email String email, @NotBlank String firstName,
            @NotBlank String lastName, String phone, String address, String city, String state, String zipCode) {}

    public record NewPolicy(@NotBlank String userId, @NotNull PolicyType policyType,
            @NotNull @PositiveOrZero Double premiumAmount, @NotNull @PositiveOrZero Double deductible,
            @NotNull @Positive Double coverage, @NotNull LocalDate startDate, @NotNull LocalDate endDate,
            @NotBlank String description) {}

    public record PolicyChanges(@NotNull @PositiveOrZero Double premiumAmount,
            @NotNull @PositiveOrZero Double deductible, @NotNull @Positive Double coverage,
            @NotBlank String description) {}

    public record NewStatus(@NotNull PolicyStatus status) {}

    private final UserRepository users;
    private final PolicyRepository policies;
    private final AuditLogRepository auditLogs;
    private final PasswordEncoder passwords;

    private final Notifier notifier;

    AdminManageController(UserRepository users, PolicyRepository policies, AuditLogRepository auditLogs,
            PasswordEncoder passwords, Notifier notifier) {
        this.notifier = notifier;
        this.users = users;
        this.policies = policies;
        this.auditLogs = auditLogs;
        this.passwords = passwords;
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> createUser(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody NewUser body) {
        requireManager(me);
        requireSuperAdminFor(me, body.role());
        String email = body.email().toLowerCase(Locale.ROOT);
        requireFreeEmail(email);
        User user = new User();
        user.setEmail(email);
        user.setPassword(passwords.encode(body.password()));
        user.setRole(body.role());
        apply(user, body.firstName(), body.lastName(), body.phone(), body.address(), body.city(), body.state(),
                body.zipCode());
        users.saveAndFlush(user);
        audit(me, "CREATE_USER", "User", user.getId());
        return Map.of("user", Views.UserView.of(user));
    }

    @PutMapping("/users/{id}")
    @Transactional
    public Map<String, Object> updateUser(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody UserChanges body) {
        requireManager(me);
        User user = users.findById(id).orElseThrow(() -> ApiException.notFound("User"));
        if (!user.getId().equals(me.id())) {
            requireSuperAdminFor(me, user.getRole());
        }
        String email = body.email().toLowerCase(Locale.ROOT);
        if (!email.equals(user.getEmail())) {
            requireFreeEmail(email);
            user.setEmail(email);
        }
        apply(user, body.firstName(), body.lastName(), body.phone(), body.address(), body.city(), body.state(),
                body.zipCode());
        users.flush();
        audit(me, "UPDATE_USER", "User", id);
        return Map.of("user", Views.UserView.of(user));
    }

    @PostMapping("/policies")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String, Object> createPolicy(@AuthenticationPrincipal AuthUser me,
            @Valid @RequestBody NewPolicy body) {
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
        policy.setStartDate(body.startDate().atStartOfDay().toInstant(ZoneOffset.UTC));
        policy.setEndDate(body.endDate().atStartOfDay().toInstant(ZoneOffset.UTC));
        policy.setRenewalDate(policy.getEndDate());
        apply(policy, body.premiumAmount(), body.deductible(), body.coverage(), body.description());
        policies.saveAndFlush(policy);
        audit(me, "CREATE_POLICY", "Policy", policy.getId());
        notifier.toUser(client.getId(), "POLICY", "New policy issued",
                "Your policy " + policy.getPolicyNumber() + " is now on your account.", "/client/policies");
        return Map.of("policy", Views.PolicyView.of(policy));
    }

    @PutMapping("/policies/{id}")
    @Transactional
    public Map<String, Object> updatePolicy(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody PolicyChanges body) {
        Policy policy = policy(id);
        apply(policy, body.premiumAmount(), body.deductible(), body.coverage(), body.description());
        policies.flush();
        audit(me, "UPDATE_POLICY", "Policy", id);
        return Map.of("policy", Views.PolicyView.of(policy));
    }

    @PutMapping("/policies/{id}/status")
    @Transactional
    public Map<String, Object> policyStatus(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody NewStatus body) {
        Policy policy = policy(id);
        policy.setStatus(body.status());
        policies.flush();
        audit(me, "UPDATE_POLICY_STATUS", "Policy", id);
        notifier.toUser(policy.getUser().getId(), "POLICY", "Policy status changed",
                "Policy " + policy.getPolicyNumber() + " is now " + Notifier.words(body.status()) + ".",
                "/client/policies");
        return Map.of("policy", Views.PolicyView.of(policy));
    }

    private Policy policy(String id) {
        return policies.findById(id).orElseThrow(() -> ApiException.notFound("Policy"));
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

    private void requireFreeEmail(String email) {
        if (users.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "User already exists");
        }
    }

    private static void requireManager(AuthUser me) {
        if (me.role() != UserRole.ADMIN && me.role() != UserRole.SUPER_ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only administrators can change accounts and policies");
        }
    }

    /** Administrator accounts can only be created or changed by a super administrator. */
    private static void requireSuperAdminFor(AuthUser me, UserRole target) {
        if ((target == UserRole.ADMIN || target == UserRole.SUPER_ADMIN) && me.role() != UserRole.SUPER_ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only a super administrator can manage administrators");
        }
    }

    private void audit(AuthUser admin, String action, String type, String targetId) {
        AuditLog entry = new AuditLog();
        entry.setAdminUser(users.getReferenceById(admin.id()));
        entry.setAction(action);
        entry.setTargetType(type);
        entry.setTargetId(targetId);
        auditLogs.save(entry);
    }
}
