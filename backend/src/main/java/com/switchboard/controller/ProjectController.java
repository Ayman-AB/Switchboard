package com.switchboard.controller;

import java.util.List;

import com.switchboard.model.ProjectDTO;
import com.switchboard.services.ProjectService;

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
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/projects")
public class ProjectController {

    @Inject
    private ProjectService projectService;

    /** Lit l'id de l'utilisateur mis en session par AuthController.login (attribut "userid"). */
    private Long currentUserId(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null) {
            return null;
        }
        return (Long) session.getAttribute("userid");
    }

    private Response unauthorized() {
        return Response.status(Response.Status.UNAUTHORIZED).entity("Not logged in").build();
    }

    // GET /api/projects
    @GET
    @Produces(MediaType.APPLICATION_JSON)
    public Response list(@Context HttpServletRequest request) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        List<ProjectDTO> projects = projectService.listProjects(userId);
        return Response.ok(projects).build();
    }

    // POST /api/projects   (formulaire: name, description)
    @POST
    @Produces(MediaType.APPLICATION_JSON)
    public Response create(@Context HttpServletRequest request,
                           @FormParam("name") String name,
                           @FormParam("description") String description) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        if (name == null || name.trim().isEmpty()) {
            return Response.status(Response.Status.BAD_REQUEST).entity("Project name is required").build();
        }
        if (name.trim().length() > 100) {
            return Response.status(Response.Status.BAD_REQUEST).entity("Project name is too long (max 100)").build();
        }
        ProjectDTO created = projectService.createProject(userId, name.trim(),
                description == null ? null : description.trim());
        return Response.status(Response.Status.CREATED).entity(created).build();
    }

    // POST /api/projects/{id}/update   (form: name, description)
    @POST
    @Path("/{id}/update")
    @Produces(MediaType.APPLICATION_JSON)
    public Response update(@Context HttpServletRequest request,
                           @PathParam("id") Long id,
                           @FormParam("name") String name,
                           @FormParam("description") String description) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        if (name == null || name.trim().isEmpty()) {
            return Response.status(Response.Status.BAD_REQUEST).entity("Project name is required").build();
        }
        if (name.trim().length() > 100) {
            return Response.status(Response.Status.BAD_REQUEST).entity("Project name is too long (max 100)").build();
        }
        ProjectDTO updated = projectService.updateProject(userId, id, name.trim(),
                description == null || description.trim().isEmpty() ? null : description.trim());
        if (updated == null) {
            return Response.status(Response.Status.NOT_FOUND).entity("Project not found").build();
        }
        return Response.ok(updated).build();
    }

    // DELETE /api/projects/{id}
    @DELETE
    @Path("/{id}")
    public Response delete(@Context HttpServletRequest request, @PathParam("id") Long id) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        if (!projectService.deleteProject(userId, id)) {
            return Response.status(Response.Status.NOT_FOUND).entity("Project not found").build();
        }
        HttpSession session = request.getSession(false);
        if (session != null && id.equals(session.getAttribute("projectid"))) {
            session.removeAttribute("projectid");
        }
        return Response.noContent().build();
    }

    // POST /api/projects/{id}/select   ("apply" : memorise le projet choisi dans la session)
    @POST
    @Path("/{id}/select")
    public Response select(@Context HttpServletRequest request, @PathParam("id") Long id) {
        Long userId = currentUserId(request);
        if (userId == null) {
            return unauthorized();
        }
        if (projectService.getOwnedProject(userId, id) == null) {
            return Response.status(Response.Status.NOT_FOUND).entity("Project not found").build();
        }
        request.getSession(false).setAttribute("projectid", id);
        return Response.noContent().build();
    }
}
