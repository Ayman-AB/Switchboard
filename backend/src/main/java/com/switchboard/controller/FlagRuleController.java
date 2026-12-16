package com.switchboard.controller;

import java.util.List;

import com.switchboard.dto.FlagRuleDTO;
import com.switchboard.services.FlagRuleService;
import com.switchboard.services.FlagRuleService.RuleException;

import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.FormParam;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/flags/{key}/rules")
@Produces(MediaType.APPLICATION_JSON)
public class FlagRuleController {
    @Inject
    private FlagRuleService ruleService;

    @GET
    public Response list(@Context HttpServletRequest request,
                         @PathParam("key") String flagKey,
                         @QueryParam("projectId") Long projectId,
                         @QueryParam("env") String environment) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        try {
            List<FlagRuleDTO> rules = ruleService.list(
                    userId, currentProjectId(request, projectId), flagKey, environment);
            return Response.ok(rules).build();
        } catch (RuleException exception) {
            return error(exception);
        }
    }

    @POST
    public Response create(@Context HttpServletRequest request,
                           @PathParam("key") String flagKey,
                           @QueryParam("projectId") Long projectId,
                           @QueryParam("env") String environment,
                           @FormParam("attribute") String attribute,
                           @FormParam("operator") String operator,
                           @FormParam("value") String value,
                           @FormParam("effect") String effect) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        try {
            FlagRuleDTO rule = ruleService.create(
                    userId, currentProjectId(request, projectId), flagKey, environment,
                    attribute, operator, value, effect);
            return Response.status(Response.Status.CREATED).entity(rule).build();
        } catch (RuleException exception) {
            return error(exception);
        }
    }

    @PUT
    @Path("/{ruleId}")
    public Response update(@Context HttpServletRequest request,
                           @PathParam("key") String flagKey,
                           @PathParam("ruleId") Long ruleId,
                           @QueryParam("projectId") Long projectId,
                           @QueryParam("env") String environment,
                           @FormParam("attribute") String attribute,
                           @FormParam("operator") String operator,
                           @FormParam("value") String value,
                           @FormParam("effect") String effect) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        try {
            FlagRuleDTO rule = ruleService.update(
                    userId, currentProjectId(request, projectId), flagKey, environment, ruleId,
                    attribute, operator, value, effect);
            return Response.ok(rule).build();
        } catch (RuleException exception) {
            return error(exception);
        }
    }

    @DELETE
    @Path("/{ruleId}")
    public Response delete(@Context HttpServletRequest request,
                           @PathParam("key") String flagKey,
                           @PathParam("ruleId") Long ruleId,
                           @QueryParam("projectId") Long projectId,
                           @QueryParam("env") String environment) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        try {
            if (!ruleService.delete(
                    userId, currentProjectId(request, projectId), flagKey, environment, ruleId)) {
                return Response.status(Response.Status.NOT_FOUND).build();
            }
            return Response.noContent().build();
        } catch (RuleException exception) {
            return error(exception);
        }
    }

    @POST
    @Path("/{ruleId}/move")
    public Response move(@Context HttpServletRequest request,
                         @PathParam("key") String flagKey,
                         @PathParam("ruleId") Long ruleId,
                         @QueryParam("projectId") Long projectId,
                         @QueryParam("env") String environment,
                         @QueryParam("direction") String direction) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        try {
            List<FlagRuleDTO> rules = ruleService.move(
                    userId, currentProjectId(request, projectId), flagKey, environment, ruleId, direction);
            return Response.ok(rules).build();
        } catch (RuleException exception) {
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

    private Response unauthorized() {
        return Response.status(Response.Status.UNAUTHORIZED).build();
    }

    private Response error(RuleException exception) {
        return Response.status(exception.getStatus())
                .entity(exception.getMessage())
                .type(MediaType.TEXT_PLAIN)
                .build();
    }
}
