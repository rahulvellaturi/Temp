package com.assureme.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "payment_methods")
@Getter
@Setter
public class PaymentMethod {

    @Id
    private String id = UUID.randomUUID().toString();

    private String userId;

    private String nickname;

    private String lastFour;

    private int expiryMonth;

    private int expiryYear;

    @CreationTimestamp
    private Instant createdAt;
}
