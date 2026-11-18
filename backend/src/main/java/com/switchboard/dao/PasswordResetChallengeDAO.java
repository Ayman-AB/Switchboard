package com.switchboard.dao;

import java.util.List;

import com.switchboard.model.PasswordResetChallenge;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@ApplicationScoped
public class PasswordResetChallengeDAO {
    @PersistenceContext(unitName = "default")
    private EntityManager entityManager;

    public PasswordResetChallenge create(PasswordResetChallenge challenge) {
        entityManager.persist(challenge);
        return challenge;
    }

    public PasswordResetChallenge findPendingByUserId(Long userId) {
        List<PasswordResetChallenge> challenges = entityManager.createQuery(
                        "SELECT c FROM PasswordResetChallenge c "
                                + "WHERE c.user.id = :userId AND c.status = :status "
                                + "ORDER BY c.createdAt DESC",
                        PasswordResetChallenge.class)
                .setParameter("userId", userId)
                .setParameter("status", PasswordResetChallenge.PENDING)
                .setMaxResults(1)
                .getResultList();
        return challenges.isEmpty() ? null : challenges.get(0);
    }

    public void expirePendingByUserId(Long userId) {
        entityManager.createQuery(
                        "UPDATE PasswordResetChallenge c "
                                + "SET c.status = :expired "
                                + "WHERE c.user.id = :userId AND c.status = :pending")
                .setParameter("expired", PasswordResetChallenge.EXPIRED)
                .setParameter("userId", userId)
                .setParameter("pending", PasswordResetChallenge.PENDING)
                .executeUpdate();
    }
}
