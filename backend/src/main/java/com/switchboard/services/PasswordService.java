package com.switchboard.services;

import com.password4j.Argon2Function;
import com.password4j.Password;
import com.password4j.types.Argon2;

import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped 
public class PasswordService {
    private final Argon2Function argon2 =
            Argon2Function.getInstance(
                    19456,  // memory in KiB
                    2,      // iterations
                    1,      // parallelism
                    32,     // output length in bytes
                    Argon2.ID,
                    19      // Argon2 version
            );

    public String hash(String password) {
        return Password.hash(password)
                .with(argon2)
                .getResult();
    }

    public boolean verify(String password, String storedHash) {
        return Password.check(password, storedHash)
                .with(argon2);
    }
}

