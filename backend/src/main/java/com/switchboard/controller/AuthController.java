package com.switchboard.controller;

import java.io.IOException;

import com.switchboard.services.AuthServices;
import com.switchboard.services.PasswordService;
import com.switchboard.model.User;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;

@Path("/auth")
public class AuthController{
    private static final String DEFAULT_ROLE = "USER";
    
    @Inject 
    private AuthServices authServices;
    @Inject
    private PasswordService passwordService;

    @POST
    @Path("/register")
    public void register(@Context HttpServletRequest request, @Context HttpServletResponse response) throws IOException {
        String fullname = request.getParameter("fullname");
        String email = request.getParameter("email");
        String password = request.getParameter("password");

        if (fullname == null || fullname.isEmpty()) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, "Full name is required");
            return;
        }
        if (email == null || email.isEmpty()) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, "Email is required");
            return;
        }
        if (password == null || password.isEmpty()) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, "Password is required");
            return;
        }
        User user = authServices.getUserByEmail(email);
        if (user != null) {
            response.sendError(HttpServletResponse.SC_CONFLICT, "Email already exists");
            return;
        }
        User newUser = new User();
        newUser.setFullname(fullname);
        newUser.setEmail(email);
        newUser.setPassword_hash(passwordService.hash(password));
        newUser.setRole(DEFAULT_ROLE);
        authServices.createUser(newUser);
        response.setStatus(HttpServletResponse.SC_CREATED);
        response.getWriter().write("User created successfully");
    }


    @POST
    @Path("/login")
    public void login(@Context HttpServletRequest request, @Context HttpServletResponse response) throws IOException {
        String email = request.getParameter("email");
        String password = request.getParameter("password");
        if(email == null || email.isEmpty()) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, "Email is required");
            return;
        }
        if(password == null || password.isEmpty()) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, "Password is required");
            return;
        }
        User user = authServices.getUserByEmail(email);
        if(user == null || !passwordService.verify(password, user.getPassword_hash())) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid email or password");
            return;
        }
        HttpSession session  = request.getSession(true);
        session.setAttribute("userid", user.getId());
        session.setMaxInactiveInterval(30 * 60);
        response.setStatus(HttpServletResponse.SC_OK);
        response.getWriter().write("Login successful");
    }
}
