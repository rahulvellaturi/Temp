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
@Table(name = "claims")
@Getter
@Setter
public class Claim {

    @Id
    private String id = UUID.randomUUID().toString();

    private String claimNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "policyId")
    private Policy policy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "userId")
    private User user;

    private Instant incidentDate;

    private String incidentLocation;

    private String description;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    private ClaimStatus status = ClaimStatus.SUBMITTED;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assignedAdjusterId")
    private User assignedAdjuster;

    private Double payoutAmount;

    @CreationTimestamp
    private Instant submittedAt;

    @UpdateTimestamp
    private Instant updatedAt;

    @OneToMany(mappedBy = "claim")
    private List<Document> documents = new ArrayList<>();

    @OneToMany(mappedBy = "claim")
    @OrderBy("timestamp ASC")
    private List<Message> messages = new ArrayList<>();

    @OneToMany(mappedBy = "claim", cascade = CascadeType.ALL)
    private List<InvolvedParty> involvedParties = new ArrayList<>();
}
