package com.assureme.repository;

import com.assureme.model.*;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface PolicyRepository extends JpaRepository<Policy, String>, JpaSpecificationExecutor<Policy> {
    List<Policy> findByUserId(String userId);

    Optional<Policy> findByIdAndUserId(String id, String userId);

    Optional<Policy> findByPolicyNumber(String policyNumber);

    long countByStatus(PolicyStatus status);

    long countByCreatedAtGreaterThanEqual(java.time.Instant since);

    List<Policy> findTop5ByOrderByCreatedAtDesc();
}
