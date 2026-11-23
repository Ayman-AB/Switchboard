package com.switchboard.dto;

import java.util.Map;

import jakarta.validation.constraints.NotBlank;

public record EvaluateRequest(
    @NotBlank String flag,
    Map<String, String> user
) {}
