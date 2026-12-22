package com.assureme.repository;

import com.assureme.model.*;
import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRepository extends JpaRepository<Payment, String> {
    List<Payment> findByUserIdOrderByPaymentDateDesc(String userId);

    boolean existsByTransactionId(String transactionId);

    List<Payment> findTop5ByStatusOrderByPaymentDateDesc(PaymentStatus status);

    @Query("select coalesce(sum(p.amount), 0) from Payment p where p.status = ?1 and p.paymentDate >= ?2")
    double sumAmount(PaymentStatus status, java.time.Instant since);
}
