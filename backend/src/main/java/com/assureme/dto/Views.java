package com.assureme.dto;

import com.assureme.model.*;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * JSON shapes returned by the API. Entities are never serialised directly, so passwords and MFA
 * secrets cannot leak. Related records are included only where an endpoint asks for them.
 */
public final class Views {

    private Views() {}

    public record Person(String firstName, String lastName, String email) {
        public static Person of(User u) {
            return u == null ? null : new Person(u.getFirstName(), u.getLastName(), u.getEmail());
        }
    }

    public record Participant(String firstName, String lastName, UserRole role) {
        public static Participant of(User u) {
            return u == null ? null : new Participant(u.getFirstName(), u.getLastName(), u.getRole());
        }
    }

    public record PolicyRef(String policyNumber, PolicyType policyType) {
        public static PolicyRef of(Policy p) {
            return p == null ? null : new PolicyRef(p.getPolicyNumber(), p.getPolicyType());
        }
    }

    public record ClaimRef(String claimNumber) {
        public static ClaimRef of(Claim c) {
            return c == null ? null : new ClaimRef(c.getClaimNumber());
        }
    }

    public record MfaView(String id, MfaMethod method, @JsonProperty("isEnabled") boolean enabled) {}

    public record UserView(
            String id, String email, String firstName, String lastName, String phone, String address,
            String city, String state, String zipCode, @JsonProperty("isActive") boolean active, UserRole role,
            Instant createdAt, Instant updatedAt,
            @JsonInclude(JsonInclude.Include.NON_NULL) MfaView mfa) {

        public static UserView of(User u) {
            return of(u, null);
        }

        public static UserView of(User u, Mfa m) {
            return new UserView(u.getId(), u.getEmail(), u.getFirstName(), u.getLastName(), u.getPhone(),
                    u.getAddress(), u.getCity(), u.getState(), u.getZipCode(), u.isActive(), u.getRole(),
                    u.getCreatedAt(), u.getUpdatedAt(),
                    m == null ? null : new MfaView(m.getId(), m.getMethod(), m.isEnabled()));
        }
    }

    public record PolicyView(
            String id, String policyNumber, String userId, PolicyType policyType, Instant startDate,
            Instant endDate, PolicyStatus status, Double premiumAmount, Double deductible,
            Map<String, Object> coverageDetails, Map<String, Object> insuredAssets, Instant renewalDate,
            Instant createdAt, Instant updatedAt,
            @JsonInclude(JsonInclude.Include.NON_NULL) Person user,
            @JsonInclude(JsonInclude.Include.NON_NULL) List<DocumentView> documents,
            @JsonInclude(JsonInclude.Include.NON_NULL) List<?> claims,
            @JsonInclude(JsonInclude.Include.NON_NULL) List<PaymentView> payments,
            @JsonInclude(JsonInclude.Include.NON_NULL) List<ChangeRequestView> changeRequests) {

        public static PolicyView of(Policy p, Person user, List<DocumentView> documents, List<?> claims,
                List<PaymentView> payments, List<ChangeRequestView> changeRequests) {
            return new PolicyView(p.getId(), p.getPolicyNumber(), p.getUser().getId(), p.getPolicyType(),
                    p.getStartDate(), p.getEndDate(), p.getStatus(), p.getPremiumAmount(), p.getDeductible(),
                    p.getCoverageDetails(), p.getInsuredAssets(), p.getRenewalDate(), p.getCreatedAt(),
                    p.getUpdatedAt(), user, documents, claims, payments, changeRequests);
        }

        public static PolicyView of(Policy p) {
            return of(p, null, null, null, null, null);
        }
    }

    public record PartyView(String id, String claimId, String name, String contact, String role) {
        public static PartyView of(InvolvedParty p) {
            return new PartyView(p.getId(), p.getClaim().getId(), p.getName(), p.getContact(), p.getRole());
        }
    }

    public record ClaimView(
            String id, String claimNumber, String policyId, String userId, Instant incidentDate,
            String incidentLocation, String description, ClaimStatus status, String assignedAdjusterId,
            Double payoutAmount, Instant submittedAt, Instant updatedAt,
            @JsonInclude(JsonInclude.Include.NON_NULL) PolicyRef policy,
            @JsonInclude(JsonInclude.Include.NON_NULL) Person user,
            @JsonInclude(JsonInclude.Include.NON_NULL) Person assignedAdjuster,
            @JsonInclude(JsonInclude.Include.NON_NULL) List<DocumentView> documents,
            @JsonInclude(JsonInclude.Include.NON_NULL) List<MessageView> messages,
            @JsonInclude(JsonInclude.Include.NON_NULL) List<PartyView> involvedParties) {

        public static ClaimView of(Claim c, PolicyRef policy, Person user, Person adjuster,
                List<DocumentView> documents, List<MessageView> messages, List<PartyView> parties) {
            return new ClaimView(c.getId(), c.getClaimNumber(), c.getPolicy().getId(), c.getUser().getId(),
                    c.getIncidentDate(), c.getIncidentLocation(), c.getDescription(), c.getStatus(),
                    c.getAssignedAdjuster() == null ? null : c.getAssignedAdjuster().getId(),
                    c.getPayoutAmount(), c.getSubmittedAt(), c.getUpdatedAt(),
                    policy, user, adjuster, documents, messages, parties);
        }

        public static ClaimView of(Claim c) {
            return of(c, null, null, null, null, null, null);
        }
    }

    public record PaymentView(
            String id, String userId, String policyId, Double amount, Instant paymentDate, PaymentStatus status,
            String method, String transactionId, Instant createdAt, Instant updatedAt,
            @JsonInclude(JsonInclude.Include.NON_NULL) PolicyRef policy) {

        public static PaymentView of(Payment p, PolicyRef policy) {
            return new PaymentView(p.getId(), p.getUser().getId(),
                    p.getPolicy() == null ? null : p.getPolicy().getId(), p.getAmount(), p.getPaymentDate(),
                    p.getStatus(), p.getMethod(), p.getTransactionId(), p.getCreatedAt(), p.getUpdatedAt(), policy);
        }
    }

    public record StatementView(
            String id, String userId, String policyId, Instant statementDate, Instant dueDate, Double amountDue,
            @JsonProperty("isPaid") boolean paid, String documentUrl, Instant createdAt, Instant updatedAt,
            PolicyRef policy) {

        public static StatementView of(BillingStatement s) {
            return new StatementView(s.getId(), s.getUser().getId(),
                    s.getPolicy() == null ? null : s.getPolicy().getId(), s.getStatementDate(), s.getDueDate(),
                    s.getAmountDue(), s.isPaid(), s.getDocumentUrl(), s.getCreatedAt(), s.getUpdatedAt(),
                    PolicyRef.of(s.getPolicy()));
        }
    }

    public record DocumentView(
            String id, String filename, String fileType, int fileSize, String url, String userId, String policyId,
            String claimId, DocumentType documentType, Instant uploadedAt, String uploadedBy, boolean favorite,
            @JsonInclude(JsonInclude.Include.NON_NULL) PolicyRef policy,
            @JsonInclude(JsonInclude.Include.NON_NULL) ClaimRef claim) {

        public static DocumentView of(Document d, PolicyRef policy, ClaimRef claim) {
            return new DocumentView(d.getId(), d.getFilename(), d.getFileType(), d.getFileSize(), d.getUrl(),
                    d.getUser().getId(), d.getPolicy() == null ? null : d.getPolicy().getId(),
                    d.getClaim() == null ? null : d.getClaim().getId(), d.getDocumentType(), d.getUploadedAt(),
                    d.getUploadedBy(), d.isFavorite(), policy, claim);
        }

        public static DocumentView of(Document d) {
            return of(d, null, null);
        }
    }

    public record MessageView(
            String id, String senderId, String receiverId, String claimId, String content, Instant timestamp,
            @JsonProperty("isRead") boolean read, @JsonProperty("isInternal") boolean internal,
            @JsonInclude(JsonInclude.Include.NON_NULL) Participant sender,
            @JsonInclude(JsonInclude.Include.NON_NULL) Participant receiver,
            @JsonInclude(JsonInclude.Include.NON_NULL) ClaimRef claim) {

        public static MessageView of(Message m) {
            return new MessageView(m.getId(), m.getSender().getId(),
                    m.getReceiver() == null ? null : m.getReceiver().getId(),
                    m.getClaim() == null ? null : m.getClaim().getId(), m.getContent(), m.getTimestamp(),
                    m.isRead(), m.isInternal(), Participant.of(m.getSender()), Participant.of(m.getReceiver()),
                    ClaimRef.of(m.getClaim()));
        }
    }

    public record ChangeRequestView(
            String id, String policyId, String userId, String requestType, Map<String, Object> requestDetails,
            ChangeRequestStatus status, String adminNotes, Instant submittedAt, Instant processedAt,
            String processedBy,
            @JsonInclude(JsonInclude.Include.NON_NULL) Person user,
            @JsonInclude(JsonInclude.Include.NON_NULL) Object policy) {

        public static ChangeRequestView of(PolicyChangeRequest r, Person user, Object policy) {
            return new ChangeRequestView(r.getId(), r.getPolicy().getId(), r.getUser().getId(), r.getRequestType(),
                    r.getRequestDetails(), r.getStatus(), r.getAdminNotes(), r.getSubmittedAt(),
                    r.getProcessedAt(), r.getProcessedBy(), user, policy);
        }
    }
}
