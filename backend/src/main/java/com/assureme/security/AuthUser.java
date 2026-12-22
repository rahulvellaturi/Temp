package com.assureme.security;

import com.assureme.model.UserRole;

/** The signed-in user, as loaded from the database for each request. */
public record AuthUser(String id, String email, UserRole role) {}
