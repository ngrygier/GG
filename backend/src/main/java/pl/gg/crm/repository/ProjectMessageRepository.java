package pl.gg.crm.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import pl.gg.crm.entity.ProjectMessage;

public interface ProjectMessageRepository extends JpaRepository<ProjectMessage, Integer> {

    /** Strona wiadomości projektu razem z autorem w jednym zapytaniu - bez N+1. */
    @EntityGraph(attributePaths = "author")
    Page<ProjectMessage> findByProject_Id(Integer projectId, Pageable pageable);
}
