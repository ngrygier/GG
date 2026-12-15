package pl.gg.crm.service;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.validation.annotation.Validated;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.announcement.AnnouncementRequestDTO;
import pl.gg.crm.dto.announcement.AnnouncementResponseDTO;
import pl.gg.crm.entity.Announcement;
import pl.gg.crm.enums.Permission;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.mapper.AnnouncementMapper;
import pl.gg.crm.repository.AnnouncementRepository;
import pl.gg.crm.repository.specification.AnnouncementSpecifications;
import pl.gg.crm.security.user.CurrentEmployeeResolver;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/**
 * Zakładka "Ogłoszenia": wspólne dla wszystkich pracowników ({@code ANNOUNCEMENT_READ}), zarządza nimi właściciel
 * ({@code ANNOUNCEMENT_CREATE/UPDATE/DELETE}).
 *
 * <p>Wygasłe ogłoszenia (termin wygaśnięcia minął) zostają w bazie, ale widzi je tylko ten, kto może je edytować
 * ({@code ANNOUNCEMENT_UPDATE}) - pozostali dostają je jak nieistniejące (404).
 */
@Service
@Validated
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AnnouncementService {

    static final String RESOURCE = "Announcement";

    /** Najnowsze pierwsze, {@code id} dla stabilnej kolejności. */
    public static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "publishedAt").and(Sort.by("id"));

    /** Pola, po których można sortować listę ({@code sort}). */
    public static final Set<String> SORTABLE_FIELDS = Set.of("id", "title", "publishedAt", "expiresAt");

    private final AnnouncementRepository announcementRepository;
    private final AnnouncementMapper announcementMapper;
    private final CurrentEmployeeResolver currentEmployeeResolver;

    /**
     * Lista ogłoszeń z filtrami łączonymi AND: {@code q} - fragment tytułu, {@code publishedFrom} /
     * {@code publishedTo} - data publikacji (całe dni w strefie Europe/Warsaw, granice włącznie; niepoprawny zakres
     * daje {@link InvalidRequestException}, 400), {@code authorId} - autor. Wygasłe tylko z
     * {@code includeExpired=true}, które wymaga {@code ANNOUNCEMENT_UPDATE} (inaczej 403); filtry nie zmieniają tej
     * reguły, tylko zawężają wynik.
     */
    @PreAuthorize("hasAuthority('ANNOUNCEMENT_READ')")
    public PageResponse<AnnouncementResponseDTO> filterAnnouncements(String q, boolean includeExpired,
                                                                     LocalDate publishedFrom, LocalDate publishedTo,
                                                                     Integer authorId,
                                                                     @NotNull Pageable pageable) {
        if (includeExpired && !canManage()) {
            throw new AccessDeniedException("Only users who manage announcements can see expired ones");
        }
        DayRangeValidation.validate("publishedFrom", publishedFrom, "publishedTo", publishedTo);
        Instant now = Instant.now();
        List<Specification<Announcement>> specs = new ArrayList<>();
        if (q != null && !q.isBlank()) {
            specs.add(AnnouncementSpecifications.titleContains(q));
        }
        if (publishedFrom != null) {
            specs.add(AnnouncementSpecifications.publishedFrom(publishedFrom));
        }
        if (publishedTo != null) {
            specs.add(AnnouncementSpecifications.publishedTo(publishedTo));
        }
        if (authorId != null) {
            specs.add(AnnouncementSpecifications.authoredBy(authorId));
        }
        if (!includeExpired) {
            specs.add(AnnouncementSpecifications.notExpiredAt(now));
        }
        return PageResponse.from(announcementRepository.findAll(Specification.allOf(specs), pageable),
                announcement -> announcementMapper.toResponse(announcement, now));
    }

    @PreAuthorize("hasAuthority('ANNOUNCEMENT_READ')")
    public AnnouncementResponseDTO getById(Integer id) {
        Instant now = Instant.now();
        Announcement announcement = getWithAuthor(id);
        if (announcement.isExpiredAt(now) && !canManage()) {
            throw new ResourceNotFoundException(RESOURCE, id);
        }
        return announcementMapper.toResponse(announcement, now);
    }

    /** Autor = pracownik zalogowanego użytkownika, data publikacji = teraz. */
    @PreAuthorize("hasAuthority('ANNOUNCEMENT_CREATE')")
    @Transactional
    public AnnouncementResponseDTO create(@NotNull @Valid AnnouncementRequestDTO request) {
        Instant now = Instant.now().truncatedTo(ChronoUnit.MICROS);
        Announcement announcement = new Announcement();
        announcementMapper.applyDetails(announcement, request);
        announcement.setPublishedAt(now);
        announcement.setAuthor(currentEmployeeResolver.currentEmployee());
        validateExpiry(announcement);
        return announcementMapper.toResponse(announcementRepository.save(announcement), now);
    }

    /** Zmienia tytuł, treść i datę wygaśnięcia. Autor i data publikacji zostają bez zmian. */
    @PreAuthorize("hasAuthority('ANNOUNCEMENT_UPDATE')")
    @Transactional
    public AnnouncementResponseDTO update(Integer id, @NotNull @Valid AnnouncementRequestDTO request) {
        Announcement announcement = getWithAuthor(id);
        announcementMapper.applyDetails(announcement, request);
        validateExpiry(announcement);
        return announcementMapper.toResponse(announcement, Instant.now());
    }

    @PreAuthorize("hasAuthority('ANNOUNCEMENT_DELETE')")
    @Transactional
    public void delete(Integer id) {
        Announcement announcement = announcementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, id));
        announcementRepository.delete(announcement);
    }

    private Announcement getWithAuthor(Integer id) {
        return announcementRepository.findWithAuthorById(id)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, id));
    }

    /** Ta sama reguła co CHECK w bazie - tutaj, żeby klient dostał 400 z opisem, a nie 409. */
    private static void validateExpiry(Announcement announcement) {
        if (announcement.getExpiresAt() != null && !announcement.getExpiresAt().isAfter(announcement.getPublishedAt())) {
            throw new InvalidRequestException("expiresAt must be after publishedAt (" + announcement.getPublishedAt() + ")");
        }
    }

    private static boolean canManage() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(Permission.ANNOUNCEMENT_UPDATE.name()::equals);
    }
}
