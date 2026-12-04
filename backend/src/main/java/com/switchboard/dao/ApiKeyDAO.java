package com.switchboard.dao;

import java.util.List;

import com.switchboard.model.ApiKey;
import com.switchboard.model.Project;
import com.switchboard.model.User;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@ApplicationScoped
public class ApiKeyDAO {

    @PersistenceContext(unitName = "default")
    private EntityManager entityManager;

    public ApiKey create(ApiKey apiKey, Long userId, Long projectId) {
        User owner = entityManager.getReference(User.class, userId);
        Project project = entityManager.find(Project.class, projectId);
        if (project == null || !project.getOwner().getId().equals(userId)) {
            throw new IllegalArgumentException("Project not found");
        }

        apiKey.setProject(project);
        apiKey.setCreatedBy(owner);
        entityManager.persist(apiKey);
        return apiKey;
    }

    public List<ApiKey> findByUserIdAndEnvironment(Long userId, ApiKey.Environment environment, Long projectId) {
        if (projectId == null) {
            return List.of();
        }
        return entityManager.createQuery(
                        "SELECT k FROM ApiKey k "
                                + "WHERE k.createdBy.id = :userId AND k.env = :environment AND k.project.id = :projectId "
                                + "ORDER BY k.createdAt DESC",
                        ApiKey.class)
                .setParameter("userId", userId)
                .setParameter("environment", environment.name().toLowerCase(java.util.Locale.ROOT))
                .setParameter("projectId", projectId)
                .getResultList();
    }

    public ApiKey findByIdAndUserId(Long id, Long userId) {
        return entityManager.createQuery(
                        "SELECT k FROM ApiKey k WHERE k.id = :id AND k.createdBy.id = :userId",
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
