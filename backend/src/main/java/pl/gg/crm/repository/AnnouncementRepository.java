package pl.gg.crm.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import pl.gg.crm.entity.Announcement;

import java.util.Optional;

public interface AnnouncementRepository extends JpaRepository<Announcement, Integer>, JpaSpecificationExecutor<Announcement> {

    /** Strona ogłoszeń razem z autorem w jednym zapytaniu - bez N+1. */
    @Override
    @EntityGraph(attributePaths = "author")
    Page<Announcement> findAll(Specification<Announcement> spec, Pageable pageable);

    @EntityGraph(attributePaths = "author")
    Optional<Announcement> findWithAuthorById(Integer id);
}
