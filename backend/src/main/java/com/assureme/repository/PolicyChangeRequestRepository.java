package com.assureme.repository;

import com.assureme.model.*;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface PolicyChangeRequestRepository extends JpaRepository<PolicyChangeRequest, String>, JpaSpecificationExecutor<PolicyChangeRequest> {
    List<PolicyChangeRequest> findByUserIdOrderBySubmittedAtDesc(String userId);
}
