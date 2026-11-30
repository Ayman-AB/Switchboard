package com.switchboard.services;

import com.switchboard.dao.UserDAO;
import com.switchboard.model.User;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

@ApplicationScoped
public class AuthServices {

    @Inject
    private UserDAO userDAO;

    @Transactional
    public User createUser(User user) {
        return userDAO.create(user);
    }

    public User getUserByEmail(String email) {
        // Implement logic to retrieve user by email
        if (email == null || email.isEmpty()) {
            throw new IllegalArgumentException("Email cannot be null or empty");
        }
        return userDAO.findByEmail(email);
    }

    public User getUserById(Long id) {
        // Implement logic to retrieve user by id
        if (id == null) {
            throw new IllegalArgumentException("ID cannot be null");
        }
        return userDAO.findById(id);
    }

    public User updateUser(User user) {
        // Implement logic to update user
        if (user == null) {
            throw new IllegalArgumentException("User cannot be null");
        }
        return userDAO.update(user);
    }
}
