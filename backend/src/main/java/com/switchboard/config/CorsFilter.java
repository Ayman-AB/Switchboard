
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
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

@Provider
@PreMatching
@Priority(Priorities.HEADER_DECORATOR)
public class CorsFilter
        implements ContainerRequestFilter, ContainerResponseFilter {

    private static final Set<String> ALLOWED_ORIGINS = Arrays.stream(
                    System.getenv().getOrDefault("CORS_ALLOWED_ORIGINS", "http://localhost:3000").split(","))
            .map(String::trim)
            .filter(origin -> !origin.isEmpty())
            .collect(Collectors.toUnmodifiableSet());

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

        if (origin != null && ALLOWED_ORIGINS.contains(origin)) {
            var headers = response.getHeaders();

            headers.putSingle(
                    "Access-Control-Allow-Origin", origin);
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
