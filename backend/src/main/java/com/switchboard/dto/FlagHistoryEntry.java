package com.switchboard.dto;

import java.time.Instant;

public record FlagHistoryEntry(
        Long id,
        String projectName,
        String flagKey,
        String flagName,
        String environment,
        String actor,
        String action,
        String beforeState,
        String afterState,
        Instant createdAt) {
}
