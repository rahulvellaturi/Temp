package com.assureme.web;

import com.assureme.dto.Requests;
import com.assureme.model.*;
import com.assureme.security.AuthUser;
import com.assureme.service.*;
import jakarta.validation.Valid;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/messages")
@RequiredArgsConstructor
public class MessageController {
    private final MessageService messages;

    @GetMapping
    Map<String, Object> list(@AuthenticationPrincipal AuthUser me, @RequestParam(required = false) String claimId,
            @RequestParam(defaultValue = "false") boolean unreadOnly) {
        return messages.mine(me, claimId, unreadOnly);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> send(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody Requests.NewMessage body) {
        return messages.send(me, body);
    }

    @PutMapping("/{id}/read")
    Map<String, Object> markRead(@AuthenticationPrincipal AuthUser me, @PathVariable String id) {
        return messages.markRead(me, id);
    }
}
