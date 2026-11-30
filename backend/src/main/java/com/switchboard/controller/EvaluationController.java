package com.switchboard.controller;

import com.switchboard.dto.EvaluateRequest;
import com.switchboard.dto.EvaluateResponse;
import com.switchboard.services.EvaluationService;

import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.HeaderParam;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/evaluate")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class EvaluationController {

    @Inject
    private EvaluationService evaluationService;

    @POST
    public Response evaluate(
            @HeaderParam("Authorization") String authorization,
            EvaluateRequest request) {
        if (authorization == null || !authorization.regionMatches(true, 0, "Bearer ", 0, 7)) {
            return Response.status(Response.Status.UNAUTHORIZED).build();
        }

        String rawKey = authorization.substring(7).trim();
        if (rawKey.isEmpty()) {
            return Response.status(Response.Status.UNAUTHORIZED).build();
        }

        EvaluateResponse result = evaluationService.evaluate(rawKey, request);
        if (result.variant() != null) {
            return Response.ok(result).build();
        }

        Response.Status status = switch (result.message()) {
            case "Invalid API key" -> Response.Status.UNAUTHORIZED;
            case "Flag not found" -> Response.Status.NOT_FOUND;
            default -> Response.Status.BAD_REQUEST;
        };
        return Response.status(status).entity(result).build();
    }
}
