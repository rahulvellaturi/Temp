package com.assureme.service;

import com.assureme.model.Notification;
import com.assureme.model.UserRole;
import com.assureme.repository.NotificationRepository;
import com.assureme.repository.UserRepository;
import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/** Stores notifications and pushes them to open browser tabs over server-sent events. */
@Service
@RequiredArgsConstructor
public class NotificationService {
    private final NotificationRepository notifications;
    private final UserRepository users;
    private final Mailer mailer;
    private final Map<String, List<SseEmitter>> streams = new ConcurrentHashMap<>();

    void toUser(String userId, String type, String title, String message, String link) {
        Notification notification = new Notification();
        notification.setUserId(userId);
        notification.setType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setLink(link);
        Notification saved = notifications.saveAndFlush(notification);
        if (mailer.enabled()) {
            users.findById(userId).filter(u -> wantsEmail(u.getEmailOptOut(), type))
                    .ifPresent(u -> mailer.send(u.getEmail(), title, message));
        }
        // Never announce something that is later rolled back
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    push(userId, saved);
                }
            });
        } else {
            push(userId, saved);
        }
    }

    void toRoles(String type, String title, String message, String link, UserRole... roles) {
        users.findByRoleInAndActiveTrue(List.of(roles))
                .forEach(user -> toUser(user.getId(), type, title, message, link));
    }

    static String words(Enum<?> value) {
        return value.name().toLowerCase(Locale.ROOT).replace('_', ' ');
    }

    public Map<String, Object> latest(String userId) {
        return Map.of("notifications", notifications.findTop30ByUserIdOrderByCreatedAtDesc(userId));
    }

    @Transactional
    public Map<String, Object> readAll(String userId) {
        notifications.markAllRead(userId);
        return Map.of("message", "All notifications marked as read");
    }

    public SseEmitter open(String userId) {
        SseEmitter emitter = new SseEmitter(30 * 60 * 1000L);
        List<SseEmitter> mine = streams.computeIfAbsent(userId, id -> new CopyOnWriteArrayList<>());
        mine.add(emitter);
        emitter.onCompletion(() -> mine.remove(emitter));
        emitter.onTimeout(emitter::complete);
        emitter.onError(error -> mine.remove(emitter));
        send(mine, emitter, SseEmitter.event().comment("connected"));
        return emitter;
    }

    /** Keeps idle connections alive and drops the closed ones. */
    @Scheduled(fixedDelay = 25_000)
    void heartbeat() {
        streams.values().forEach(list -> list.forEach(e -> send(list, e, SseEmitter.event().comment("ping"))));
    }

    private void push(String userId, Notification notification) {
        List<SseEmitter> mine = streams.getOrDefault(userId, List.of());
        mine.forEach(e -> send(mine, e, SseEmitter.event().name("notification").data(notification)));
    }

    private static void send(List<SseEmitter> list, SseEmitter emitter, SseEmitter.SseEventBuilder event) {
        try {
            emitter.send(event);
        } catch (IOException | IllegalStateException closed) {
            list.remove(emitter);
        }
    }

    private static boolean wantsEmail(String optOut, String type) {
        var off = java.util.Arrays.asList(optOut.split(","));
        return !off.contains("ALL") && !off.contains(type);
    }
}
