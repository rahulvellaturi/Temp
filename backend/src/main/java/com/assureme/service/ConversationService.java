package com.assureme.service;

import com.assureme.dto.Views;
import com.assureme.exception.ApiException;
import com.assureme.model.*;
import com.assureme.repository.ClaimRepository;
import com.assureme.repository.MessageRepository;
import com.assureme.security.AuthUser;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The thread on a claim between its owner and the claims team. */
@Service
@RequiredArgsConstructor
@Transactional
public class ConversationService {
    private static final Set<UserRole> STAFF = Set.of(
            UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.CLAIMS_ADJUSTER, UserRole.CUSTOMER_SUPPORT);

    private final MessageRepository messages;
    private final ClaimRepository claims;
    private final UserService users;
    private final NotificationService notifier;

    @Transactional(readOnly = true)
    public Map<String, Object> thread(AuthUser me, String claimId) {
        visible(me, claimId);
        return Map.of("messages", messages
                .findAll((root, query, cb) -> cb.and(cb.equal(root.get("claim").get("id"), claimId),
                        cb.isFalse(root.get("internal"))), Sort.by("timestamp"))
                .stream()
                .map(Views.MessageView::of)
                .toList());
    }

    public Map<String, Object> send(AuthUser me, String claimId, String content) {
        Claim claim = visible(me, claimId);
        Message message = new Message();
        message.setSender(users.get(me.id()));
        message.setClaim(claim);
        message.setContent(content);
        messages.saveAndFlush(message);
        String title = "New message on " + claim.getClaimNumber();
        if (me.role() != UserRole.CLIENT) {
            notifier.toUser(claim.getUser().getId(), "CLAIM", title, content, "/client/claims");
        } else if (claim.getAssignedAdjuster() != null) {
            notifier.toUser(claim.getAssignedAdjuster().getId(), "CLAIM", title, content, "/admin/claims");
        } else {
            notifier.toRoles("CLAIM", title, content, "/admin/claims", UserRole.CLAIMS_ADJUSTER);
        }
        return thread(me, claimId);
    }

    private Claim visible(AuthUser me, String claimId) {
        return claims.findById(claimId)
                .filter(c -> STAFF.contains(me.role()) || c.getUser().getId().equals(me.id()))
                .orElseThrow(() -> ApiException.notFound("Claim"));
    }
}
