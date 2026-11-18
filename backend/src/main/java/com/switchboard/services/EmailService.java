package com.switchboard.services;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.mail.Authenticator;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.PasswordAuthentication;
import jakarta.mail.Session;
import jakarta.mail.Transport;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import java.util.Properties;

@ApplicationScoped 
public class EmailService {

    public void sendEmail(String recipient, String subject, String bodyContent) {
        // Step 1: Configure SMTP properties
        Properties props = new Properties();
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.starttls.enable", "true");
        props.put("mail.smtp.host", "smtp.gmail.com");
        props.put("mail.smtp.port", "587");
        //TODO: Replace with your Gmail username and app password   
        String username = "aymanseconde@gmail.com";
        String password = "cwid dxwc oskj khli";
        if (username == null || username.isBlank() || password == null || password.isBlank()) {
            throw new IllegalStateException(
                    "Set GMAIL_USERNAME and GMAIL_APP_PASSWORD environment variables to send email.");
        }

        // Step 2: Create a Session object with authentication
        Session session = Session.getInstance(props, new Authenticator() {
            @Override
            protected PasswordAuthentication getPasswordAuthentication() {
                return new PasswordAuthentication(username, password);
            }
        });

        try {
            // Step 3: Construct the email message
            Message message = new MimeMessage(session);
            message.setFrom(new InternetAddress(username));
            message.setRecipients(Message.RecipientType.TO, InternetAddress.parse(recipient));
            message.setSubject(subject);
            message.setText(bodyContent);

            // Step 4: Send the message
            Transport.send(message);

        } catch (MessagingException e) {
            throw new IllegalStateException("Failed to send email.", e);
        }
    }
}