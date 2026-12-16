package com.switchboard.dto;

public record FlagRuleDTO(
        Long id,
        Integer position,
        String attribute,
        String operator,
        String value,
        String effect) {
}
