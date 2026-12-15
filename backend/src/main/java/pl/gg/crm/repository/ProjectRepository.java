package pl.gg.crm.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;
import pl.gg.crm.entity.Project;

@Repository
public interface ProjectRepository
        extends JpaRepository<Project, Integer>,
        JpaSpecificationExecutor<Project> {
}
