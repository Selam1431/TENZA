package com.tenza.config;

import com.tenza.security.LoginAttemptLimiter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Who may call what.
 * <ul>
 *   <li>Customers (no account): menu, quotes, checkout, AI, and their own receipt via its private token.</li>
 *   <li>Company admin (ROLE_ADMIN): order history, any order or receipt, dashboard statistics.</li>
 * </ul>
 * Admin sign-in uses a server-side session (HttpOnly, SameSite=Strict cookie) and CSRF protection.
 */
@Configuration
@EnableConfigurationProperties(AdminProperties.class)
public class SecurityConfig {

    private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);
    static final int MIN_PASSWORD_LENGTH = 12;

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, LoginAttemptLimiter limiter) throws Exception {
        http
                .cors(Customizer.withDefaults())
                // CSRF tokens are only needed where a session cookie can authorize a change: admin login and logout.
                // Public endpoints don't use the session, so they are exempt.
                .csrf(csrf -> csrf.spa().ignoringRequestMatchers(request -> !request.getRequestURI().startsWith("/api/admin/")))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.GET, "/api/orders", "/api/orders/**").hasRole("ADMIN")
                        .requestMatchers("/api/receipts", "/api/receipts/**").hasRole("ADMIN")
                        .requestMatchers("/api/admin/session", "/api/admin/login", "/api/admin/logout").permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .anyRequest().permitAll())
                .formLogin(form -> form
                        .loginPage("/admin")
                        .loginProcessingUrl("/api/admin/login")
                        .successHandler((request, response, authentication) -> {
                            limiter.recordSuccess(authentication.getName());
                            writeJson(response, HttpStatus.OK, "{\"authenticated\":true,\"username\":\"" + jsonEscape(authentication.getName()) + "\"}");
                        })
                        .failureHandler((request, response, exception) -> {
                            limiter.recordFailure(request.getParameter("username"));
                            writeJson(response, HttpStatus.UNAUTHORIZED, "{\"status\":401,\"message\":\"Incorrect username or password.\"}");
                        })
                        .permitAll())
                .logout(logout -> logout
                        .logoutUrl("/api/admin/logout")
                        .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.OK)))
                .addFilterBefore(new LoginLockFilter(limiter), UsernamePasswordAuthenticationFilter.class)
                .requestCache(cache -> cache.disable())
                .httpBasic(basic -> basic.disable())
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, e) ->
                                writeJson(response, HttpStatus.UNAUTHORIZED, "{\"status\":401,\"message\":\"Admin sign-in required.\"}"))
                        .accessDeniedHandler((request, response, e) ->
                                writeJson(response, HttpStatus.FORBIDDEN, "{\"status\":403,\"message\":\"Not allowed.\"}")));
        return http.build();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    @Bean
    UserDetailsService adminUsers(AdminProperties admin, PasswordEncoder encoder) {
        InMemoryUserDetailsManager users = new InMemoryUserDetailsManager();
        String stored = null;
        if (!admin.passwordHash().isBlank()) {
            stored = admin.passwordHash().startsWith("{") ? admin.passwordHash() : "{bcrypt}" + admin.passwordHash();
        } else if (!admin.password().isBlank()) {
            if (admin.password().length() < MIN_PASSWORD_LENGTH) {
                log.error("TENZA_ADMIN_PASSWORD is shorter than {} characters. Admin sign-in is disabled until a longer password is set.", MIN_PASSWORD_LENGTH);
            } else {
                stored = encoder.encode(admin.password());
            }
        }
        if (stored == null) {
            log.warn("No admin password configured (TENZA_ADMIN_PASSWORD or TENZA_ADMIN_PASSWORD_HASH). The admin dashboard is locked.");
            return users;
        }
        users.createUser(User.withUsername(admin.username()).password(stored).roles("ADMIN").build());
        log.info("Admin sign-in enabled for user '{}'.", admin.username());
        return users;
    }

    private static void writeJson(HttpServletResponse response, HttpStatus status, String body) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.setHeader("Cache-Control", "no-store");
        response.getWriter().write(body);
    }

    private static String jsonEscape(String value) {
        return value.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    /** Rejects login attempts for a username that is temporarily locked after repeated failures. */
    static final class LoginLockFilter extends OncePerRequestFilter {
        private final LoginAttemptLimiter limiter;

        LoginLockFilter(LoginAttemptLimiter limiter) {
            this.limiter = limiter;
        }

        @Override
        protected boolean shouldNotFilter(HttpServletRequest request) {
            return !("POST".equals(request.getMethod()) && "/api/admin/login".equals(request.getRequestURI()));
        }

        @Override
        protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
                throws ServletException, IOException {
            if (limiter.isLocked(request.getParameter("username"))) {
                writeJson(response, HttpStatus.TOO_MANY_REQUESTS,
                        "{\"status\":429,\"message\":\"Too many failed sign-in attempts. Try again in 15 minutes.\"}");
                return;
            }
            chain.doFilter(request, response);
        }
    }
}
