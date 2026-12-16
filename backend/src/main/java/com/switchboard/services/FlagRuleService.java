package com.switchboard.services;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

import com.switchboard.dao.FlagDAO;
import com.switchboard.dao.FlagRuleDAO;
import com.switchboard.dto.FlagRuleDTO;
import com.switchboard.model.Flag;
import com.switchboard.model.FlagConfig;
import com.switchboard.model.HistoryAction;
import com.switchboard.model.FlagRule;
import com.switchboard.model.Project;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

@ApplicationScoped
public class FlagRuleService {
    private record RuleValues(String attribute, String operator, String value, String effect) {}

    public static class RuleException extends RuntimeException {
        private final int status;

        public RuleException(int status, String message) {
            super(message);
            this.status = status;
        }

        public int getStatus() {
            return status;
        }
    }

    @Inject
    private FlagDAO flagDAO;

    @Inject
    private FlagRuleDAO ruleDAO;

    @Inject
    private ProjectService projectService;

    @Transactional
    public List<FlagRuleDTO> list(Long userId, Long projectId, String flagKey, String environment) {
        FlagConfig config = ownedConfig(userId, projectId, flagKey, environment);
        return ruleDAO.findByConfig(config.getId()).stream().map(FlagRuleService::toDTO).toList();
    }

    @Transactional
    public FlagRuleDTO create(Long userId, Long projectId, String flagKey, String environment,
                              String attribute, String operator, String value, String effect) {
        FlagConfig config = ownedConfig(userId, projectId, flagKey, environment);
        RuleValues values = validateValues(attribute, operator, value, effect);

        FlagRule rule = new FlagRule();
        rule.setFlagConfig(config);
        rule.setPosition(ruleDAO.nextPosition(config.getId()));
        applyValues(rule, values);
        FlagRule created = ruleDAO.create(rule);
        recordHistory(config, userId, HistoryAction.RULE_CREATED, null, describeRule(values));
        return toDTO(created);
    }

    @Transactional
    public FlagRuleDTO update(Long userId, Long projectId, String flagKey, String environment, Long ruleId,
                              String attribute, String operator, String value, String effect) {
        FlagConfig config = ownedConfig(userId, projectId, flagKey, environment);
        FlagRule rule = ruleDAO.findByIdAndConfig(ruleId, config.getId());
        if (rule == null) {
            throw new RuleException(404, "Rule not found");
        }

        RuleValues before = valuesOf(rule);
        RuleValues values = validateValues(attribute, operator, value, effect);
        if (!before.equals(values)) {
            applyValues(rule, values);
            recordHistory(config, userId, HistoryAction.RULE_UPDATED,
                    describeRule(before), describeRule(values));
        }
        return toDTO(rule);
    }

    @Transactional
    public boolean delete(Long userId, Long projectId, String flagKey, String environment, Long ruleId) {
        FlagConfig config = ownedConfig(userId, projectId, flagKey, environment);
        FlagRule rule = ruleDAO.findByIdAndConfig(ruleId, config.getId());
        if (rule == null) {
            return false;
        }
        String before = describeRule(valuesOf(rule));
        ruleDAO.delete(rule);
        recordHistory(config, userId, HistoryAction.RULE_DELETED, before, null);
        return true;
    }

    @Transactional
    public List<FlagRuleDTO> move(Long userId, Long projectId, String flagKey, String environment,
                                  Long ruleId, String direction) {
        FlagConfig config = ownedConfig(userId, projectId, flagKey, environment);
        String cleanDirection = direction == null ? "" : direction.trim().toLowerCase(Locale.ROOT);
        if (!"up".equals(cleanDirection) && !"down".equals(cleanDirection)) {
            throw new RuleException(400, "Direction must be up or down");
        }

        List<FlagRule> rules = new ArrayList<>(ruleDAO.findByConfig(config.getId()));
        int index = -1;
        for (int i = 0; i < rules.size(); i++) {
            if (rules.get(i).getId().equals(ruleId)) {
                index = i;
                break;
            }
        }
        if (index < 0) {
            throw new RuleException(404, "Rule not found");
        }

        int targetIndex = index + ("up".equals(cleanDirection) ? -1 : 1);
        if (targetIndex >= 0 && targetIndex < rules.size()) {
            String ruleDescription = describeRule(valuesOf(rules.get(index)));
            String before = "Priority " + (index + 1) + ": " + ruleDescription;
            Collections.swap(rules, index, targetIndex);
            for (int i = 0; i < rules.size(); i++) {
                rules.get(i).setPosition(i);
            }
            recordHistory(config, userId, HistoryAction.RULE_PRIORITY_CHANGED,
                    before, "Priority " + (targetIndex + 1) + ": " + ruleDescription);
        }
        return rules.stream().map(FlagRuleService::toDTO).toList();
    }

    private FlagConfig ownedConfig(Long userId, Long projectId, String flagKey, String environment) {
        if (flagDAO.getUser(userId) == null) {
            throw new RuleException(401, "Authentication required");
        }
        if (projectId == null) {
            throw new RuleException(400, "No active project");
        }
        Project project = projectService.getOwnedProject(userId, projectId);
        if (project == null) {
            throw new RuleException(404, "Project not found");
        }
        Flag flag = flagDAO.findByKey(project.getId(), flagKey);
        if (flag == null) {
            throw new RuleException(404, "Flag not found");
        }
        String env;
        try {
            env = FlagService.normalizeEnv(environment);
        } catch (FlagService.FlagException exception) {
            throw new RuleException(exception.getStatus(), exception.getMessage());
        }
        FlagConfig config = flagDAO.findConfig(flag.getId(), env);
        if (config == null) {
            throw new RuleException(404, "Flag environment not found");
        }
        return config;
    }

    private static RuleValues validateValues(String attribute, String operator, String value, String effect) {
        String cleanAttribute = attribute == null ? "" : attribute.trim();
        String cleanValue = value == null ? "" : value.trim();
        String cleanOperator = operator == null ? "" : operator.trim().toLowerCase(Locale.ROOT);
        String cleanEffect = effect == null ? "" : effect.trim().toUpperCase(Locale.ROOT);

        if (cleanAttribute.isEmpty() || cleanAttribute.length() > 50) {
            throw new RuleException(400, "Attribute must be between 1 and 50 characters");
        }
        if (!"is".equals(cleanOperator)) {
            throw new RuleException(400, "Operator must be is");
        }
        if (cleanValue.isEmpty() || cleanValue.length() > 500) {
            throw new RuleException(400, "Value must be between 1 and 500 characters");
        }
        if (!"ON".equals(cleanEffect) && !"OFF".equals(cleanEffect)) {
            throw new RuleException(400, "Effect must be ON or OFF");
        }
        return new RuleValues(cleanAttribute, cleanOperator, cleanValue, cleanEffect);
    }

    private static void applyValues(FlagRule rule, RuleValues values) {
        rule.setAttribute(values.attribute());
        rule.setOperator(values.operator());
        rule.setValue(values.value());
        rule.setEffect(values.effect());
    }

    private static RuleValues valuesOf(FlagRule rule) {
        return new RuleValues(rule.getAttribute(), rule.getOperator(), rule.getValue(), rule.getEffect());
    }

    private void recordHistory(FlagConfig config, Long userId, HistoryAction action,
                               String before, String after) {
        Flag flag = config.getFlag();
        flagDAO.addHistory(flag.getProject(), flag, flag.getKey(), config.getEnv(),
                userId, action, before, after);
    }

    private static String describeRule(RuleValues values) {
        return values.attribute() + " " + values.operator() + " " + values.value() + " => " + values.effect();
    }

    private static FlagRuleDTO toDTO(FlagRule rule) {
        return new FlagRuleDTO(
                rule.getId(),
                rule.getPosition(),
                rule.getAttribute(),
                rule.getOperator(),
                rule.getValue(),
                rule.getEffect());
    }
}
