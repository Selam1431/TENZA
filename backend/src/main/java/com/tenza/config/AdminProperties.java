package com.tenza.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The company's admin login. Values come only from environment variables
 * (TENZA_ADMIN_USERNAME and TENZA_ADMIN_PASSWORD or TENZA_ADMIN_PASSWORD_HASH); nothing is hard-coded.
 * If no password is configured, admin login is simply switched off.
 */
@ConfigurationProperties(prefix = "tenza.admin")
public record AdminProperties(String username, String password, String passwordHash) {

    public AdminProperties {
        username = username == null || username.isBlank() ? "admin" : username.trim();
        password = password == null ? "" : password;
        passwordHash = passwordHash == null ? "" : passwordHash.trim();
    }
}
