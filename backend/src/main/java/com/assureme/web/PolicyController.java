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
@RequestMapping("/api/policies")
@RequiredArgsConstructor
public class PolicyController {
    private final PolicyService policies;

    @GetMapping
    Map<String, Object> list(@AuthenticationPrincipal AuthUser me) {
        return policies.mine(me);
    }

    @GetMapping("/requests")
    Map<String, Object> requests(@AuthenticationPrincipal AuthUser me) {
        return policies.myRequests(me);
    }

    @GetMapping("/{id}")
    Map<String, Object> one(@AuthenticationPrincipal AuthUser me, @PathVariable String id) {
        return policies.details(me, id);
    }

    @PostMapping("/quote-requests")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> requestQuote(@AuthenticationPrincipal AuthUser me,
            @Valid @RequestBody Requests.QuoteRequest body) {
        return policies.requestQuote(me, body);
    }

    @PostMapping("/{id}/change-request")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> requestChange(@AuthenticationPrincipal AuthUser me, @PathVariable String id,
            @Valid @RequestBody Requests.NewChangeRequest body) {
        return policies.requestChange(me, id, body);
    }
}
