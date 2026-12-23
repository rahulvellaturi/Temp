package com.assureme.repository;

import com.assureme.model.Notification;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface NotificationRepository extends JpaRepository<Notification, String> {
    List<Notification> findTop30ByUserIdOrderByCreatedAtDesc(String userId);

    @Modifying
    @Query("update Notification n set n.read = true where n.userId = ?1 and n.read = false")
    void markAllRead(String userId);
}
