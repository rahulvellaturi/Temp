package com.assureme.repository;

import com.assureme.model.*;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface UserRepository extends JpaRepository<User, String>, JpaSpecificationExecutor<User> {
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    long countByActiveTrue();

    long countByCreatedAtGreaterThanEqual(java.time.Instant since);

    java.util.List<User> findTop5ByOrderByCreatedAtDesc();
    java.util.List<User> findByRoleInAndActiveTrue(java.util.Collection<UserRole> roles);
}
