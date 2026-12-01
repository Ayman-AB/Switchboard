package com.switchboard.dto;

/** Objet envoye au frontend (JSON). Champs publics = serialises par JSON-B. */
public class FlagDTO {
    public Long id;
    public String key;
    public String name;
    public String description;
    public String env;                  // "dev" ou "prod"
    public String status;               // "ON", "OFF" ou "MAINTENANCE"
    public boolean enabled;
    public int rollout;                 // 100 si ON, 0 sinon
    public String maintenanceMessage;
    public String maintenanceReturnAt;  // date ISO ou null
    public String updatedAt;            // date ISO
}