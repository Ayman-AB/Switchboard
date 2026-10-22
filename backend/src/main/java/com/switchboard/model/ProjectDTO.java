package com.switchboard.model;

/** Objet envoye au frontend (JSON). Champs publics = serialises par JSON-B. */
public class ProjectDTO {
    public Long id;
    public String name;
    public String description;
    public long flags;
    public long environments;
    public String updatedAt;
}
