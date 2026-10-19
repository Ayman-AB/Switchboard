
package com.switchboard.config;

import jakarta.ws.rs.Priorities;
import jakarta.annotation.Priority;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.container.ContainerResponseContext;
import jakarta.ws.rs.container.ContainerResponseFilter;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.Provider;
import jakarta.ws.rs.container.PreMatching;

import java.io.IOException;

@Provider
@PreMatching
@Priority(Priorities.HEADER_DECORATOR)
public class CorsFilter
        implements ContainerRequestFilter, ContainerResponseFilter {

    private static final String FRONTEND_ORIGIN =
            "http://localhost:3000";

    @Override
    public void filter(ContainerRequestContext request)
            throws IOException {

        // Handle browser CORS preflight requests
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            request.abortWith(Response.ok().build());
        }
    }

    @Override
    public void filter(
            ContainerRequestContext request,
            ContainerResponseContext response)
            throws IOException {

        String origin = request.getHeaderString("Origin");

        if (FRONTEND_ORIGIN.equals(origin)) {
            var headers = response.getHeaders();

            headers.putSingle(
                    "Access-Control-Allow-Origin", FRONTEND_ORIGIN);
            headers.putSingle(
                    "Access-Control-Allow-Credentials", "true");
            headers.putSingle(
                    "Access-Control-Allow-Methods",
                    "GET, POST, PUT, DELETE, OPTIONS");
            headers.putSingle(
                    "Access-Control-Allow-Headers",
                    "Content-Type, Authorization");
            headers.putSingle("Vary", "Origin");
        }
    }
}
