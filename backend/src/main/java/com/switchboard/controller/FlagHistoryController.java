package com.switchboard.controller;

import java.util.List;
import java.util.Locale;
import java.util.Map;

import com.switchboard.dto.FlagHistoryEntry;
import com.switchboard.model.FlagHistory;
import com.switchboard.services.FlagHistoryService;

import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/history")
@Produces(MediaType.APPLICATION_JSON)
public class FlagHistoryController {

    @Inject
    private FlagHistoryService flagHistoryService;

    @GET
    public Response list(
            @QueryParam("environment") String environment,
            @Context HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        Object sessionUserId = session == null ? null : session.getAttribute("userid");
        if (!(sessionUserId instanceof Number userIdNumber)) {
            return Response.status(Response.Status.UNAUTHORIZED).build();
        }
        if (!"dev".equalsIgnoreCase(environment) && !"prod".equalsIgnoreCase(environment)) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Map.of("error", "Environment must be dev or prod"))
                    .build();
        }

        List<FlagHistoryEntry> entries = flagHistoryService
                .findByOwnerAndEnvironment(userIdNumber.longValue(), environment.toLowerCase(Locale.ROOT))
                .stream()
                .map(FlagHistoryController::toEntry)
                .toList();
        return Response.ok(entries).build();
    }

    private static FlagHistoryEntry toEntry(FlagHistory history) {
        String actor = history.getUserEmail();
        if (history.getUser() != null) {
            String fullName = history.getUser().getFullName();
            if (fullName != null && !fullName.isBlank()) {
                actor = fullName;
            }
        }
        if (actor == null || actor.isBlank()) {
            actor = "Unknown user";
        }

        return new FlagHistoryEntry(
                history.getId(),
                history.getProject().getName(),
                history.getFlagKey(),
                history.getFlag() == null ? history.getFlagKey() : history.getFlag().getName(),
                history.getEnv(),
                actor,
                history.getAction(),
                history.getBeforeState(),
                history.getAfterState(),
                history.getCreatedAt());
    }
}
