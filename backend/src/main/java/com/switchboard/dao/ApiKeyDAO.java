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

    public ApiKey create(ApiKey apiKey, Long userId) {
        User owner = entityManager.getReference(User.class, userId);
        List<Project> projects = entityManager.createQuery(
                        "SELECT p FROM Project p WHERE p.owner.id = :ownerId ORDER BY p.id",
                        Project.class)
                .setParameter("ownerId", userId)
                .setMaxResults(1)
                .getResultList();

        Project project;
        if (projects.isEmpty()) {
            project = new Project();
            project.setOwner(owner);
            project.setName("Default project");
            project.setDescription("Automatically created project");
            entityManager.persist(project);
        } else {
            project = projects.get(0);
        }

        apiKey.setProject(project);
        apiKey.setCreatedBy(owner);
        entityManager.persist(apiKey);
        return apiKey;
    }

    public List<ApiKey> findByUserIdAndEnvironment(Long userId, ApiKey.Environment environment) {
        return entityManager.createQuery(
                        "SELECT k FROM ApiKey k "
                                + "WHERE k.createdBy.id = :userId AND k.env = :environment "
                                + "ORDER BY k.createdAt DESC",
                        ApiKey.class)
                .setParameter("userId", userId)
                .setParameter("environment", environment.name().toLowerCase(java.util.Locale.ROOT))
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
