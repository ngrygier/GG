package pl.gg.crm.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import pl.gg.crm.common.pagination.PageRequests;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.announcement.AnnouncementRequestDTO;
import pl.gg.crm.dto.announcement.AnnouncementResponseDTO;
import pl.gg.crm.service.AnnouncementService;

import java.net.URI;
import java.time.LocalDate;

/**
 * Zakładka "Ogłoszenia". Uprawnienia sprawdza {@link AnnouncementService}.
 */
@RestController
@RequestMapping("/api/announcements")
@RequiredArgsConstructor
public class AnnouncementController {

    private final AnnouncementService announcementService;

    /**
     * Lista (najnowsze pierwsze), np. {@code ?q=urlop&publishedFrom=2026-12-01&publishedTo=2026-12-31&authorId=1}.
     * Daty to całe dni (Europe/Warsaw), granice włącznie. {@code includeExpired=true} tylko dla właściciela.
     */
    @GetMapping
    public PageResponse<AnnouncementResponseDTO> getAnnouncements(
            @RequestParam(required = false) @Size(max = 100) String q,
            @RequestParam(defaultValue = "false") boolean includeExpired,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate publishedFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate publishedTo,
            @RequestParam(required = false) Integer authorId,
            @RequestParam(defaultValue = PageRequests.DEFAULT_PAGE) int page,
            @RequestParam(defaultValue = PageRequests.DEFAULT_SIZE) int size,
            @RequestParam(required = false) String sort) {
        Pageable pageable = PageRequests.of(page, size, sort,
                AnnouncementService.DEFAULT_SORT, AnnouncementService.SORTABLE_FIELDS);
        return announcementService.filterAnnouncements(q, includeExpired, publishedFrom, publishedTo, authorId,
                pageable);
    }

    @GetMapping("/{id}")
    public AnnouncementResponseDTO getById(@PathVariable Integer id) {
        return announcementService.getById(id);
    }

    @PostMapping
    public ResponseEntity<AnnouncementResponseDTO> create(@Valid @RequestBody AnnouncementRequestDTO request) {
        AnnouncementResponseDTO created = announcementService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequestUri()
                .path("/{id}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}")
    public AnnouncementResponseDTO update(@PathVariable Integer id, @Valid @RequestBody AnnouncementRequestDTO request) {
        return announcementService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        announcementService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
