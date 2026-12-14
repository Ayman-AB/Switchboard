package com.switchboard.services;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

import com.switchboard.dao.FlagDAO;
import com.switchboard.dao.MaintenanceScheduleDAO;
import com.switchboard.dto.FlagDTO;
import com.switchboard.model.Flag;
import com.switchboard.model.FlagConfig;
import com.switchboard.model.HistoryAction;
import com.switchboard.model.Project;
import com.switchboard.model.User;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

@ApplicationScoped
public class FlagService {

    /** Erreur "metier" avec le code HTTP a renvoyer (400, 404, 409...). */
    public static class FlagException extends RuntimeException {
        private final int status;

        public FlagException(int status, String message) {
            super(message);
            this.status = status;
        }

        public int getStatus() {
            return status;
        }
    }

    private static final Pattern KEY_PATTERN = Pattern.compile("^[a-z0-9]+(-[a-z0-9]+)*$");

    @Inject
    private FlagDAO flagDAO;

    @Inject
    private Clock clock;

    @Inject
    private MaintenanceScheduleDAO maintenanceScheduleDAO;

    @Inject
    private ProjectService projectService;

    // ---------- outils ----------

    /** "dev"/"prod" (interface) -> "DEV"/"PROD" (base). */
    public static String normalizeEnv(String env) {
        if (env == null) {
            throw new FlagException(400, "Environment is required (dev or prod)");
        }
        String e = env.trim().toLowerCase();
        if (!e.equals("dev") && !e.equals("prod")) {
            throw new FlagException(400, "Environment must be dev or prod");
        }
        return e;
    }

    private Project ownedProject(Long userId, Long projectId) {
        if (projectId == null) {
            throw new FlagException(400, "No active project");
        }
        Project p = projectService.getOwnedProject(userId, projectId);
        if (p == null) {
            throw new FlagException(404, "Project not found");
        }
        return p;
    }

    private Flag ownedFlag(Project project, String key) {
        Flag f = flagDAO.findByKey(project.getId(), key);
        if (f == null) {
            throw new FlagException(404, "Flag not found");
        }
        return f;
    }

    private String slugify(String s) {
        return s.toLowerCase().trim().replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
    }

    private String cleanName(String name) {
        String n = name == null ? "" : name.trim();
        if (n.isEmpty()) {
            throw new FlagException(400, "Flag name is required");
        }
        if (n.length() > 150) {
            throw new FlagException(400, "Flag name is too long (max 150)");
        }
        return n;
    }

    /** ON = active ; MAINTENANCE = desactive avec un message ; OFF = desactive sans message. */
    public String statusOf(FlagConfig c) {
        if (c != null && Boolean.TRUE.equals(c.getEnabled())) {
            return "ON";
        }
        if (c != null && c.getMaintenanceMessage() != null && !c.getMaintenanceMessage().trim().isEmpty()) {
            return "MAINTENANCE";
        }
        return "OFF";
    }

    private FlagConfig newConfig(Flag flag, String env, User user) {
        FlagConfig c = new FlagConfig();
        c.setFlag(flag);
        c.setEnv(env);
        c.setEnabled(false); // un flag cree est OFF
        c.setUpdatedBy(user);
        c.setUpdatedAt(clock.instant());
        return flagDAO.createConfig(c);
    }

    private FlagDTO toDTO(Flag f, FlagConfig c) {
        FlagDTO d = new FlagDTO();
        d.id = f.getId();
        d.key = f.getKey();
        d.name = f.getName();
        d.description = f.getDescription();
        boolean enabled = c != null && Boolean.TRUE.equals(c.getEnabled());
        d.enabled = enabled;
        d.status = statusOf(c);
        d.rollout = enabled ? 100 : 0;
        if (c != null) {
            d.env = c.getEnv() == null ? null : c.getEnv().toLowerCase();
            d.maintenanceMessage = c.getMaintenanceMessage();
            d.maintenanceReturnAt = c.getMaintenanceReturnAt() == null ? null
                    : DateTimeFormatter.ISO_INSTANT.format(c.getMaintenanceReturnAt());
            d.updatedAt = c.getUpdatedAt() == null ? null
                    : DateTimeFormatter.ISO_INSTANT.format(c.getUpdatedAt());
        }
        return d;
    }

    // ---------- lecture ----------

    public List<FlagDTO> list(Long userId, Long projectId, String env) {
        String e = normalizeEnv(env);
        Project p = ownedProject(userId, projectId);
        List<FlagDTO> result = new ArrayList<>();
        for (FlagConfig c : flagDAO.findConfigs(p.getId(), e)) {
            result.add(toDTO(c.getFlag(), c));
        }
        return result;
    }

    public FlagDTO get(Long userId, Long projectId, String key, String env) {
        String e = normalizeEnv(env);
        Project p = ownedProject(userId, projectId);
        Flag f = ownedFlag(p, key);
        return toDTO(f, flagDAO.findConfig(f.getId(), e));
    }

    // ---------- ecriture ----------

    /** 1 ligne flags + 2 lignes flag_configs (DEV et PROD) dans UNE transaction. */
    @Transactional
    public FlagDTO create(Long userId, Long projectId, String name, String key, String description) {
        Project p = ownedProject(userId, projectId);
        String n = cleanName(name);
        String k = key == null ? "" : key.trim();
        if (k.isEmpty()) {
            k = slugify(n);
        }
        if (k.isEmpty() || k.length() > 100 || !KEY_PATTERN.matcher(k).matches()) {
            throw new FlagException(400, "Invalid flag key (lowercase letters, digits and dashes only)");
        }
        if (flagDAO.findByKey(p.getId(), k) != null) {
            throw new FlagException(409, "A flag with this key already exists");
        }

        User user = flagDAO.getUser(userId);
        Flag flag = new Flag();
        flag.setProject(p);
        flag.setKey(k);
        flag.setName(n);
        flag.setDescription(description == null || description.trim().isEmpty() ? null : description.trim());
        flag.setCreatedBy(user);
        flagDAO.createFlag(flag);

        FlagConfig dev = newConfig(flag, "dev", user);
        newConfig(flag, "prod", user);

        flagDAO.addHistory(p, flag, k, "dev", userId, HistoryAction.CREATED, null, "OFF");
        flagDAO.addHistory(p, flag, k, "prod", userId, HistoryAction.CREATED, null, "OFF");
        return toDTO(flag, dev);
    }

    /** Modifier le nom et la description d'un flag (la cle ne change pas). */
    @Transactional
    public FlagDTO update(Long userId, Long projectId, String key, String env, String name, String description) {
        String e = normalizeEnv(env);
        Project p = ownedProject(userId, projectId);
        Flag f = ownedFlag(p, key);
        String n = cleanName(name);

        String before = f.getName();
        f.setName(n);
        f.setDescription(description == null || description.trim().isEmpty() ? null : description.trim());
        f.setVersion(f.getVersion() + 1);

        flagDAO.addHistory(p, f, f.getKey(), e.toLowerCase(), userId, HistoryAction.UPDATED, before, n);
        return toDTO(f, flagDAO.findConfig(f.getId(), e));
    }

    /** Changer le statut dans UN environnement : ON, OFF ou MAINTENANCE (message + date de retour). */
    @Transactional
    public FlagDTO setStatus(Long userId, Long projectId, String key, String env, String status,
                             String message, String returnAt) {
        String e = normalizeEnv(env);
        Project p = ownedProject(userId, projectId);
        Flag f = ownedFlag(p, key);
        User user = flagDAO.getUser(userId);

        FlagConfig c = flagDAO.lockConfig(f.getId(), e);
        if (c == null) {
            c = newConfig(f, e, user);
        }

        String s = status == null ? "" : status.trim().toUpperCase();
        Instant parsedReturnAt = "MAINTENANCE".equals(s) ? parseDate(returnAt) : null;
        HistoryAction action = switch (s) {
            case "ON" -> HistoryAction.ENABLED;
            case "OFF" -> HistoryAction.DISABLED;
            case "MAINTENANCE" -> HistoryAction.MAINTENANCE;
            default -> throw new FlagException(400, "Status must be ON, OFF or MAINTENANCE");
        };
        applyStatus(c, user, s, message, parsedReturnAt, action);
        return toDTO(f, c);
    }

    public void applyStatus(FlagConfig config, User actor, String status, String message,
                            Instant returnAt, HistoryAction historyAction) {
        String before = statusOf(config);
        switch (status) {
            case "ON":
                config.setEnabled(true);
                config.setMaintenanceMessage(null);
                config.setMaintenanceReturnAt(null);
                break;
            case "OFF":
                config.setEnabled(false);
                config.setMaintenanceMessage(null);
                config.setMaintenanceReturnAt(null);
                break;
            case "MAINTENANCE":
                if (message == null || message.trim().isEmpty()) {
                    throw new FlagException(400, "A maintenance message is required");
                }
                if (message.trim().length() > 1000) {
                    throw new FlagException(400, "Maintenance message is too long (max 1000)");
                }
                config.setEnabled(false);
                config.setMaintenanceMessage(message.trim());
                config.setMaintenanceReturnAt(returnAt);
                break;
            default:
                throw new FlagException(400, "Status must be ON, OFF or MAINTENANCE");
        }

        config.setVersion(config.getVersion() + 1);
        config.setUpdatedBy(actor);
        config.setUpdatedAt(clock.instant());
        if (actor == null) {
            flagDAO.addSystemHistory(config.getFlag().getProject(), config.getFlag(),
                    config.getFlag().getKey(), config.getEnv(), historyAction, before, status);
        } else {
            flagDAO.addHistory(config.getFlag().getProject(), config.getFlag(),
                    config.getFlag().getKey(), config.getEnv(), actor.getId(), historyAction, before, status);
        }
    }

    @Transactional
    public void delete(Long userId, Long projectId, String key) {
        Project p = ownedProject(userId, projectId);
        Flag f = ownedFlag(p, key);
        if (maintenanceScheduleDAO.hasSchedulesForFlag(f.getId())) {
            throw new FlagException(409, "A flag with maintenance schedule history cannot be deleted");
        }
        flagDAO.addHistory(p, null, f.getKey(), "dev", userId, HistoryAction.DELETED, f.getName(), null);
        flagDAO.addHistory(p, null, f.getKey(), "prod", userId, HistoryAction.DELETED, f.getName(), null);
        flagDAO.deleteFlag(f);
    }

    private Instant parseDate(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        try {
            return Instant.parse(value.trim());
        } catch (DateTimeParseException ignored) {
            try {
                return LocalDateTime.parse(value.trim()).toInstant(ZoneOffset.UTC);
            } catch (DateTimeParseException ex) {
                throw new FlagException(400, "Invalid return date (expected an ISO-8601 UTC instant)");
            }
        }
    }
}