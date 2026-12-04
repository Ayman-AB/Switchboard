package com.switchboard.services;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

import com.switchboard.dao.ApiKeyDAO;
import com.switchboard.model.ApiKey;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

@ApplicationScoped
public class ApiKeys {

    private static final SecureRandom RANDOM = new SecureRandom();

    @Inject
    private ApiKeyDAO apiKeyDAO;

    public static String generateKey(ApiKey.Environment environment) {
        byte[] bytes = new byte[32]; // 256 bits
        RANDOM.nextBytes(bytes);

        return "sb_" + environment.name().toLowerCase(Locale.ROOT) + "_" +
                Base64.getUrlEncoder()
                        .withoutPadding()
                        .encodeToString(bytes);
    }

    @Transactional
    public CreatedKey create(String name, Long userId, ApiKey.Environment environment, Long projectId) {
        String secret = generateKey(environment);
        ApiKey apiKey = new ApiKey();
        apiKey.setName(name);
        apiKey.setKeyHash(hashKey(secret));
        apiKey.setKeyPrefix(secret.substring(0, 16));
        apiKey.setStatus(ApiKey.Status.ACTIVE);
        apiKey.setEnvironment(environment);

        return new CreatedKey(apiKeyDAO.create(apiKey, userId, projectId), secret);
    }

    @Transactional
    public List<ApiKey> list(Long userId, ApiKey.Environment environment, Long projectId) {
        return apiKeyDAO.findByUserIdAndEnvironment(userId, environment, projectId);
    }

    @Transactional
    public boolean setStatus(Long id, Long userId, ApiKey.Status status) {
        ApiKey apiKey = apiKeyDAO.findByIdAndUserId(id, userId);
        if (apiKey == null) {
            return false;
        }

        apiKey.setStatus(status);
        return true;
    }

    @Transactional
    public boolean delete(Long id, Long userId) {
        ApiKey apiKey = apiKeyDAO.findByIdAndUserId(id, userId);
        if (apiKey == null) {
            return false;
        }

        apiKeyDAO.delete(apiKey);
        return true;
    }

    private String hashKey(String secret) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256")
                    .digest(secret.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available", e);
        }
    }

    public record CreatedKey(ApiKey apiKey, String secret) {
    }
}
