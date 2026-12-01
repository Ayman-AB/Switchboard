package com.switchboard.controller;

import java.util.List;

import com.switchboard.dto.FlagDTO;
import com.switchboard.services.FlagService;

import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.DELETE;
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

@Path("/flags")
public class FlagController {

    @Inject
    private FlagService flagService;

    private Long currentUserId(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null) {
            return null;
        }
        return (Long) session.getAttribute("userid");
    }

    /** Projet courant : id passe en parametre (?projectId=) ou sinon projet choisi en session. */
    private Long currentProjectId(HttpServletRequest request, Long override) {
        if (override != null) {
            return override;
        }
        HttpSession session = request.getSession(false);
        if (session == null) {
            return null;
        }
        return (Long) session.getAttribute("projectid");
    }

    private Response unauthorized() {
        return Response.status(Response.Status.UNAUTHORIZED).entity("Not logged in").build();
    }

    private Response error(FlagService.FlagException e) {
        return Response.status(e.getStatus()).entity(e.getMessage()).type(MediaType.TEXT_PLAIN).build();
    }

    // GET /api/flags?env=dev|prod
    @GET
    @Produces(MediaType.APPLICATION_JSON)
    public Response list(@Context HttpServletRequest request,
                         @QueryParam("env") String env,
                         @QueryParam("projectId") Long projectId) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        try {
            List<FlagDTO> flags = flagService.list(userId, currentProjectId(request, projectId), env);
            return Response.ok(flags).build();
        } catch (FlagService.FlagException e) {
            return error(e);
        }
    }

    // GET /api/flags/{key}?env=dev|prod
    @GET
    @Path("/{key}")
    @Produces(MediaType.APPLICATION_JSON)
    public Response get(@Context HttpServletRequest request,
                        @PathParam("key") String key,
                        @QueryParam("env") String env,
                        @QueryParam("projectId") Long projectId) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        try {
            return Response.ok(flagService.get(userId, currentProjectId(request, projectId), key, env)).build();
        } catch (FlagService.FlagException e) {
            return error(e);
        }
    }

    // POST /api/flags   (formulaire: name, key, description)
    @POST
    @Produces(MediaType.APPLICATION_JSON)
    public Response create(@Context HttpServletRequest request,
                           @QueryParam("projectId") Long projectId,
                           @FormParam("name") String name,
                           @FormParam("key") String key,
                           @FormParam("description") String description) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        try {
            FlagDTO created = flagService.create(userId, currentProjectId(request, projectId), name, key, description);
            return Response.status(Response.Status.CREATED).entity(created).build();
        } catch (FlagService.FlagException e) {
            return error(e);
        }
    }

    // POST /api/flags/{key}/update   (formulaire: env, name, description)
    @POST
    @Path("/{key}/update")
    @Produces(MediaType.APPLICATION_JSON)
    public Response update(@Context HttpServletRequest request,
                           @PathParam("key") String key,
                           @QueryParam("projectId") Long projectId,
                           @FormParam("env") String env,
                           @FormParam("name") String name,
                           @FormParam("description") String description) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        try {
            return Response.ok(flagService.update(userId, currentProjectId(request, projectId), key, env, name, description)).build();
        } catch (FlagService.FlagException e) {
            return error(e);
        }
    }

    // POST /api/flags/{key}/status   (formulaire: env, status, message, returnAt)
    @POST
    @Path("/{key}/status")
    @Produces(MediaType.APPLICATION_JSON)
    public Response setStatus(@Context HttpServletRequest request,
                              @PathParam("key") String key,
                              @QueryParam("projectId") Long projectId,
                              @FormParam("env") String env,
                              @FormParam("status") String status,
                              @FormParam("message") String message,
                              @FormParam("returnAt") String returnAt) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        try {
            return Response.ok(flagService.setStatus(userId, currentProjectId(request, projectId), key, env, status, message, returnAt)).build();
        } catch (FlagService.FlagException e) {
            return error(e);
        }
    }

    // DELETE /api/flags/{key}
    @DELETE
    @Path("/{key}")
    public Response delete(@Context HttpServletRequest request,
                           @PathParam("key") String key,
                           @QueryParam("projectId") Long projectId) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        try {
            flagService.delete(userId, currentProjectId(request, projectId), key);
            return Response.noContent().build();
        } catch (FlagService.FlagException e) {
            return error(e);
        }
    }
}