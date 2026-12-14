package com.switchboard.services;

import java.time.Clock;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Objects;

import com.switchboard.dao.FlagDAO;
import com.switchboard.dao.MaintenanceScheduleDAO;
import com.switchboard.dto.MaintenanceScheduleDTO;
import com.switchboard.model.Flag;
import com.switchboard.model.FlagConfig;
import com.switchboard.model.HistoryAction;
import com.switchboard.model.MaintenanceSchedule;
import com.switchboard.model.MaintenanceScheduleStatus;
import com.switchboard.model.Project;
import com.switchboard.model.User;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.json.bind.Jsonb;
import jakarta.json.bind.JsonbBuilder;
import jakarta.transaction.Transactional;

@ApplicationScoped
public class MaintenanceScheduleService {
    public static class ScheduleException extends RuntimeException {
        private final int status;

        public ScheduleException(int status, String message) {
            super(message);
            this.status = status;
        }

        public int getStatus() {
            return status;
        }
    }

    public static class PreviousState {
        public boolean enabled;
        public String maintenanceMessage;
        public String maintenanceReturnAt;

        public PreviousState() {
        }

        PreviousState(FlagConfig config) {
            enabled = Boolean.TRUE.equals(config.getEnabled());
            maintenanceMessage = config.getMaintenanceMessage();
            maintenanceReturnAt = config.getMaintenanceReturnAt() == null
                    ? null
                    : config.getMaintenanceReturnAt().toString();
        }
    }

    @Inject
    private Clock clock;

    @Inject
    private FlagDAO flagDAO;

    @Inject
    private MaintenanceScheduleDAO scheduleDAO;

    @Inject
    private ProjectService projectService;

    @Inject
    private FlagService flagService;

    @Transactional
    public MaintenanceScheduleDTO create(Long userId, Long projectId, String flagKey, String environment,
                                         String startAtValue, String endAtValue, String message) {
        User manager = requireAuthenticatedUser(userId);
        Project project = ownedProject(userId, projectId);
        Flag flag = ownedFlag(project, flagKey);
        String env = FlagService.normalizeEnv(environment);
        FlagConfig config = flagDAO.lockConfig(flag.getId(), env);
        if (config == null) {
            throw new ScheduleException(404, "Flag environment not found");
        }
        Instant startAt = parseInstant(startAtValue, "startAt");
        Instant endAt = parseInstant(endAtValue, "endAt");
        validate(startAt, endAt, message);
        if (!startAt.isAfter(clock.instant())) {
            throw new ScheduleException(400, "Maintenance must start in the future");
        }
        if (scheduleDAO.hasOverlappingSchedule(config.getId(), startAt, endAt)) {
            throw new ScheduleException(409, "This maintenance window overlaps another scheduled window");
        }

        MaintenanceSchedule schedule = new MaintenanceSchedule();
        schedule.setFlagConfig(config);
        schedule.setStartAt(startAt);
        schedule.setEndAt(endAt);
        schedule.setMessage(message.trim());
        schedule.setStatus(MaintenanceScheduleStatus.PENDING);
        schedule.setCreatedBy(manager);
        schedule.setCreatedAt(clock.instant());
        scheduleDAO.create(schedule);

        flagDAO.addHistory(project, flag, flag.getKey(), env.toLowerCase(), userId,
                HistoryAction.MAINTENANCE_SCHEDULED, flagService.statusOf(config),
                "MAINTENANCE scheduled for " + startAt);
        return toDTO(schedule);
    }

    @Transactional
    public List<MaintenanceScheduleDTO> list(Long userId, Long projectId, String flagKey, String environment) {
        requireAuthenticatedUser(userId);
        Project project = ownedProject(userId, projectId);
        Flag flag = ownedFlag(project, flagKey);
        String env = FlagService.normalizeEnv(environment);
        FlagConfig config = flagDAO.findConfig(flag.getId(), env);
        if (config == null) {
            throw new ScheduleException(404, "Flag environment not found");
        }
        return scheduleDAO.findByConfig(config.getId()).stream().map(this::toDTO).toList();
    }

    @Transactional
    public MaintenanceScheduleDTO cancel(Long userId, Long projectId, String flagKey, String environment,
                                         Long scheduleId) {
        User manager = requireAuthenticatedUser(userId);
        Project project = ownedProject(userId, projectId);
        Flag flag = ownedFlag(project, flagKey);
        String env = FlagService.normalizeEnv(environment);
        FlagConfig config = flagDAO.findConfig(flag.getId(), env);
        if (config == null) {
            throw new ScheduleException(404, "Flag environment not found");
        }
        MaintenanceSchedule schedule = scheduleDAO.findForUpdate(scheduleId);
        if (schedule == null || !Objects.equals(schedule.getFlagConfig().getId(), config.getId())) {
            throw new ScheduleException(404, "Maintenance schedule not found");
        }
        config = flagDAO.lockConfig(flag.getId(), env);
        MaintenanceScheduleStatus current = schedule.getStatus();
        if (current != MaintenanceScheduleStatus.PENDING && current != MaintenanceScheduleStatus.ACTIVE) {
            throw new ScheduleException(409, "Only pending or active schedules can be canceled");
        }
        if (scheduleDAO.claim(scheduleId, current, MaintenanceScheduleStatus.CANCELED) != 1) {
            throw new ScheduleException(409, "Maintenance schedule has already changed");
        }

        schedule.setStatus(MaintenanceScheduleStatus.CANCELED);
        String before = flagService.statusOf(config);
        if (current == MaintenanceScheduleStatus.ACTIVE) {
            schedule.setEndedAt(clock.instant());
            if (isScheduleState(config, schedule)) {
                restore(config, schedule, HistoryAction.MAINTENANCE_CANCELED);
            } else {
                flagDAO.addHistory(project, flag, flag.getKey(), env.toLowerCase(), userId,
                        HistoryAction.MAINTENANCE_CANCELED, before, before);
            }
        } else {
            flagDAO.addHistory(project, flag, flag.getKey(), env.toLowerCase(), userId,
                    HistoryAction.MAINTENANCE_CANCELED, before, before);
        }
        return toDTO(schedule);
    }

    public void startDue(Long scheduleId, Instant now) {
        if (scheduleDAO.claim(scheduleId, MaintenanceScheduleStatus.PENDING, MaintenanceScheduleStatus.ACTIVE) != 1) {
            return;
        }
        MaintenanceSchedule schedule = scheduleDAO.find(scheduleId);
        FlagConfig config = flagDAO.lockConfig(
                schedule.getFlagConfig().getFlag().getId(), schedule.getFlagConfig().getEnv());
        schedule.setFlagConfig(config);
        Flag flag = config.getFlag();
        Project project = flag.getProject();
        String env = config.getEnv().toLowerCase();

        if (!schedule.getEndAt().isAfter(now)) {
            schedule.setStatus(MaintenanceScheduleStatus.DONE);
            schedule.setEndedAt(now);
            String state = flagService.statusOf(config);
            flagDAO.addSystemHistory(project, flag, flag.getKey(), env,
                    HistoryAction.MAINTENANCE_MISSED, state, state);
            return;
        }

        schedule.setPreviousState(serialize(new PreviousState(config)));
        schedule.setStartedAt(now);
        flagService.applyStatus(config, null, "MAINTENANCE", schedule.getMessage(), schedule.getEndAt(),
                HistoryAction.MAINTENANCE_STARTED);
    }

    public void endDue(Long scheduleId, Instant now) {
        if (scheduleDAO.claim(scheduleId, MaintenanceScheduleStatus.ACTIVE, MaintenanceScheduleStatus.DONE) != 1) {
            return;
        }
        MaintenanceSchedule schedule = scheduleDAO.find(scheduleId);
        FlagConfig config = flagDAO.lockConfig(
                schedule.getFlagConfig().getFlag().getId(), schedule.getFlagConfig().getEnv());
        schedule.setFlagConfig(config);
        schedule.setEndedAt(now);
        if (isScheduleState(config, schedule)) {
            restore(config, schedule, HistoryAction.MAINTENANCE_ENDED);
        } else {
            String state = flagService.statusOf(config);
            flagDAO.addSystemHistory(config.getFlag().getProject(), config.getFlag(),
                    config.getFlag().getKey(), config.getEnv().toLowerCase(),
                    HistoryAction.MAINTENANCE_ENDED, state, state);
        }
    }

    private void restore(FlagConfig config, MaintenanceSchedule schedule, HistoryAction action) {
        PreviousState previous = deserialize(schedule.getPreviousState());
        String status = previous.enabled
                ? "ON"
                : previous.maintenanceMessage != null && !previous.maintenanceMessage.isBlank()
                        ? "MAINTENANCE"
                        : "OFF";
        Instant returnAt = previous.maintenanceReturnAt == null
                ? null
                : Instant.parse(previous.maintenanceReturnAt);
        flagService.applyStatus(config, null, status, previous.maintenanceMessage, returnAt, action);
    }

    static boolean isScheduleState(FlagConfig config, MaintenanceSchedule schedule) {
        return !Boolean.TRUE.equals(config.getEnabled())
                && Objects.equals(config.getMaintenanceMessage(), schedule.getMessage())
                && Objects.equals(config.getMaintenanceReturnAt(), schedule.getEndAt());
    }

    private String serialize(PreviousState state) {
        try (Jsonb jsonb = JsonbBuilder.create()) {
            return jsonb.toJson(state);
        } catch (Exception exception) {
            throw new IllegalStateException("Could not save the previous flag state", exception);
        }
    }

    private PreviousState deserialize(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("Maintenance schedule is missing its previous flag state");
        }
        try (Jsonb jsonb = JsonbBuilder.create()) {
            return jsonb.fromJson(value, PreviousState.class);
        } catch (Exception exception) {
            throw new IllegalStateException("Could not restore the previous flag state", exception);
        }
    }

    private void validate(Instant startAt, Instant endAt, String message) {
        if (startAt == null || endAt == null || !endAt.isAfter(startAt)) {
            throw new ScheduleException(400, "End time must be after start time");
        }
        if (message == null || message.isBlank()) {
            throw new ScheduleException(400, "A maintenance message is required");
        }
        if (message.trim().length() > 1000) {
            throw new ScheduleException(400, "Maintenance message is too long (max 1000)");
        }
    }

    private Instant parseInstant(String value, String field) {
        try {
            return Instant.parse(value);
        } catch (DateTimeParseException | NullPointerException exception) {
            throw new ScheduleException(400, field + " must be an ISO-8601 UTC instant");
        }
    }

    private User requireAuthenticatedUser(Long userId) {
        User user = flagDAO.getUser(userId);
        if (user == null) {
            throw new ScheduleException(401, "Not logged in");
        }
        return user;
    }

    private Project ownedProject(Long userId, Long projectId) {
        if (projectId == null) {
            throw new ScheduleException(400, "No active project");
        }
        Project project = projectService.getOwnedProject(userId, projectId);
        if (project == null) {
            throw new ScheduleException(404, "Project not found");
        }
        return project;
    }

    private Flag ownedFlag(Project project, String key) {
        Flag flag = flagDAO.findByKey(project.getId(), key);
        if (flag == null) {
            throw new ScheduleException(404, "Flag not found");
        }
        return flag;
    }

    private MaintenanceScheduleDTO toDTO(MaintenanceSchedule schedule) {
        return new MaintenanceScheduleDTO(
                schedule.getId(),
                schedule.getStartAt(),
                schedule.getEndAt(),
                schedule.getMessage(),
                schedule.getStatus(),
                schedule.getCreatedAt(),
                schedule.getStartedAt(),
                schedule.getEndedAt());
    }
}
