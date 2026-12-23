package com.assureme.web;

import com.assureme.model.Policy;
import com.assureme.model.PolicyStatus;
import com.assureme.repository.PolicyRepository;
import java.time.Duration;
import java.time.Instant;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Moves policies to "pending renewal" 30 days before they end, and to "expired" afterwards. */
@Component
public class PolicyLifecycle {

    private final PolicyRepository policies;

    PolicyLifecycle(PolicyRepository policies) {
        this.policies = policies;
    }

    @Scheduled(initialDelay = 5_000, fixedDelay = 3_600_000)
    @Transactional
    public void refresh() {
        Instant now = Instant.now();
        for (Policy policy : policies.findAll()) {
            PolicyStatus status = policy.getStatus();
            if (status == PolicyStatus.CANCELLED || policy.getEndDate() == null) {
                continue;
            }
            policy.setStatus(policy.getEndDate().isBefore(now) ? PolicyStatus.EXPIRED
                    : policy.getEndDate().isBefore(now.plus(Duration.ofDays(30))) ? PolicyStatus.PENDING_RENEWAL
                            : PolicyStatus.ACTIVE);
        }
    }
}
