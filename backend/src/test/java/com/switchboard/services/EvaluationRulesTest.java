package com.switchboard.services;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.lang.reflect.Field;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.switchboard.dao.EvaluateDao;
import com.switchboard.dao.MaintenanceScheduleDAO;
import com.switchboard.dto.EvaluateRequest;
import com.switchboard.model.ApiKey;
import com.switchboard.model.FlagConfig;
import com.switchboard.model.FlagRule;
import com.switchboard.model.Project;

class EvaluationRulesTest {
    private final ApiKey apiKey = new ApiKey();
    private final Project project = new Project();
    private final FlagConfig config = new FlagConfig();
    private final StubEvaluateDAO evaluateDAO = new StubEvaluateDAO();
    private EvaluationService service;

    @BeforeEach
    void setUp() throws Exception {
        project.setId(12L);
        apiKey.setEnvironment(ApiKey.Environment.DEV);
        apiKey.setProject(project);
        config.setId(27L);
        config.setEnabled(true);

        service = new EvaluationService();
        inject(service, "evaluateDao", evaluateDAO);
        inject(service, "maintenanceScheduleDAO", new MaintenanceScheduleDAO() {
            @Override
            public com.switchboard.model.MaintenanceSchedule findNextPending(Long configId) {
                return null;
            }
        });
        inject(service, "clock", Clock.fixed(Instant.parse("2026-12-16T00:00:00Z"), ZoneOffset.UTC));
    }

    @Test
    void firstCaseInsensitiveMatchDeterminesTheResult() {
        evaluateDAO.rules = List.of(rule(0, "country", "US", "OFF"), rule(1, "country", "us", "ON"));

        var result = service.evaluate("secret", new EvaluateRequest("checkout", Map.of("country", "Us")));

        assertEquals("OFF", result.variant());
        assertEquals("Matched rule", result.message());
    }

    @Test
    void nonMatchingRulesReturnOff() {
        evaluateDAO.rules = List.of(rule(0, "country", "CA", "ON"));

        var result = service.evaluate("secret", new EvaluateRequest("checkout", Map.of("country", "US")));

        assertEquals("OFF", result.variant());
        assertEquals("No rule matched", result.message());
    }

    private static FlagRule rule(int position, String attribute, String value, String effect) {
        FlagRule rule = new FlagRule();
        rule.setPosition(position);
        rule.setAttribute(attribute);
        rule.setOperator("is");
        rule.setValue(value);
        rule.setEffect(effect);
        return rule;
    }

    private static void inject(Object target, String name, Object value) throws Exception {
        Field field = target.getClass().getDeclaredField(name);
        field.setAccessible(true);
        field.set(target, value);
    }

    private class StubEvaluateDAO extends EvaluateDao {
        private List<FlagRule> rules = List.of();

        @Override
        public Optional<ApiKey> findApiKey(String hash) {
            return Optional.of(apiKey);
        }

        @Override
        public Optional<FlagConfig> findConfig(String env, Long projectId, String flagKey) {
            return Optional.of(config);
        }

        @Override
        public List<FlagRule> findRules(Long configId) {
            return rules;
        }
    }
}
