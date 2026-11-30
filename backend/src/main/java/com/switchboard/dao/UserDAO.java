package com.switchboard.dao;

import com.switchboard.model.User;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;


@ApplicationScoped
public class UserDAO {


    @PersistenceContext(unitName = "default")
    private EntityManager entityManager;

    public User create(User user){
        entityManager.persist(user);
        return user;
    }

    public User findByEmail(String email){
        return entityManager.createQuery("SELECT u FROM User u where u.email = :email", User.class)
                .setParameter("email", email)
                .getResultList()
                .stream()
                .findFirst()
                .orElse(null);
    }

    public User findById(Long id){
        return entityManager.find(User.class, id);
    }
    public User update(User user){
        return entityManager.merge(user);
    }

}
 