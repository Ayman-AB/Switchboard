package com.switchboard.dao;

import java.util.List;

import com.switchboard.model.FlagHistory;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.transaction.Transactional;

@ApplicationScoped
public class FlagHistoryDAO {

    @PersistenceContext(unitName = "default")
    private EntityManager entityManager;

    @Transactional
    public List<FlagHistory> findByOwnerAndEnvironment(Long ownerId, String environment) {
        return entityManager.createQuery(
                        "SELECT h FROM FlagHistory h "
                                + "JOIN FETCH h.project "
                                + "LEFT JOIN FETCH h.flag "
                                + "LEFT JOIN FETCH h.user "
                                + "WHERE h.project.owner.id = :ownerId AND h.env = :environment "
                                + "ORDER BY h.createdAt DESC, h.id DESC",
                        FlagHistory.class)
                .setParameter("ownerId", ownerId)
                .setParameter("environment", environment)
                .getResultList();
    }
}
