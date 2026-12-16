package com.switchboard.dao;

import java.util.List;
import java.util.Optional;

import com.switchboard.model.ApiKey;
import com.switchboard.model.FlagConfig;
import com.switchboard.model.FlagRule;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@ApplicationScoped
public class EvaluateDao {
    @PersistenceContext(unitName = "default")
    private EntityManager em;

    public Optional<ApiKey> findApiKey(String hash) {
        return em.createQuery(
                        "select k from ApiKey k where k.keyHash = :hash",
                        ApiKey.class)
                .setParameter("hash", hash)
                .getResultStream()
                .findFirst();
    }

    public Optional<FlagConfig> findConfig(String env, Long projectId, String flagKey) {
        return em.createQuery(
                        "select c from FlagConfig c where c.env = :env "
                                + "and c.flag.project.id = :projectId and c.flag.key = :flagKey",
                        FlagConfig.class)
                .setParameter("env", env)
                .setParameter("projectId", projectId)
                .setParameter("flagKey", flagKey)
                .getResultStream()
                .findFirst();
    }

    public List<FlagRule> findRules(Long configId) {
        return em.createQuery("select r from FlagRule r where r.flagConfig.id = :c order by r.position, r.id", FlagRule.class)
                 .setParameter("c", configId).getResultList();
    }
}
