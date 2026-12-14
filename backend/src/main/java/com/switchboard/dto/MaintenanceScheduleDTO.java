package com.switchboard.dto;

import java.time.Instant;

import com.switchboard.model.MaintenanceScheduleStatus;

public record MaintenanceScheduleDTO(
        Long id,
        Instant startAt,
        Instant endAt,
        String message,
        MaintenanceScheduleStatus status,
        Instant createdAt,
        Instant startedAt,
        Instant endedAt) {
}
