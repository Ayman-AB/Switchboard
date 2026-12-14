package com.switchboard.services;

import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

import com.switchboard.dao.ProjectDAO;
import com.switchboard.model.Environment;
import com.switchboard.model.Project;
import com.switchboard.model.ProjectDTO;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

@ApplicationScoped
public class ProjectService {

    @Inject
    private ProjectDAO projectDAO;

    /** Cree le projet + ses 2 environnements (DEV et PROD) dans UNE transaction. */
    @Transactional
    public ProjectDTO createProject(Long ownerId, String name, String description) {
        Project project = new Project();
        project.setOwner(projectDAO.getUserReference(ownerId));
        project.setName(name);
        project.setDescription(description);
        projectDAO.create(project);

        projectDAO.createEnvironment(new Environment(project.getId(), "DEV"));
        projectDAO.createEnvironment(new Environment(project.getId(), "PROD"));

        return toDTO(project);
    }

    public List<ProjectDTO> listProjects(Long ownerId) {
        List<ProjectDTO> result = new ArrayList<>();
        for (Project p : projectDAO.findByOwner(ownerId)) {
            result.add(toDTO(p));
        }
        return result;
    }

    /** Retourne le projet seulement s'il appartient a l'utilisateur, sinon null. */
    public Project getOwnedProject(Long ownerId, Long projectId) {
        Project p = projectDAO.findById(projectId);
        if (p == null || !p.getOwner().getId().equals(ownerId)) {
            return null;
        }
        return p;
    }

    @Transactional
    public ProjectDTO updateProject(Long ownerId, Long projectId, String name, String description) {
        Project project = getOwnedProject(ownerId, projectId);
        if (project == null) {
            return null;
        }
        project.setName(name);
        project.setDescription(description);
        return toDTO(project);
    }

    @Transactional
    public boolean deleteProject(Long ownerId, Long projectId) {
        Project p = getOwnedProject(ownerId, projectId);
        if (p == null) {
            return false;
        }
        projectDAO.delete(p);
        return true;
    }

    private ProjectDTO toDTO(Project p) {
        ProjectDTO dto = new ProjectDTO();
        dto.id = p.getId();
        dto.name = p.getName();
        dto.description = p.getDescription();
        dto.flags = projectDAO.countFlags(p.getId());
        dto.environments = projectDAO.countEnvironments(p.getId());
        dto.updatedAt = p.getUpdatedAt() == null ? null : p.getUpdatedAt().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
        return dto;
    }
}
