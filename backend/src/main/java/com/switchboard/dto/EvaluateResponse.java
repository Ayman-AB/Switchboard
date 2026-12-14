package com.switchboard.dto;

import java.time.Instant;

public record EvaluateResponse(
        String variant,
        String message,
        NextMaintenance nextMaintenance,
        Instant serverTime) {
}