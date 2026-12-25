package com.assureme.dto;

import com.assureme.model.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** Bodies the API accepts. */
public final class Requests {
    private Requests() {}

    public record Register(@NotBlank @Email String email, @NotBlank @Size(min = 8) String password,
            @NotBlank String firstName, @NotBlank String lastName, String phone, String address, String city,
            String state, String zipCode) {}

    public record Login(@NotBlank @Email String email, @NotBlank String password, String mfaToken) {}

    public record ChangePassword(@NotBlank String currentPassword, @NotBlank @Size(min = 8) String newPassword) {}

    public record ForgotPassword(@NotBlank @Email String email) {}

    public record ResetPassword(@NotBlank String token, @NotBlank @Size(min = 8) String password) {}

    public record MfaToken(@NotBlank String token) {}

    /** Absent fields are left unchanged. */
    public record ProfileUpdate(@Size(min = 1) String firstName, @Size(min = 1) String lastName, String phone,
            String address, String city, String state, String zipCode) {}

    public record NewUser(@NotBlank @Email String email, @NotBlank @Size(min = 8) String password,
            @NotBlank String firstName, @NotBlank String lastName, @NotNull UserRole role, String phone,
            String address, String city, String state, String zipCode) {}

    public record UserChanges(@NotBlank @Email String email, @NotBlank String firstName,
            @NotBlank String lastName, String phone, String address, String city, String state, String zipCode) {}

    public record UserStatus(@NotNull Boolean isActive) {}

    public record NewPolicy(@NotBlank String userId, @NotNull PolicyType policyType,
            @NotNull @PositiveOrZero Double premiumAmount, @NotNull @PositiveOrZero Double deductible,
            @NotNull @Positive Double coverage, @NotNull LocalDate startDate, @NotNull LocalDate endDate,
            @NotBlank String description) {}

    public record PolicyChanges(@NotNull @PositiveOrZero Double premiumAmount,
            @NotNull @PositiveOrZero Double deductible, @NotNull @Positive Double coverage,
            @NotBlank String description) {}

    public record NewPolicyStatus(@NotNull PolicyStatus status) {}

    public record NewChangeRequest(@NotBlank String requestType, @NotNull Map<String, Object> requestDetails) {}

    public record RequestDecision(@NotNull ChangeRequestStatus status, String adminNotes) {}

    public record QuoteRequest(@NotBlank String product, @NotBlank String details) {}

    public record Party(@NotBlank String name, String contact, String role) {}

    public record NewClaim(@NotBlank String policyId, @NotBlank String incidentDate,
            @NotBlank String incidentLocation, @NotBlank @Size(min = 10) String description,
            List<@Valid Party> involvedParties) {}

    public record ClaimDecision(@NotNull ClaimStatus status, @Positive Double payoutAmount) {}

    public record Adjuster(@NotBlank String adjusterId) {}

    public record NewPayment(String policyId, @NotNull @Positive Double amount,
            @NotBlank String paymentMethodToken) {}

    public record NewPaymentMethod(@NotBlank String nickname, @NotBlank @Pattern(regexp = "\\d{4}") String lastFour,
            @Min(1) @Max(12) int expiryMonth, @Min(2000) @Max(2100) int expiryYear) {}

    public record Favorite(boolean favorite) {}

    public record NewMessage(String receiverId, String claimId, @NotBlank String content) {}
}
