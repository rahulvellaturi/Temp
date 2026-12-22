package com.assureme.repository;

import com.assureme.model.*;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BillingStatementRepository extends JpaRepository<BillingStatement, String> {
    List<BillingStatement> findByUserIdOrderByStatementDateDesc(String userId);
}
