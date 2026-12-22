package com.assureme.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class TotpTest {

    /** RFC 6238 test secret "12345678901234567890" in Base32. */
    private static final String SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

    @Test
    void matchesThePublishedTestVectors() {
        assertEquals("287082", Totp.code(SECRET, 59 / 30));
        assertEquals("081804", Totp.code(SECRET, 1111111109L / 30));
    }

    @Test
    void acceptsTheCurrentCode() {
        String secret = Totp.newSecret();
        assertTrue(Totp.verify(secret, Totp.code(secret, System.currentTimeMillis() / 30_000)));
    }
}
