package com.switchboard.config;

import java.time.Clock;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.inject.Produces;

@ApplicationScoped
public class UtcClockProducer {
    @Produces
    @ApplicationScoped
    public Clock utcClock() {
        return Clock.systemUTC();
    }
}
