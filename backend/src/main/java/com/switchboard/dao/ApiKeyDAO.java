package com.switchboard.dao;

import java.util.List;

import com.switchboard.model.ApiKey;
import com.switchboard.model.User;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@ApplicationScoped
public class ApiKeyDAO {

    @PersistenceContext(unitName = "default")
    private EntityManager entityManager;

    public ApiKey create(ApiKey apiKey, Long userId) {
        apiKey.setOwner(entityManager.getReference(User.class, userId));
        entityManager.persist(apiKey);
        return apiKey;
    }

    public List<ApiKey> findByUserIdAndEnvironment(Long userId, ApiKey.Environment environment) {
        return entityManager.createQuery(
                        "SELECT k FROM ApiKey k "
                                + "WHERE k.owner.id = :userId AND k.environment = :environment "
                                + "ORDER BY k.createdAt DESC",
                        ApiKey.class)
                .setParameter("userId", userId)
                .setParameter("environment", environment)
                .getResultList();
    }

    public ApiKey findByIdAndUserId(Long id, Long userId) {
        return entityManager.createQuery(
                        "SELECT k FROM ApiKey k WHERE k.id = :id AND k.owner.id = :userId",
                        ApiKey.class)
                .setParameter("id", id)
                .setParameter("userId", userId)
                .getResultList()
                .stream()
                .findFirst()
                .orElse(null);
    }

    public void delete(ApiKey apiKey) {
        entityManager.remove(apiKey);
    }
}
