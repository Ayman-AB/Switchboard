package com.switchboard.dao;

import java.util.List;

import com.switchboard.model.FlagRule;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@ApplicationScoped
public class FlagRuleDAO {
    @PersistenceContext(unitName = "default")
    private EntityManager entityManager;

    public List<FlagRule> findByConfig(Long configId) {
        return entityManager.createQuery(
                        "SELECT r FROM FlagRule r WHERE r.flagConfig.id = :configId ORDER BY r.position, r.id",
                        FlagRule.class)
                .setParameter("configId", configId)
                .getResultList();
    }

    public int nextPosition(Long configId) {
        return entityManager.createQuery(
                        "SELECT COALESCE(MAX(r.position), -1) + 1 FROM FlagRule r WHERE r.flagConfig.id = :configId",
                        Integer.class)
                .setParameter("configId", configId)
                .getSingleResult();
    }

    public FlagRule create(FlagRule rule) {
        entityManager.persist(rule);
        entityManager.flush();
        return rule;
    }

    public FlagRule findByIdAndConfig(Long id, Long configId) {
        return entityManager.createQuery(
                        "SELECT r FROM FlagRule r WHERE r.id = :id AND r.flagConfig.id = :configId",
                        FlagRule.class)
                .setParameter("id", id)
                .setParameter("configId", configId)
                .getResultStream()
                .findFirst()
                .orElse(null);
    }

    public void delete(FlagRule rule) {
        entityManager.remove(rule);
    }
}
