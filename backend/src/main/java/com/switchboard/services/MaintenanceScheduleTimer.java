package com.switchboard.services;

import java.time.Clock;
import java.util.logging.Level;
import java.util.logging.Logger;

import jakarta.ejb.Schedule;
import jakarta.ejb.Singleton;
import jakarta.ejb.Startup;
import jakarta.inject.Inject;

@Singleton
@Startup
public class MaintenanceScheduleTimer {
    private static final Logger LOGGER = Logger.getLogger(MaintenanceScheduleTimer.class.getName());

    @Inject
    private Clock clock;

    @Inject
    private MaintenanceScheduleProcessor processor;

    @Schedule(second = "*/30", minute = "*", hour = "*", persistent = false)
    public void tick() {
        try {
            processor.processDue(clock.instant());
        } catch (Exception exception) {
            LOGGER.log(Level.SEVERE, "Maintenance schedule timer tick failed", exception);
        }
    }
}
