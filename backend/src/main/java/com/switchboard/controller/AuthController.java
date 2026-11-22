package com.switchboard.controller;

import java.io.IOException;
import java.util.logging.Level;
import java.util.logging.Logger;

import com.switchboard.services.AuthServices;
import com.switchboard.services.EmailService;
import com.switchboard.services.PasswordService;
import com.switchboard.services.PasswordResetService;
import com.switchboard.model.User;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;

@Path("/auth")
public class AuthController{
    private static final String DEFAULT_ROLE = "USER";
    private static final Logger LOGGER = Logger.getLogger(AuthController.class.getName());
    
    @Inject
    private AuthServices authServices;
    @Inject
    private PasswordService passwordService;
    @Inject
    private EmailService emailService;
    @Inject
    private PasswordResetService passwordResetService;

    @GET
    @Path("/me")
    @Produces(MediaType.APPLICATION_JSON)
    public Response currentUser(@Context HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        Object sessionUserId = session == null ? null : session.getAttribute("userid");
        if (!(sessionUserId instanceof Number userIdNumber)) {
            return Response.status(HttpServletResponse.SC_UNAUTHORIZED).build();
        }

        User user = authServices.getUserById(userIdNumber.longValue());
        if (user == null) {
            return Response.status(HttpServletResponse.SC_UNAUTHORIZED).build();
        }

        return Response.ok(java.util.Map.of(
                "id", user.getId(),
                "fullname", user.getFullname(),
                "email", user.getEmail(),
                "role", user.getRole()))
                .build();
    }

    @POST
    @Path("/logout")
    public Response logout(@Context HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        return Response.noContent().build();
    }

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

    @POST
    @Path("/send-reset-code")
    public void resetPassword(@Context HttpServletRequest request, @Context HttpServletResponse response) throws IOException {
        String email = request.getParameter("email");
        if(email == null || email.isEmpty()){
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, "Enter the email address for your account.");
            return;
        }
        User user = authServices.getUserByEmail(email);
        if(user == null){
            response.setStatus(HttpServletResponse.SC_NOT_FOUND);
            response.setContentType("text/plain;charset=UTF-8");
            response.getWriter().write(
                    "No Switchboard account was found for this email. Use the email you registered with.");
            return;
        }
        String code = passwordResetService.createChallenge(user.getId());
        try {
            emailService.sendEmail(
                    email,
                    "Switchboard password reset code",
                    "Your password reset code is: " + code);
        } catch (IllegalStateException e) {
            passwordResetService.invalidatePendingChallenge(user.getId());
            LOGGER.log(Level.SEVERE, "Failed to send password reset email", e);
            response.sendError(
                    HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Could not send the reset email. Check the Gmail settings and backend logs.");
            return;
        }
        response.setStatus(HttpServletResponse.SC_OK);
        response.getWriter().write("Password reset code sent");
    }

    @POST
    @Path("/reset-password")
    public void resetPasswordWithCode(@Context HttpServletRequest request, @Context HttpServletResponse response) throws IOException {
        String email = request.getParameter("email");
        String code = request.getParameter("code");
        String newPassword = request.getParameter("newPassword");

        if(email == null || email.isEmpty() || code == null || code.isEmpty() || newPassword == null || newPassword.isEmpty()){
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, "Email, code, and new password are required.");
            return;
        }

        User user = authServices.getUserByEmail(email);
        if(user == null){
            response.sendError(HttpServletResponse.SC_NOT_FOUND, "No account found for this email.");
            return;
        }

        if (newPassword.length() < 8) {
            response.sendError(HttpServletResponse.SC_BAD_REQUEST, "Password must be at least 8 characters.");
            return;
        }

        boolean isCodeValid = passwordResetService.verifyAndUpdatePassword(user.getId(), code, newPassword);
        if(!isCodeValid){
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid reset code.");
            return;
        }

        response.setStatus(HttpServletResponse.SC_OK);
        response.getWriter().write("Password has been reset successfully.");
    }
}
