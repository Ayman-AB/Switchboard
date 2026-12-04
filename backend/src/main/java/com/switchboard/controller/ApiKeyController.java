package com.switchboard.controller;

import java.util.List;
import java.util.Locale;
import java.util.Map;

import com.switchboard.model.ApiKey;
import com.switchboard.services.ApiKeys;

import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.Consumes;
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

@Path("/keys")
@Produces(MediaType.APPLICATION_JSON)
public class ApiKeyController {

    @Inject
    private ApiKeys apiKeys;

    /** Projet vise : ?projectId= sinon projet choisi en session (Apply). */
    private Long resolveProjectId(HttpServletRequest request, Long projectId) {
        if (projectId != null) {
            return projectId;
        }
        HttpSession session = request.getSession(false);
        Object value = session == null ? null : session.getAttribute("projectid");
        return value instanceof Number number ? number.longValue() : null;
    }

    @GET
    public Response list(
            @QueryParam("environment") String environment,
            @QueryParam("projectId") Long projectId,
            @Context HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        Object sessionUserId = session == null ? null : session.getAttribute("userid");
        if (!(sessionUserId instanceof Number userIdNumber)) {
            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(Map.of("error", "Authentication required"))
                    .build();
        }
        Long userId = userIdNumber.longValue();

        ApiKey.Environment selectedEnvironment;
        if ("dev".equalsIgnoreCase(environment)) {
            selectedEnvironment = ApiKey.Environment.DEV;
        } else if ("prod".equalsIgnoreCase(environment)) {
            selectedEnvironment = ApiKey.Environment.PROD;
        } else {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Map.of("error", "Environment must be dev or prod"))
                    .build();
        }

        List<Map<String, Object>> keys = apiKeys.list(userId, selectedEnvironment, resolveProjectId(request, projectId)).stream()
                .map(key -> Map.<String, Object>of(
                        "id", key.getId(),
                        "name", key.getName(),
                        "keyPrefix", key.getKeyPrefix(),
                        "status", key.getStatus().name(),
                        "env", key.getEnvironment() == null
                                ? "dev"
                                : key.getEnvironment().name().toLowerCase(Locale.ROOT),
                        "environment", key.getEnvironment() == null
                                ? "dev"
                                : key.getEnvironment().name().toLowerCase(Locale.ROOT),
                        "createdAt", key.getCreatedAt()))
                .toList();
        return Response.ok(keys).build();
    }

    @POST
    @Consumes(MediaType.APPLICATION_FORM_URLENCODED)
    public Response create(
            @FormParam("name") String name,
            @FormParam("environment") String environment,
            @QueryParam("projectId") Long projectId,
            @Context HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        Object sessionUserId = session == null ? null : session.getAttribute("userid");
        if (!(sessionUserId instanceof Number userIdNumber)) {
            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(Map.of("error", "Authentication required"))
                    .build();
        }
        Long userId = userIdNumber.longValue();

        name = name == null ? null : name.trim();
        if (name == null || name.isEmpty() || name.length() > 100) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Map.of("error", "Name must be between 1 and 100 characters"))
                    .build();
        }

        ApiKey.Environment keyEnvironment;
        if ("dev".equalsIgnoreCase(environment)) {
            keyEnvironment = ApiKey.Environment.DEV;
        } else if ("prod".equalsIgnoreCase(environment)) {
            keyEnvironment = ApiKey.Environment.PROD;
        } else {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Map.of("error", "Environment must be dev or prod"))
                    .build();
        }

        Long targetProject = resolveProjectId(request, projectId);
        if (targetProject == null) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Map.of("error", "No active project"))
                    .build();
        }
        ApiKeys.CreatedKey createdKey;
        try {
            createdKey = apiKeys.create(name, userId, keyEnvironment, targetProject);
        } catch (IllegalArgumentException e) {
            return Response.status(Response.Status.NOT_FOUND)
                    .entity(Map.of("error", "Project not found"))
                    .build();
        }
        return Response.status(Response.Status.CREATED)
                .entity(Map.of(
                        "id", createdKey.apiKey().getId(),
                        "name", createdKey.apiKey().getName(),
                        "keyPrefix", createdKey.apiKey().getKeyPrefix(),
                        "status", createdKey.apiKey().getStatus().name(),
                        "env", createdKey.apiKey().getEnvironment().name().toLowerCase(Locale.ROOT),
                        "environment", createdKey.apiKey().getEnvironment().name().toLowerCase(Locale.ROOT),
                        "createdAt", createdKey.apiKey().getCreatedAt(),
                        "key", createdKey.secret()))
                .build();
    }

    @PUT
    @Path("/{id}/status")
    @Consumes(MediaType.APPLICATION_FORM_URLENCODED)
    public Response setStatus(
            @PathParam("id") Long id,
            @FormParam("status") String status,
            @Context HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        Object sessionUserId = session == null ? null : session.getAttribute("userid");
        if (!(sessionUserId instanceof Number userIdNumber)) {
            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(Map.of("error", "Authentication required"))
                    .build();
        }
        Long userId = userIdNumber.longValue();

        if (status == null) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Map.of("error", "Status must be ACTIVE or INACTIVE"))
                    .build();
        }

        ApiKey.Status keyStatus;
        try {
            keyStatus = ApiKey.Status.valueOf(status.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Map.of("error", "Status must be ACTIVE or INACTIVE"))
                    .build();
        }

        if (!apiKeys.setStatus(id, userId, keyStatus)) {
            return Response.status(Response.Status.NOT_FOUND)
                    .entity(Map.of("error", "API key not found"))
                    .build();
        }
        return Response.ok(Map.of("status", keyStatus.name())).build();
    }

    @DELETE
    @Path("/{id}")
    public Response delete(@PathParam("id") Long id, @Context HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        Object sessionUserId = session == null ? null : session.getAttribute("userid");
        if (!(sessionUserId instanceof Number userIdNumber)) {
            return Response.status(Response.Status.UNAUTHORIZED)
                    .entity(Map.of("error", "Authentication required"))
                    .build();
        }
        Long userId = userIdNumber.longValue();

        if (!apiKeys.delete(id, userId)) {
            return Response.status(Response.Status.NOT_FOUND)
                    .entity(Map.of("error", "API key not found"))
                    .build();
        }
        return Response.noContent().build();
    }
}
