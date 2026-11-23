package com.switchboard.services;

import java.util.List;

import com.switchboard.dao.FlagHistoryDAO;
import com.switchboard.model.FlagHistory;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

@ApplicationScoped
public class FlagHistoryService {

    @Inject
    private FlagHistoryDAO flagHistoryDAO;

    @Transactional
    public List<FlagHistory> findByOwnerAndEnvironment(Long ownerId, String environment) {
        return flagHistoryDAO.findByOwnerAndEnvironment(ownerId, environment);
    }
}
