package com.switchboard.services;

import java.security.SecureRandom;
import java.time.LocalDateTime;

import com.switchboard.dao.PasswordResetChallengeDAO;
import com.switchboard.dao.UserDAO;
import com.switchboard.model.PasswordResetChallenge;
import com.switchboard.model.User;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

@ApplicationScoped
public class PasswordResetService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int CODE_LIFETIME_MINUTES = 10;

    @Inject
    private PasswordResetChallengeDAO challengeDAO;
    @Inject
    private UserDAO userDAO;
    @Inject
    private PasswordService passwordService;

    @Transactional
    public String createChallenge(Long userId) {
        User user = userDAO.findById(userId);
        if (user == null) {
            throw new IllegalArgumentException("User does not exist");
        }

        String code = Integer.toString(100_000 + RANDOM.nextInt(900_000));
        LocalDateTime createdAt = LocalDateTime.now();
        challengeDAO.expirePendingByUserId(userId);
        challengeDAO.create(new PasswordResetChallenge(
                user,
                code,
                createdAt,
                createdAt.plusMinutes(CODE_LIFETIME_MINUTES),
                PasswordResetChallenge.PENDING));
        return code;
    }

    @Transactional
    public void invalidatePendingChallenge(Long userId) {
        challengeDAO.expirePendingByUserId(userId);
    }

    @Transactional
    public boolean verifyAndUpdatePassword(Long userId, String code, String newPassword) {
        PasswordResetChallenge challenge = challengeDAO.findPendingByUserId(userId);
        if (challenge == null) {
            return false;
        }

        if (!challenge.getExpiresAt().isAfter(LocalDateTime.now())) {
            challenge.setStatus(PasswordResetChallenge.EXPIRED);
            return false;
        }

        if (!challenge.getCode().equals(code)) {
            return false;
        }

        User user = userDAO.findById(userId);
        if (user == null) {
            return false;
        }
        user.setPassword_hash(passwordService.hash(newPassword));
        userDAO.update(user);
        challenge.setStatus(PasswordResetChallenge.USED);
        return true;
    }
}
