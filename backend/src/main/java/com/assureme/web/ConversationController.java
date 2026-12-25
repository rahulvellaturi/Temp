package com.assureme.web;

import com.assureme.security.AuthUser;
import com.assureme.service.ConversationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/conversations/{claimId}")
@RequiredArgsConstructor
public class ConversationController {
    public record Text(@NotBlank @Size(max = 2000) String content) {}

    private final ConversationService conversations;

    @GetMapping
    Map<String, Object> thread(@AuthenticationPrincipal AuthUser me, @PathVariable String claimId) {
        return conversations.thread(me, claimId);
    }

    @PostMapping
    Map<String, Object> send(@AuthenticationPrincipal AuthUser me, @PathVariable String claimId,
            @Valid @RequestBody Text body) {
        return conversations.send(me, claimId, body.content());
    }
}
