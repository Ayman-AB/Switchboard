package com.switchboard.services;

import java.time.Instant;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.transaction.Transactional.TxType;

@ApplicationScoped
public class MaintenanceScheduleWorker {
    @Inject
    private MaintenanceScheduleService scheduleService;

    @Transactional(TxType.REQUIRES_NEW)
    public void startDue(Long scheduleId, Instant now) {
        scheduleService.startDue(scheduleId, now);
    }

    @Transactional(TxType.REQUIRES_NEW)
    public void endDue(Long scheduleId, Instant now) {
        scheduleService.endDue(scheduleId, now);
    }
}
