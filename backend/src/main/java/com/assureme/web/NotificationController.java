package com.assureme.web;

import com.assureme.dto.Requests;
import com.assureme.model.*;
import com.assureme.security.AuthUser;
import com.assureme.service.*;
import jakarta.validation.Valid;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {
    private final NotificationService notifications;

    @GetMapping
    Map<String, Object> list(@AuthenticationPrincipal AuthUser me) {
        return notifications.latest(me.id());
    }

    @PutMapping("/read-all")
    Map<String, Object> readAll(@AuthenticationPrincipal AuthUser me) {
        return notifications.readAll(me.id());
    }

    @GetMapping(path = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    SseEmitter stream(@AuthenticationPrincipal AuthUser me) {
        return notifications.open(me.id());
    }
}
