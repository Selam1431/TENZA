package com.tenza.controller;

import com.tenza.dto.AdminStatsResponse;
import com.tenza.service.AdminStatsService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.Map;

/**
 * Company-only endpoints for the admin dashboard. Access is enforced by SecurityConfig:
 * everything here except /session requires ROLE_ADMIN. Login and logout are handled by
 * Spring Security at POST /api/admin/login and POST /api/admin/logout.
 */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminStatsService adminStatsService;

    public AdminController(AdminStatsService adminStatsService) {
        this.adminStatsService = adminStatsService;
    }

    /**
     * Public: tells the dashboard whether this browser is signed in. Reading the CSRF token here makes
     * Spring Security send the XSRF-TOKEN cookie, which the dashboard echoes back on sign-in and sign-out.
     */
    @GetMapping("/session")
    public Map<String, Object> session(Authentication authentication, CsrfToken csrfToken) {
        if (csrfToken != null) {
            csrfToken.getToken();
        }
        boolean signedIn = authentication != null
                && authentication.isAuthenticated()
                && !(authentication instanceof AnonymousAuthenticationToken);
        return signedIn
                ? Map.of("authenticated", true, "username", authentication.getName())
                : Map.of("authenticated", false);
    }

    @GetMapping("/stats")
    public AdminStatsResponse stats(
            @RequestParam(name = "from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        return adminStatsService.stats(from, to);
    }
}
