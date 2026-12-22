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
@Table(name = "policies")
@Getter
@Setter
public class Policy {

    @Id
    private String id = UUID.randomUUID().toString();

    private String policyNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "userId")
    private User user;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    private PolicyType policyType;

    private Instant startDate;

    private Instant endDate;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    private PolicyStatus status = PolicyStatus.ACTIVE;

    private Double premiumAmount;

    private Double deductible;

    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, Object> coverageDetails;

    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, Object> insuredAssets;

    private Instant renewalDate;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    @OneToMany(mappedBy = "policy")
    private List<Claim> claims = new ArrayList<>();

    @OneToMany(mappedBy = "policy")
    private List<Payment> payments = new ArrayList<>();

    @OneToMany(mappedBy = "policy")
    private List<Document> documents = new ArrayList<>();

    @OneToMany(mappedBy = "policy")
    @OrderBy("submittedAt DESC")
    private List<PolicyChangeRequest> changeRequests = new ArrayList<>();
}
