package com.switchboard.dao;

import java.util.List;

import com.switchboard.model.Environment;
import com.switchboard.model.Project;
import com.switchboard.model.User;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@ApplicationScoped
public class ProjectDAO {

    @PersistenceContext(unitName = "default")
    private EntityManager entityManager;

    public Project create(Project project) {
        entityManager.persist(project);
        entityManager.flush(); // pour obtenir l'id tout de suite
        return project;
    }

    public Environment createEnvironment(Environment env) {
        entityManager.persist(env);
        return env;
    }

    public List<Project> findByOwner(Long ownerId) {
        return entityManager
                .createQuery("SELECT p FROM Project p WHERE p.owner.id = :owner ORDER BY p.createdAt DESC", Project.class)
                .setParameter("owner", ownerId)
                .getResultList();
    }

    public User getUserReference(Long userId) {
        return entityManager.getReference(User.class, userId);
    }

    public Project findById(Long id) {
        return entityManager.find(Project.class, id);
    }

    public void delete(Project project) {
        // environnements, flags, etc. : supprimes par ON DELETE CASCADE (base de donnees)
        Long id = project.getId();
        entityManager.createQuery("DELETE FROM FlagHistory h WHERE h.project.id = :id").setParameter("id", id).executeUpdate();
        entityManager.createQuery("DELETE FROM FlagRule r WHERE r.flagConfig.id IN (SELECT c.id FROM FlagConfig c WHERE c.flag.id IN (SELECT f.id FROM Flag f WHERE f.project.id = :id))").setParameter("id", id).executeUpdate();
        entityManager.createQuery("DELETE FROM FlagConfig c WHERE c.flag.id IN (SELECT f.id FROM Flag f WHERE f.project.id = :id)").setParameter("id", id).executeUpdate();
        entityManager.createQuery("DELETE FROM Flag f WHERE f.project.id = :id").setParameter("id", id).executeUpdate();
        entityManager.createQuery("DELETE FROM ApiKey k WHERE k.project.id = :id").setParameter("id", id).executeUpdate();
        entityManager.remove(project);
    }

    public long countFlags(Long projectId) {
        Number n = (Number) entityManager
                .createNativeQuery("SELECT count(*) FROM flags WHERE project_id = :id")
                .setParameter("id", projectId)
                .getSingleResult();
        return n.longValue();
    }

    public long countEnvironments(Long projectId) {
        Number n = (Number) entityManager
                .createNativeQuery("SELECT count(*) FROM environments WHERE project_id = :id")
                .setParameter("id", projectId)
                .getSingleResult();
        return n.longValue();
    }
}
