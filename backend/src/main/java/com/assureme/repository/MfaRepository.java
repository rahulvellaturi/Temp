package com.assureme.repository;

import com.assureme.model.*;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MfaRepository extends JpaRepository<Mfa, String> {
    Optional<Mfa> findByUserId(String userId);
}
