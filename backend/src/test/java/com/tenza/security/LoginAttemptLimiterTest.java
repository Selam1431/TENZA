package com.tenza.security;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

class LoginAttemptLimiterTest {

    static final class MovableClock extends Clock {
        Instant now = Instant.parse("2026-12-03T12:00:00Z");
        @Override public java.time.ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(java.time.ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    }

    @Test
    void locksAfterFiveFailuresAndUnlocksAfterFifteenMinutes() {
        MovableClock clock = new MovableClock();
        LoginAttemptLimiter limiter = new LoginAttemptLimiter(clock);
        for (int i = 0; i < 4; i++) limiter.recordFailure("Admin");
        assertThat(limiter.isLocked("admin")).isFalse();
        limiter.recordFailure("admin ");
        assertThat(limiter.isLocked("ADMIN")).isTrue();

        clock.now = clock.now.plus(Duration.ofMinutes(15));
        assertThat(limiter.isLocked("admin")).isFalse();
        limiter.recordFailure("admin");
        assertThat(limiter.isLocked("admin")).isFalse();
    }

    @Test
    void aSuccessfulSignInClearsEarlierFailures() {
        LoginAttemptLimiter limiter = new LoginAttemptLimiter(new MovableClock());
        for (int i = 0; i < 4; i++) limiter.recordFailure("admin");
        limiter.recordSuccess("admin");
        limiter.recordFailure("admin");
        assertThat(limiter.isLocked("admin")).isFalse();
    }
}
