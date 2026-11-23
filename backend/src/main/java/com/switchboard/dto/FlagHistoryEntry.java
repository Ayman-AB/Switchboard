package com.switchboard.dto;

import java.time.LocalDateTime;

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
        LocalDateTime createdAt) {
}
