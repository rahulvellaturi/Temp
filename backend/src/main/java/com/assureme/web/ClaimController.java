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
@RequestMapping("/api/claims")
@RequiredArgsConstructor
public class ClaimController {
    private final ClaimService claims;

    @GetMapping
    Map<String, Object> list(@AuthenticationPrincipal AuthUser me) {
        return claims.mine(me);
    }

    @GetMapping("/{id}")
    Map<String, Object> one(@AuthenticationPrincipal AuthUser me, @PathVariable String id) {
        return claims.details(me, id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> create(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody Requests.NewClaim body) {
        return claims.file(me, body);
    }
}
