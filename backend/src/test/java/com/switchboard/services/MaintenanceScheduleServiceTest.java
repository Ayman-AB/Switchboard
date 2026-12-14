package com.switchboard.services;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;

import org.junit.jupiter.api.Test;

import com.switchboard.model.FlagConfig;
import com.switchboard.model.MaintenanceSchedule;

class MaintenanceScheduleServiceTest {
    private static final Instant END_AT = Instant.parse("2026-12-14T01:30:00Z");
    private static final String MESSAGE = "Planned maintenance";

    @Test
    void identifiesTheStateAppliedByTheSchedule() {
        FlagConfig config = scheduledConfig();

        assertTrue(MaintenanceScheduleService.isScheduleState(config, schedule()));
    }

    @Test
    void preservesManualEnableChangeAtScheduledEnd() {
        FlagConfig config = scheduledConfig();
        config.setEnabled(true);

        assertFalse(MaintenanceScheduleService.isScheduleState(config, schedule()));
    }

    @Test
    void preservesManualMessageOrReturnTimeChangeAtScheduledEnd() {
        FlagConfig config = scheduledConfig();
        config.setMaintenanceMessage("Manager's replacement message");
        assertFalse(MaintenanceScheduleService.isScheduleState(config, schedule()));

        config = scheduledConfig();
        config.setMaintenanceReturnAt(END_AT.plusSeconds(60));
        assertFalse(MaintenanceScheduleService.isScheduleState(config, schedule()));
    }

    private FlagConfig scheduledConfig() {
        FlagConfig config = new FlagConfig();
        config.setEnabled(false);
        config.setMaintenanceMessage(MESSAGE);
        config.setMaintenanceReturnAt(END_AT);
        return config;
    }

    private MaintenanceSchedule schedule() {
        MaintenanceSchedule schedule = new MaintenanceSchedule();
        schedule.setMessage(MESSAGE);
        schedule.setEndAt(END_AT);
        return schedule;
    }
}
