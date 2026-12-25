package com.assureme.service;

import com.assureme.dto.Requests;
import com.assureme.dto.Views;
import com.assureme.exception.ApiException;
import com.assureme.model.Message;
import com.assureme.repository.MessageRepository;
import com.assureme.security.AuthUser;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class MessageService {
    private final MessageRepository messages;
    private final UserService users;
    private final ClaimService claims;

    @Transactional(readOnly = true)
    public Map<String, Object> mine(AuthUser me, String claimId, boolean unreadOnly) {
        Specification<Message> filter = (root, query, cb) -> {
            Predicate received = cb.equal(root.get("receiver").get("id"), me.id());
            List<Predicate> where = new ArrayList<>();
            where.add(unreadOnly ? received : cb.or(cb.equal(root.get("sender").get("id"), me.id()), received));
            where.add(cb.isFalse(root.get("internal")));
            if (claimId != null) where.add(cb.equal(root.get("claim").get("id"), claimId));
            if (unreadOnly) where.add(cb.isFalse(root.get("read")));
            return cb.and(where.toArray(Predicate[]::new));
        };
        return Map.of("messages", messages.findAll(filter, Sort.by(Sort.Direction.DESC, "timestamp")).stream()
                .map(Views.MessageView::of)
                .toList());
    }

    public Map<String, Object> send(AuthUser me, Requests.NewMessage body) {
        Message message = new Message();
        message.setSender(users.get(me.id()));
        if (body.receiverId() != null) {
            message.setReceiver(users.get(body.receiverId()));
        }
        if (body.claimId() != null) {
            message.setClaim(claims.owned(body.claimId(), me));
        }
        message.setContent(body.content());
        return Map.of("message", "Message sent successfully", "messageData",
                Views.MessageView.of(messages.saveAndFlush(message)));
    }

    public Map<String, Object> markRead(AuthUser me, String id) {
        Message message = messages.findById(id)
                .filter(m -> !m.isInternal())
                .filter(m -> m.getSender().getId().equals(me.id()) || isReceiver(m, me))
                .orElseThrow(() -> ApiException.notFound("Message"));
        boolean receiver = isReceiver(message, me);
        if (receiver) {
            message.setRead(true);
            message = messages.saveAndFlush(message);
        }
        return Map.of("message",
                receiver ? "Message marked as read" : "Message already marked as read or you are not the receiver",
                "messageData", Views.MessageView.of(message));
    }

    private static boolean isReceiver(Message message, AuthUser me) {
        return message.getReceiver() != null && message.getReceiver().getId().equals(me.id());
    }
}
