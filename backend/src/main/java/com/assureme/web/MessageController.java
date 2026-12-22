package com.assureme.web;

import com.assureme.model.Message;
import com.assureme.repository.ClaimRepository;
import com.assureme.repository.MessageRepository;
import com.assureme.repository.UserRepository;
import com.assureme.security.AuthUser;
import jakarta.persistence.criteria.Predicate;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/messages")
public class MessageController {

    public record NewMessage(String receiverId, String claimId, @NotBlank String content) {}

    private final MessageRepository messages;
    private final ClaimRepository claims;
    private final UserRepository users;

    MessageController(MessageRepository messages, ClaimRepository claims, UserRepository users) {
        this.messages = messages;
        this.claims = claims;
        this.users = users;
    }

    @GetMapping
    Map<String, Object> list(@AuthenticationPrincipal AuthUser me, @RequestParam(required = false) String claimId,
            @RequestParam(defaultValue = "false") boolean unreadOnly) {
        Specification<Message> filter = (root, query, cb) -> {
            Predicate sent = cb.equal(root.get("sender").get("id"), me.id());
            Predicate received = cb.equal(root.get("receiver").get("id"), me.id());
            List<Predicate> where = new ArrayList<>();
            where.add(unreadOnly ? received
                    : cb.or(sent, cb.equal(root.get("receiver").get("id"), me.id())));
            where.add(cb.isFalse(root.get("internal")));
            if (claimId != null) where.add(cb.equal(root.get("claim").get("id"), claimId));
            if (unreadOnly) where.add(cb.isFalse(root.get("read")));
            return cb.and(where.toArray(Predicate[]::new));
        };
        return Map.of("messages", messages.findAll(filter, Sort.by(Sort.Direction.DESC, "timestamp")).stream()
                .map(Views.MessageView::of)
                .toList());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> send(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody NewMessage body) {
        Message message = new Message();
        message.setSender(users.findById(me.id()).orElseThrow(() -> ApiException.notFound("User")));
        if (body.receiverId() != null) {
            message.setReceiver(users.findById(body.receiverId())
                    .orElseThrow(() -> ApiException.notFound("Receiver")));
        }
        if (body.claimId() != null) {
            message.setClaim(claims.findByIdAndUserId(body.claimId(), me.id())
                    .orElseThrow(() -> ApiException.notFound("Claim")));
        }
        message.setContent(body.content());
        return Map.of("message", "Message sent successfully", "messageData",
                Views.MessageView.of(messages.saveAndFlush(message)));
    }

    @PutMapping("/{id}/read")
    Map<String, Object> markRead(@AuthenticationPrincipal AuthUser me, @PathVariable String id) {
        Message message = messages.findById(id)
                .filter(m -> !m.isInternal())
                .filter(m -> m.getSender().getId().equals(me.id())
                        || (m.getReceiver() != null && m.getReceiver().getId().equals(me.id())))
                .orElseThrow(() -> ApiException.notFound("Message"));
        boolean receiver = message.getReceiver() != null && message.getReceiver().getId().equals(me.id());
        if (receiver) {
            message.setRead(true);
            message = messages.saveAndFlush(message);
        }
        return Map.of("message",
                receiver ? "Message marked as read" : "Message already marked as read or you are not the receiver",
                "messageData", Views.MessageView.of(message));
    }
}
