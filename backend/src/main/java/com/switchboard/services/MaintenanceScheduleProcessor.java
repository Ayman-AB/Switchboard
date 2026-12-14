package com.switchboard.services;

import java.time.Instant;
import java.util.logging.Level;
import java.util.logging.Logger;

import com.switchboard.dao.MaintenanceScheduleDAO;
import com.switchboard.model.MaintenanceScheduleStatus;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

@ApplicationScoped
public class MaintenanceScheduleProcessor {
    private static final Logger LOGGER = Logger.getLogger(MaintenanceScheduleProcessor.class.getName());

    @Inject
    private MaintenanceScheduleDAO scheduleDAO;

    @Inject
    private MaintenanceScheduleWorker worker;

    @Transactional
    public void processDue(Instant now) {
        for (Long id : scheduleDAO.findDueIds(MaintenanceScheduleStatus.PENDING, now)) {
            try {
                worker.startDue(id, now);
            } catch (Exception exception) {
                LOGGER.log(Level.SEVERE, "Could not start maintenance schedule " + id, exception);
            }
        }
        for (Long id : scheduleDAO.findDueIds(MaintenanceScheduleStatus.ACTIVE, now)) {
            try {
                worker.endDue(id, now);
            } catch (Exception exception) {
                LOGGER.log(Level.SEVERE, "Could not end maintenance schedule " + id, exception);
            }
        }
    }
}
