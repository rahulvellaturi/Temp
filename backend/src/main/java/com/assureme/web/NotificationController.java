package com.assureme.web;

import com.assureme.repository.NotificationRepository;
import com.assureme.security.AuthUser;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationRepository notifications;
    private final Notifier notifier;

    NotificationController(NotificationRepository notifications, Notifier notifier) {
        this.notifications = notifications;
        this.notifier = notifier;
    }

    @GetMapping
    Map<String, Object> list(@AuthenticationPrincipal AuthUser me) {
        return Map.of("notifications", notifications.findTop30ByUserIdOrderByCreatedAtDesc(me.id()));
    }

    @PutMapping("/read-all")
    @Transactional
    public Map<String, Object> readAll(@AuthenticationPrincipal AuthUser me) {
        notifications.markAllRead(me.id());
        return Map.of("message", "All notifications marked as read");
    }

    @GetMapping(path = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    SseEmitter stream(@AuthenticationPrincipal AuthUser me) {
        return notifier.open(me.id());
    }
}
