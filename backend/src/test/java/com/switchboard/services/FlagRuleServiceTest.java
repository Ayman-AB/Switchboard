package com.switchboard.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Field;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.switchboard.dao.FlagDAO;
import com.switchboard.dao.FlagRuleDAO;
import com.switchboard.model.Flag;
import com.switchboard.model.FlagConfig;
import com.switchboard.model.HistoryAction;
import com.switchboard.model.FlagRule;
import com.switchboard.model.Project;
import com.switchboard.model.User;

class FlagRuleServiceTest {
    private final User user = new User();
    private final Project project = new Project();
    private final Flag flag = new Flag();
    private final FlagConfig config = new FlagConfig();
    private final CapturingRuleDAO ruleDAO = new CapturingRuleDAO();
    private final StubFlagDAO flagDAO = new StubFlagDAO();
    private FlagRuleService service;

    @BeforeEach
    void setUp() throws Exception {
        user.setId(7L);
        project.setId(11L);
        flag.setProject(project);
        flag.setKey("new-checkout");
        config.setId(19L);
        config.setFlag(flag);
        config.setEnv("dev");

        service = new FlagRuleService();
        inject(service, "flagDAO", flagDAO);
        inject(service, "ruleDAO", ruleDAO);
        inject(service, "projectService", new StubProjectService());
    }

    @Test
    void createTrimsValuesAndAppendsToTheEnvironmentRules() {
        ruleDAO.nextPosition = 3;

        var result = service.create(7L, 11L, "new-checkout", "DEV",
                " country ", " IS ", " US ", " on ");

        assertEquals(101L, result.id());
        assertEquals(3, result.position());
        assertEquals("country", result.attribute());
        assertEquals("is", result.operator());
        assertEquals("US", result.value());
        assertEquals("ON", result.effect());
        assertEquals(config, ruleDAO.savedRule.getFlagConfig());
        assertEquals(HistoryAction.RULE_CREATED, flagDAO.historyAction);
        assertEquals("country is US => ON", flagDAO.historyAfter);
        assertEquals(project, flagDAO.historyProject);
        assertEquals("new-checkout", flagDAO.historyFlagKey);
        assertEquals("dev", flagDAO.historyEnvironment);
        assertEquals(7L, flagDAO.historyUserId);
    }

    @Test
    void createRejectsUnsupportedOperatorsAndEffects() {
        var operatorError = assertThrows(FlagRuleService.RuleException.class,
                () -> service.create(7L, 11L, "new-checkout", "dev", "country", "contains", "US", "ON"));
        var effectError = assertThrows(FlagRuleService.RuleException.class,
                () -> service.create(7L, 11L, "new-checkout", "dev", "country", "is", "US", "MAINTENANCE"));

        assertEquals(400, operatorError.getStatus());
        assertEquals(400, effectError.getStatus());
        assertTrue(ruleDAO.savedRule == null);
    }

    @Test
    void updateChangesRuleValuesAndPreservesPriority() {
        FlagRule existing = rule(23L, 4);
        ruleDAO.lookupRule = existing;

        var result = service.update(7L, 11L, "new-checkout", "dev", 23L,
                " plan ", " IS ", " premium ", " off ");

        assertEquals(23L, result.id());
        assertEquals(4, result.position());
        assertEquals("plan", result.attribute());
        assertEquals("is", result.operator());
        assertEquals("premium", result.value());
        assertEquals("OFF", result.effect());
        assertEquals(HistoryAction.RULE_UPDATED, flagDAO.historyAction);
        assertEquals("country is US => ON", flagDAO.historyBefore);
        assertEquals("plan is premium => OFF", flagDAO.historyAfter);
    }

    @Test
    void updateRejectsInvalidValuesWithoutChangingTheRule() {
        FlagRule existing = rule(23L, 4);
        ruleDAO.lookupRule = existing;

        var error = assertThrows(FlagRuleService.RuleException.class,
                () -> service.update(7L, 11L, "new-checkout", "dev", 23L,
                        "plan", "is", "premium", "MAINTENANCE"));

        assertEquals(400, error.getStatus());
        assertEquals("ON", existing.getEffect());
        assertTrue(flagDAO.historyAction == null);
    }

    @Test
    void updateWithUnchangedValuesDoesNotAddHistory() {
        FlagRule existing = rule(23L, 4);
        ruleDAO.lookupRule = existing;

        service.update(7L, 11L, "new-checkout", "dev", 23L,
                "country", "is", "US", "ON");

        assertTrue(flagDAO.historyAction == null);
    }

    @Test
    void updateReturnsNotFoundForRuleOutsideTheEnvironment() {
        var error = assertThrows(FlagRuleService.RuleException.class,
                () -> service.update(7L, 11L, "new-checkout", "dev", 23L,
                        "plan", "is", "premium", "ON"));

        assertEquals(404, error.getStatus());
    }

    @Test
    void moveSwapsAdjacentRulesAndNormalizesPositions() {
        ruleDAO.rules = List.of(rule(21L, 4), rule(22L, 9));

        var result = service.move(7L, 11L, "new-checkout", "dev", 22L, "up");

        assertEquals(List.of(22L, 21L), result.stream().map(rule -> rule.id()).toList());
        assertEquals(List.of(0, 1), result.stream().map(rule -> rule.position()).toList());
        assertEquals(HistoryAction.RULE_PRIORITY_CHANGED, flagDAO.historyAction);
        assertEquals("Priority 2: country is US => ON", flagDAO.historyBefore);
        assertEquals("Priority 1: country is US => ON", flagDAO.historyAfter);
    }

    @Test
    void moveAtBoundaryDoesNotChangeOrder() {
        ruleDAO.rules = List.of(rule(21L, 0), rule(22L, 1));

        var result = service.move(7L, 11L, "new-checkout", "dev", 21L, "up");

        assertEquals(List.of(21L, 22L), result.stream().map(rule -> rule.id()).toList());
        assertTrue(flagDAO.historyAction == null);
    }

    @Test
    void deleteWritesRuleHistory() {
        ruleDAO.lookupRule = rule(23L, 4);

        assertTrue(service.delete(7L, 11L, "new-checkout", "dev", 23L));

        assertEquals(HistoryAction.RULE_DELETED, flagDAO.historyAction);
        assertEquals("country is US => ON", flagDAO.historyBefore);
        assertTrue(flagDAO.historyAfter == null);
    }

    @Test
    void moveRejectsInvalidDirection() {
        var error = assertThrows(FlagRuleService.RuleException.class,
                () -> service.move(7L, 11L, "new-checkout", "dev", 21L, "sideways"));

        assertEquals(400, error.getStatus());
    }

    private static FlagRule rule(long id, int position) {
        FlagRule rule = new FlagRule();
        rule.setId(id);
        rule.setPosition(position);
        rule.setAttribute("country");
        rule.setOperator("is");
        rule.setValue("US");
        rule.setEffect("ON");
        return rule;
    }

    private static void inject(Object target, String name, Object value) throws Exception {
        Field field = target.getClass().getDeclaredField(name);
        field.setAccessible(true);
        field.set(target, value);
    }

    private class StubFlagDAO extends FlagDAO {
        private HistoryAction historyAction;
        private Project historyProject;
        private String historyFlagKey;
        private String historyEnvironment;
        private Long historyUserId;
        private String historyBefore;
        private String historyAfter;

        @Override
        public User getUser(Long userId) {
            return user;
        }

        @Override
        public Flag findByKey(Long projectId, String key) {
            return flag;
        }

        @Override
        public FlagConfig findConfig(Long flagId, String environment) {
            return config;
        }

        @Override
        public void addHistory(Project project, Flag flag, String flagKey, String env, Long userId,
                               HistoryAction action, String before, String after) {
            historyProject = project;
            historyFlagKey = flagKey;
            historyEnvironment = env;
            historyUserId = userId;
            historyAction = action;
            historyBefore = before;
            historyAfter = after;
        }
    }

    private class StubProjectService extends ProjectService {
        @Override
        public Project getOwnedProject(Long userId, Long projectId) {
            return project;
        }
    }

    private static class CapturingRuleDAO extends FlagRuleDAO {
        private int nextPosition;
        private FlagRule savedRule;
        private FlagRule lookupRule;
        private FlagRule deletedRule;
        private List<FlagRule> rules = List.of();

        @Override
        public int nextPosition(Long configId) {
            return nextPosition;
        }

        @Override
        public FlagRule create(FlagRule rule) {
            savedRule = rule;
            rule.setId(101L);
            return rule;
        }

        @Override
        public FlagRule findByIdAndConfig(Long id, Long configId) {
            return lookupRule != null && lookupRule.getId().equals(id) ? lookupRule : null;
        }

        @Override
        public void delete(FlagRule rule) {
            deletedRule = rule;
        }

        @Override
        public List<FlagRule> findByConfig(Long configId) {
            return rules;
        }
    }
}
