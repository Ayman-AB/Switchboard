package com.switchboard.dao;

import java.util.List;

import com.switchboard.model.Flag;
import com.switchboard.model.FlagConfig;
import com.switchboard.model.FlagHistory;
import com.switchboard.model.Project;
import com.switchboard.model.User;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@ApplicationScoped
public class FlagDAO {

    @PersistenceContext(unitName = "default")
    private EntityManager entityManager;

    /** Tous les flags d'un projet avec leur config pour un environnement (DEV ou PROD). */
    public List<FlagConfig> findConfigs(Long projectId, String env) {
        return entityManager
                .createQuery("SELECT c FROM FlagConfig c JOIN FETCH c.flag "
                        + "WHERE c.flag.project.id = :projectId AND c.env = :env ORDER BY c.flag.createdAt DESC",
                        FlagConfig.class)
                .setParameter("projectId", projectId)
                .setParameter("env", env)
                .getResultList();
    }

    public Flag findByKey(Long projectId, String key) {
        return entityManager
                .createQuery("SELECT f FROM Flag f WHERE f.project.id = :projectId AND f.key = :key", Flag.class)
                .setParameter("projectId", projectId)
                .setParameter("key", key)
                .getResultStream()
                .findFirst()
                .orElse(null);
    }

    public FlagConfig findConfig(Long flagId, String env) {
        return entityManager
                .createQuery("SELECT c FROM FlagConfig c WHERE c.flag.id = :flagId AND c.env = :env",
                        FlagConfig.class)
                .setParameter("flagId", flagId)
                .setParameter("env", env)
                .getResultStream()
                .findFirst()
                .orElse(null);
    }

    public Flag createFlag(Flag flag) {
        entityManager.persist(flag);
        entityManager.flush(); // pour obtenir l'id tout de suite
        return flag;
    }

    public FlagConfig createConfig(FlagConfig config) {
        entityManager.persist(config);
        return config;
    }

    public User getUser(Long userId) {
        return entityManager.find(User.class, userId);
    }

    /** Ecrit une ligne dans flag_history (affichee par la page History d'Ayman). */
    public void addHistory(Project project, Flag flag, String flagKey, String env, Long userId,
                           String action, String before, String after) {
        FlagHistory h = new FlagHistory();
        h.setProject(project);
        h.setFlag(flag);
        h.setFlagKey(flagKey);
        h.setEnv(env);
        User user = getUser(userId);
        h.setUser(user);
        h.setUserEmail(user == null ? null : user.getEmail());
        h.setAction(action);
        h.setBeforeState(before);
        h.setAfterState(after);
        entityManager.persist(h);
    }

    /** Supprime un flag : l'historique est conserve (flag_id mis a null), le reste est supprime. */
    public void deleteFlag(Flag flag) {
        Long id = flag.getId();
        entityManager.createQuery("UPDATE FlagHistory h SET h.flag = null WHERE h.flag.id = :id")
                .setParameter("id", id).executeUpdate();
        entityManager.createQuery("DELETE FROM FlagRule r WHERE r.flagConfig.id IN "
                + "(SELECT c.id FROM FlagConfig c WHERE c.flag.id = :id)")
                .setParameter("id", id).executeUpdate();
        entityManager.createQuery("DELETE FROM FlagConfig c WHERE c.flag.id = :id")
                .setParameter("id", id).executeUpdate();
        entityManager.remove(flag);
    }
}