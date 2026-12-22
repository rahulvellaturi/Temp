package com.assureme.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "policy_change_requests")
@Getter
@Setter
public class PolicyChangeRequest {

    @Id
    private String id = UUID.randomUUID().toString();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "policyId")
    private Policy policy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "userId")
    private User user;

    private String requestType;

    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, Object> requestDetails;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    private ChangeRequestStatus status = ChangeRequestStatus.PENDING;

    private String adminNotes;

    @CreationTimestamp
    private Instant submittedAt;

    private Instant processedAt;

    private String processedBy;
}
