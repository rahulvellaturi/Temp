package com.assureme.repository;

import com.assureme.model.*;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ClaimRepository extends JpaRepository<Claim, String>, JpaSpecificationExecutor<Claim> {
    List<Claim> findByUserIdOrderBySubmittedAtDesc(String userId);

    Optional<Claim> findByIdAndUserId(String id, String userId);

    Optional<Claim> findByClaimNumber(String claimNumber);

    List<Claim> findByStatusIn(java.util.Collection<ClaimStatus> statuses);

    List<Claim> findTop5ByOrderBySubmittedAtDesc();
}
