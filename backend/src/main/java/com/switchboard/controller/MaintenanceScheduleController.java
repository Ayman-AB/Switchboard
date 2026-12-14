package com.switchboard.controller;

import java.util.List;

import com.switchboard.dto.MaintenanceScheduleDTO;
import com.switchboard.services.FlagService;
import com.switchboard.services.MaintenanceScheduleService;
import com.switchboard.services.MaintenanceScheduleService.ScheduleException;

import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.FormParam;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/flags/{key}/maintenance-schedules")
@Produces(MediaType.APPLICATION_JSON)
public class MaintenanceScheduleController {
    @Inject
    private MaintenanceScheduleService scheduleService;

    @GET
    public Response list(@Context HttpServletRequest request,
                        @PathParam("key") String key,
                        @QueryParam("projectId") Long projectId,
                        @QueryParam("env") String environment) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        try {
            return Response.ok(scheduleService.list(userId, currentProjectId(request, projectId), key, environment))
                    .build();
        } catch (ScheduleException exception) {
            return error(exception);
        } catch (FlagService.FlagException exception) {
            return error(exception);
        }
    }

    @POST
    public Response create(@Context HttpServletRequest request,
                           @PathParam("key") String key,
                           @QueryParam("projectId") Long projectId,
                           @QueryParam("env") String queryEnvironment,
                           @FormParam("env") String formEnvironment,
                           @FormParam("startAt") String startAt,
                           @FormParam("endAt") String endAt,
                           @FormParam("message") String message) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        try {
            MaintenanceScheduleDTO schedule = scheduleService.create(
                    userId, currentProjectId(request, projectId), key,
                    resolveEnvironment(formEnvironment, queryEnvironment), startAt, endAt, message);
            return Response.status(Response.Status.CREATED).entity(schedule).build();
        } catch (ScheduleException exception) {
            return error(exception);
        } catch (FlagService.FlagException exception) {
            return error(exception);
        }
    }

    @POST
    @Path("/{scheduleId}/cancel")
    public Response cancel(@Context HttpServletRequest request,
                           @PathParam("key") String key,
                           @PathParam("scheduleId") Long scheduleId,
                           @QueryParam("projectId") Long projectId,
                           @QueryParam("env") String queryEnvironment,
                           @FormParam("env") String formEnvironment) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        try {
            return Response.ok(scheduleService.cancel(
                    userId, currentProjectId(request, projectId), key,
                    resolveEnvironment(formEnvironment, queryEnvironment), scheduleId)).build();
        } catch (ScheduleException exception) {
            return error(exception);
        } catch (FlagService.FlagException exception) {
            return error(exception);
        }
    }

    private Long currentUserId(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        Object value = session == null ? null : session.getAttribute("userid");
        return value instanceof Number number ? number.longValue() : null;
    }

    private Long currentProjectId(HttpServletRequest request, Long projectId) {
        if (projectId != null) {
            return projectId;
        }
        HttpSession session = request.getSession(false);
        Object value = session == null ? null : session.getAttribute("projectid");
        return value instanceof Number number ? number.longValue() : null;
    }

    private String resolveEnvironment(String formEnvironment, String queryEnvironment) {
        return formEnvironment == null || formEnvironment.isBlank() ? queryEnvironment : formEnvironment;
    }

    private Response unauthorized() {
        return Response.status(Response.Status.UNAUTHORIZED).build();
    }

    private Response error(ScheduleException exception) {
        return Response.status(exception.getStatus())
                .entity(exception.getMessage())
                .type(MediaType.TEXT_PLAIN)
                .build();
    }

    private Response error(FlagService.FlagException exception) {
        return Response.status(exception.getStatus())
                .entity(exception.getMessage())
                .type(MediaType.TEXT_PLAIN)
                .build();
    }
}
