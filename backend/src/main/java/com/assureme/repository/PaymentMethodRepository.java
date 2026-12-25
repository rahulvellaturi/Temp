package com.assureme.repository;

import com.assureme.model.PaymentMethod;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentMethodRepository extends JpaRepository<PaymentMethod, String> {
    List<PaymentMethod> findByUserIdOrderByCreatedAt(String userId);

    Optional<PaymentMethod> findByIdAndUserId(String id, String userId);
}
