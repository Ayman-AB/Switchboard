package com.switchboard.dto;

import java.time.Instant;

public record NextMaintenance(Instant startsAt, Instant endsAt, String message) {
}
