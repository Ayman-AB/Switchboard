package com.switchboard.services;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

import com.switchboard.dao.EvaluateDao;
import com.switchboard.dto.EvaluateRequest;
import com.switchboard.dto.EvaluateResponse;
import com.switchboard.model.ApiKey;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

@ApplicationScoped
public class EvaluationService {
    @Inject 
    private EvaluateDao evaluateDao;

    @Transactional
    public EvaluateResponse evaluate(String rawkey, EvaluateRequest request) {
        if (rawkey == null || request == null || request.flag() == null) {
            return new EvaluateResponse(null, "Invalid request");
        }

        String hash;
        try {
            hash = HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(rawkey.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available", e);
        }

        ApiKey apiKey = evaluateDao.findApiKey(hash).orElse(null);
        if (apiKey == null || apiKey.getRevokedAt() != null) {
            return new EvaluateResponse(null, "Invalid API key");
        }

        var config = evaluateDao.findConfig(apiKey.getEnv(), apiKey.getProject().getId(), request.flag())
                .orElse(null);
        if (config == null) {
            return new EvaluateResponse(null, "Flag not found");
        }
        if (!Boolean.TRUE.equals(config.getEnabled())) {
            String maintenance = config.getMaintenanceMessage();
            if (maintenance != null && !maintenance.isBlank()) {
                return new EvaluateResponse("MAINTENANCE", maintenance);
            }
            return new EvaluateResponse("OFF", "Flag is disabled");
        }

        if (request.user() != null) {
            for (var rule : evaluateDao.findRules(config.getId())) {
                String actual = request.user().get(rule.getAttribute());
                if ("is".equalsIgnoreCase(rule.getOperator())
                        && actual != null
                        && actual.equalsIgnoreCase(rule.getValue())) {
                    return new EvaluateResponse(rule.getEffect(), "Matched rule");
                }
            }
        }

        if (evaluateDao.findRules(config.getId()).isEmpty()) {
            return new EvaluateResponse("ON", "Flag is enabled");
        }
        return new EvaluateResponse("OFF", "No rule matched");
    }

    
}
