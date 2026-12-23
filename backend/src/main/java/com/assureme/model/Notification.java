package com.assureme.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "notifications")
@Getter
@Setter
public class Notification {

    @Id
    private String id = UUID.randomUUID().toString();

    private String userId;

    private String type;

    private String title;

    private String message;

    private String link;

    @Column(name = "isRead")
    private boolean read;

    @CreationTimestamp
    private Instant createdAt;
}
