package com.assureme.service;

import com.assureme.dto.Requests;
import com.assureme.dto.Views;
import com.assureme.exception.ApiException;
import com.assureme.model.User;
import com.assureme.model.UserRole;
import com.assureme.repository.UserRepository;
import com.assureme.security.AuthUser;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.function.Consumer;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class UserService {
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final AuditService audit;

    User get(String id) {
        return users.findById(id).orElseThrow(() -> ApiException.notFound("User"));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> search(AuthUser me, String search, UserRole role, Boolean isActive, int page,
            int limit) {
        // Agents work with customers only; they have no business seeing staff accounts
        var filter = new Queries.Filter<User>()
                .search(search, r -> Queries.list(r.get("firstName"), r.get("lastName"), r.get("email")))
                .eq(r -> r.get("role"), me.role() == UserRole.AGENT ? UserRole.CLIENT : role)
                .eq(r -> r.get("active"), isActive);
        return Queries.paged("users", users.findAll(filter.build(), Queries.newest(page, limit, "createdAt")),
                UserService::row, page);
    }

    private static Map<String, Object> row(User u) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", u.getId());
        row.put("email", u.getEmail());
        row.put("firstName", u.getFirstName());
        row.put("lastName", u.getLastName());
        row.put("phone", u.getPhone());
        row.put("address", u.getAddress());
        row.put("city", u.getCity());
        row.put("state", u.getState());
        row.put("zipCode", u.getZipCode());
        row.put("role", u.getRole());
        row.put("isActive", u.isActive());
        row.put("createdAt", u.getCreatedAt());
        row.put("updatedAt", u.getUpdatedAt());
        row.put("_count", Map.of("policies", u.getPolicies().size(), "claims", u.getClaims().size()));
        row.put("policies",
                u.getPolicies().stream().map(p -> Map.of("premiumAmount", p.getPremiumAmount())).toList());
        return row;
    }

    public Map<String, Object> create(AuthUser me, Requests.NewUser body) {
        requireSuperAdminFor(me, body.role());
        User user = register(body.email(), body.password(), body.role(), u -> apply(u, body.firstName(),
                body.lastName(), body.phone(), body.address(), body.city(), body.state(), body.zipCode()));
        audit.record(me, "CREATE_USER", "User", user.getId());
        return Map.of("user", Views.UserView.of(user));
    }

    /** Creates an account with a unique e-mail address and a hashed password. */
    User register(String email, String password, UserRole role, Consumer<User> details) {
        User user = new User();
        user.setEmail(requireFreeEmail(email));
        user.setPassword(passwords.encode(password));
        user.setRole(role);
        details.accept(user);
        return users.saveAndFlush(user);
    }

    public Map<String, Object> update(AuthUser me, String id, Requests.UserChanges body) {
        User user = get(id);
        if (!user.getId().equals(me.id())) {
            requireSuperAdminFor(me, user.getRole());
        }
        if (!body.email().equalsIgnoreCase(user.getEmail())) {
            user.setEmail(requireFreeEmail(body.email()));
        }
        apply(user, body.firstName(), body.lastName(), body.phone(), body.address(), body.city(), body.state(),
                body.zipCode());
        users.flush();
        audit.record(me, "UPDATE_USER", "User", id);
        return Map.of("user", Views.UserView.of(user));
    }

    public Map<String, Object> setActive(AuthUser me, String id, boolean active) {
        User user = get(id);
        if (user.getId().equals(me.id())) {
            throw ApiException.badRequest("You cannot change the status of your own account");
        }
        requireSuperAdminFor(me, user.getRole());
        user.setActive(active);
        audit.record(me, "UPDATE_USER_STATUS", "User", id, Map.of("isActive", active));
        return Map.of("message", "User status updated successfully", "user", Views.UserView.of(user));
    }

    public Map<String, Object> updateProfile(AuthUser me, Requests.ProfileUpdate body) {
        User user = get(me.id());
        set(body.firstName(), user::setFirstName);
        set(body.lastName(), user::setLastName);
        set(body.phone(), user::setPhone);
        set(body.address(), user::setAddress);
        set(body.city(), user::setCity);
        set(body.state(), user::setState);
        set(body.zipCode(), user::setZipCode);
        return Map.of("message", "Profile updated successfully", "user", Views.UserView.of(users.saveAndFlush(user)));
    }

    private static void set(String value, Consumer<String> setter) {
        if (value != null) setter.accept(value);
    }

    private static void apply(User user, String firstName, String lastName, String phone, String address,
            String city, String state, String zipCode) {
        user.setFirstName(firstName);
        user.setLastName(lastName);
        user.setPhone(phone);
        user.setAddress(address);
        user.setCity(city);
        user.setState(state);
        user.setZipCode(zipCode);
    }

    private String requireFreeEmail(String email) {
        String normalised = email.toLowerCase(Locale.ROOT);
        if (users.existsByEmail(normalised)) {
            throw new ApiException(HttpStatus.CONFLICT, "User already exists");
        }
        return normalised;
    }

    /** Administrator accounts can only be created or changed by a super administrator. */
    private static void requireSuperAdminFor(AuthUser me, UserRole target) {
        if ((target == UserRole.ADMIN || target == UserRole.SUPER_ADMIN) && me.role() != UserRole.SUPER_ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only a super administrator can manage administrators");
        }
    }

    private static final java.util.Set<String> EMAIL_CHOICES = java.util.Set.of("ALL", "POLICY", "PAYMENT", "CLAIM");

    @Transactional(readOnly = true)
    public java.util.List<String> emailOptOut(AuthUser me) {
        return java.util.Arrays.stream(get(me.id()).getEmailOptOut().split(",")).filter(s -> !s.isEmpty()).toList();
    }

    public void setEmailOptOut(AuthUser me, java.util.List<String> off) {
        get(me.id()).setEmailOptOut(String.join(",", off.stream().filter(EMAIL_CHOICES::contains).distinct().toList()));
    }
}
