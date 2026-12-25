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
@Table(name = "users")
@Getter
@Setter
public class User {

    @Id
    private String id = UUID.randomUUID().toString();

    private String email;

    private String password;

    private String firstName;

    private String lastName;

    private String phone;

    private String address;

    private String city;

    private String state;

    private String zipCode;

    @Column(name = "isActive")
    private boolean active = true;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    private UserRole role = UserRole.CLIENT;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    @OneToOne(mappedBy = "user", fetch = FetchType.LAZY)
    private Mfa mfa;

    @OneToMany(mappedBy = "user")
    private List<Policy> policies = new ArrayList<>();

    @OneToMany(mappedBy = "user")
    private List<Claim> claims = new ArrayList<>();

    /** Comma-separated e-mail categories the user switched off. */
    private String emailOptOut = "";
}
