package com.switchboard.dao;

import java.time.Instant;
import java.util.List;

import com.switchboard.model.FlagConfig;
import com.switchboard.model.MaintenanceSchedule;
import com.switchboard.model.MaintenanceScheduleStatus;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@ApplicationScoped
public class MaintenanceScheduleDAO {
    @PersistenceContext(unitName = "default")
    private EntityManager entityManager;

    public boolean hasOverlappingSchedule(Long configId, Instant startAt, Instant endAt) {
        Long count = entityManager.createQuery(
                        "SELECT COUNT(s) FROM MaintenanceSchedule s "
                                + "WHERE s.flagConfig.id = :configId "
                                + "AND s.status IN (:pending, :active) "
                                + "AND s.startAt < :endAt AND s.endAt > :startAt",
                        Long.class)
                .setParameter("configId", configId)
                .setParameter("pending", MaintenanceScheduleStatus.PENDING)
                .setParameter("active", MaintenanceScheduleStatus.ACTIVE)
                .setParameter("startAt", startAt)
                .setParameter("endAt", endAt)
                .getSingleResult();
        return count > 0;
    }

    public boolean hasSchedulesForFlag(Long flagId) {
        Long count = entityManager.createQuery(
                        "SELECT COUNT(s) FROM MaintenanceSchedule s WHERE s.flagConfig.flag.id = :flagId",
                        Long.class)
                .setParameter("flagId", flagId)
                .getSingleResult();
        return count > 0;
    }

    public MaintenanceSchedule create(MaintenanceSchedule schedule) {
        entityManager.persist(schedule);
        entityManager.flush();
        return schedule;
    }

    public List<MaintenanceSchedule> findByConfig(Long configId) {
        return entityManager.createQuery(
                        "SELECT s FROM MaintenanceSchedule s WHERE s.flagConfig.id = :configId "
                                + "ORDER BY s.startAt DESC, s.id DESC",
                        MaintenanceSchedule.class)
                .setParameter("configId", configId)
                .getResultList();
    }

    public List<Long> findDueIds(MaintenanceScheduleStatus status, Instant now) {
        String dueProperty = status == MaintenanceScheduleStatus.PENDING ? "startAt" : "endAt";
        return entityManager.createQuery(
                        "SELECT s.id FROM MaintenanceSchedule s WHERE s.status = :status AND s."
                                + dueProperty + " <= :now ORDER BY s." + dueProperty + ", s.id",
                        Long.class)
                .setParameter("status", status)
                .setParameter("now", now)
                .getResultList();
    }

    public int claim(Long id, MaintenanceScheduleStatus expected, MaintenanceScheduleStatus next) {
        return entityManager.createQuery(
                        "UPDATE MaintenanceSchedule s SET s.status = :next "
                                + "WHERE s.id = :id AND s.status = :expected")
                .setParameter("id", id)
                .setParameter("expected", expected)
                .setParameter("next", next)
                .executeUpdate();
    }

    public MaintenanceSchedule find(Long id) {
        return entityManager.find(MaintenanceSchedule.class, id);
    }

    public MaintenanceSchedule findForUpdate(Long id) {
        return entityManager.find(MaintenanceSchedule.class, id, jakarta.persistence.LockModeType.PESSIMISTIC_WRITE);
    }

    public MaintenanceSchedule findNextPending(Long configId) {
        return entityManager.createQuery(
                        "SELECT s FROM MaintenanceSchedule s WHERE s.flagConfig.id = :configId "
                                + "AND s.status = :status ORDER BY s.startAt, s.id",
                        MaintenanceSchedule.class)
                .setParameter("configId", configId)
                .setParameter("status", MaintenanceScheduleStatus.PENDING)
                .setMaxResults(1)
                .getResultStream()
                .findFirst()
                .orElse(null);
    }
}
