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
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {
    private final UserService users;

    @PutMapping("/profile")
    Map<String, Object> updateProfile(@AuthenticationPrincipal AuthUser me,
            @Valid @RequestBody Requests.ProfileUpdate body) {
        return users.updateProfile(me, body);
    }

    public record Preferences(@jakarta.validation.constraints.NotNull java.util.List<String> emailOff) {}

    @org.springframework.web.bind.annotation.GetMapping("/preferences")
    Preferences preferences(@AuthenticationPrincipal AuthUser me) {
        return new Preferences(users.emailOptOut(me));
    }

    @org.springframework.web.bind.annotation.PutMapping("/preferences")
    Preferences savePreferences(@AuthenticationPrincipal AuthUser me,
            @jakarta.validation.Valid @RequestBody Preferences body) {
        users.setEmailOptOut(me, body.emailOff());
        return preferences(me);
    }
}
