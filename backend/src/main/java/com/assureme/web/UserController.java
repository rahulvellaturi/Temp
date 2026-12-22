package com.assureme.web;

import com.assureme.model.User;
import com.assureme.repository.UserRepository;
import com.assureme.security.AuthUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {

    /** Absent fields are left unchanged. */
    public record ProfileUpdate(@Size(min = 1) String firstName, @Size(min = 1) String lastName, String phone,
            String address, String city, String state, String zipCode) {}

    private final UserRepository users;

    UserController(UserRepository users) {
        this.users = users;
    }

    @PutMapping("/profile")
    Map<String, Object> updateProfile(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody ProfileUpdate body) {
        User user = users.findById(me.id()).orElseThrow(() -> ApiException.notFound("User"));
        if (body.firstName() != null) user.setFirstName(body.firstName());
        if (body.lastName() != null) user.setLastName(body.lastName());
        if (body.phone() != null) user.setPhone(body.phone());
        if (body.address() != null) user.setAddress(body.address());
        if (body.city() != null) user.setCity(body.city());
        if (body.state() != null) user.setState(body.state());
        if (body.zipCode() != null) user.setZipCode(body.zipCode());
        return Map.of("message", "Profile updated successfully", "user", Views.UserView.of(users.saveAndFlush(user)));
    }
}
