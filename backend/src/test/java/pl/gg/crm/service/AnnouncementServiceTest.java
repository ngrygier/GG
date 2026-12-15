package pl.gg.crm.service;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.announcement.AnnouncementRequestDTO;
import pl.gg.crm.dto.announcement.AnnouncementResponseDTO;
import pl.gg.crm.entity.Announcement;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.mapper.AnnouncementMapper;
import pl.gg.crm.repository.AnnouncementRepository;
import pl.gg.crm.security.user.CurrentEmployeeResolver;
import pl.gg.crm.support.CriteriaMocks;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyChar;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class AnnouncementServiceTest {

    @Mock
    private AnnouncementRepository announcementRepository;

    @Mock
    private CurrentEmployeeResolver currentEmployeeResolver;

    private AnnouncementService service() {
        return new AnnouncementService(announcementRepository, new AnnouncementMapper(), currentEmployeeResolver);
    }

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void createSetsAuthorFromCurrentUserAndPublicationTime() {
        given(currentEmployeeResolver.currentEmployee()).willReturn(author());
        given(announcementRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));
        Instant before = Instant.now().truncatedTo(ChronoUnit.MICROS);

        AnnouncementResponseDTO response = service().create(new AnnouncementRequestDTO(" Przerwa ", " Treść ", null));

        ArgumentCaptor<Announcement> saved = ArgumentCaptor.forClass(Announcement.class);
        verify(announcementRepository).save(saved.capture());
        assertThat(saved.getValue().getTitle()).isEqualTo("Przerwa");
        assertThat(saved.getValue().getContent()).isEqualTo("Treść");
        assertThat(saved.getValue().getPublishedAt()).isAfterOrEqualTo(before);
        assertThat(response.author().lastName()).isEqualTo("Grygier");
        assertThat(response.expired()).isFalse();
    }

    @Test
    void createWithPastExpiryIsRejected() {
        given(currentEmployeeResolver.currentEmployee()).willReturn(author());

        assertThatThrownBy(() -> service().create(new AnnouncementRequestDTO("T", "C", Instant.now().minusSeconds(60))))
                .isInstanceOf(InvalidRequestException.class);
        verify(announcementRepository, never()).save(any());
    }

    @Test
    void updateKeepsAuthorAndPublicationDate() {
        Announcement announcement = announcement(1, null);
        Instant publishedAt = announcement.getPublishedAt();
        given(announcementRepository.findWithAuthorById(1)).willReturn(Optional.of(announcement));

        AnnouncementResponseDTO response = service().update(1,
                new AnnouncementRequestDTO("Nowy", "Nowa treść", Instant.parse("2099-01-01T00:00:00Z")));

        assertThat(response.title()).isEqualTo("Nowy");
        assertThat(announcement.getPublishedAt()).isEqualTo(publishedAt);
        assertThat(announcement.getAuthor().getId()).isEqualTo(1);
        assertThat(announcement.getExpiresAt()).isEqualTo(Instant.parse("2099-01-01T00:00:00Z"));
        verify(currentEmployeeResolver, never()).currentEmployee();
    }

    @Test
    void updateCanExpireAnnouncementImmediately() {
        Announcement announcement = announcement(1, null);
        given(announcementRepository.findWithAuthorById(1)).willReturn(Optional.of(announcement));

        AnnouncementResponseDTO response = service().update(1, new AnnouncementRequestDTO("T", "C", Instant.now()));

        assertThat(response.expired()).isTrue();
    }

    @Test
    void updateWithExpiryBeforePublicationIsRejected() {
        Announcement announcement = announcement(1, null);
        given(announcementRepository.findWithAuthorById(1)).willReturn(Optional.of(announcement));

        assertThatThrownBy(() -> service().update(1,
                new AnnouncementRequestDTO("T", "C", announcement.getPublishedAt().minusSeconds(1))))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void listHidesExpiredAndSearchesTitle() {
        given(announcementRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().filterAnnouncements("Urlop", false, null, null, null, Pageable.ofSize(10));

        CriteriaMocks<Announcement> criteria = applyCapturedSpecification();
        verify(criteria.cb).like(criteria.lower("title"), "%urlop%", '\\');
        verify(criteria.cb).isNull(criteria.path("expiresAt"));
    }

    @Test
    void listWithExpiredHasNoExpiryCondition() {
        runAs("ANNOUNCEMENT_READ", "ANNOUNCEMENT_UPDATE");
        given(announcementRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().filterAnnouncements(null, true, null, null, null, Pageable.ofSize(10));

        CriteriaMocks<Announcement> criteria = applyCapturedSpecification();
        verify(criteria.cb, never()).isNull(any());
        verify(criteria.cb, never()).like(any(), anyString(), anyChar());
    }

    @Test
    void listFiltersByPublicationDaysAndAuthorOnTopOfExpiry() {
        runAs("ANNOUNCEMENT_READ");
        given(announcementRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().filterAnnouncements("urlop", false, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31), 7,
                Pageable.ofSize(10));

        CriteriaMocks<Announcement> criteria = applyCapturedSpecification();
        verify(criteria.cb).like(criteria.lower("title"), "%urlop%", '\\');
        verify(criteria.cb).greaterThanOrEqualTo(criteria.path("publishedAt"), Instant.parse("2026-11-30T23:00:00Z"));
        verify(criteria.cb).lessThan(criteria.path("publishedAt"), Instant.parse("2026-12-31T23:00:00Z"));
        verify(criteria.cb).equal(criteria.path("author.id"), 7);
        verify(criteria.cb).isNull(criteria.path("expiresAt"));
        verify(criteria.cb).greaterThan(eq(criteria.path("expiresAt")), any(Instant.class));
    }

    @Test
    void managerWithExpiredGetsOnlyNewFilters() {
        runAs("ANNOUNCEMENT_READ", "ANNOUNCEMENT_UPDATE");
        given(announcementRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());

        service().filterAnnouncements(null, true, null, LocalDate.of(2026, 7, 15), null, Pageable.ofSize(10));

        CriteriaMocks<Announcement> criteria = applyCapturedSpecification();
        verify(criteria.cb).lessThan(criteria.path("publishedAt"), Instant.parse("2026-07-15T22:00:00Z"));
        verify(criteria.cb, never()).greaterThanOrEqualTo(any(), any(Instant.class));
        verify(criteria.cb, never()).equal(any(), any(Object.class));
        verify(criteria.cb, never()).isNull(any());
    }

    @Test
    void listRejectsReversedPublicationRange() {
        runAs("ANNOUNCEMENT_READ");

        assertThatThrownBy(() -> service().filterAnnouncements(null, false,
                LocalDate.of(2026, 12, 31), LocalDate.of(2026, 12, 1), null, Pageable.ofSize(10)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("publishedFrom must not be after publishedTo");
        verifyNoInteractions(announcementRepository);
    }

    @Test
    void listRejectsPublicationDatesOutsideSupportedRange() {
        runAs("ANNOUNCEMENT_READ");

        assertThatThrownBy(() -> service().filterAnnouncements(null, false,
                null, LocalDate.of(1899, 1, 1), null, Pageable.ofSize(10)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("publishedFrom and publishedTo must be between 1900-01-01 and 9999-12-31");
        verifyNoInteractions(announcementRepository);
    }

    @Test
    void includeExpiredIsCheckedBeforeDateValidation() {
        runAs("ANNOUNCEMENT_READ");

        assertThatThrownBy(() -> service().filterAnnouncements(null, true,
                LocalDate.of(2026, 12, 31), LocalDate.of(2026, 12, 1), null, Pageable.ofSize(10)))
                .isInstanceOf(AccessDeniedException.class);
        verifyNoInteractions(announcementRepository);
    }

    @Test
    void listMapsAnnouncementWithoutAuthor() {
        Announcement withoutAuthor = announcement(2, null);
        withoutAuthor.setAuthor(null);
        given(announcementRepository.findAll(any(Specification.class), any(Pageable.class)))
                .willReturn(new PageImpl<>(List.of(withoutAuthor)));

        PageResponse<AnnouncementResponseDTO> page = service().filterAnnouncements(null, false, null, null, null,
                Pageable.ofSize(10));

        assertThat(page.content()).singleElement().extracting(AnnouncementResponseDTO::author).isNull();
    }

    @Test
    void employeeGetsNotFoundForExpiredAnnouncement() {
        runAs("ANNOUNCEMENT_READ");
        given(announcementRepository.findWithAuthorById(1))
                .willReturn(Optional.of(announcement(1, Instant.now().minusSeconds(60))));

        assertThatThrownBy(() -> service().getById(1))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Announcement with id 1 not found");
    }

    @Test
    void ownerSeesExpiredAnnouncement() {
        runAs("ANNOUNCEMENT_READ", "ANNOUNCEMENT_UPDATE");
        given(announcementRepository.findWithAuthorById(1))
                .willReturn(Optional.of(announcement(1, Instant.now().minusSeconds(60))));

        assertThat(service().getById(1).expired()).isTrue();
    }

    @Test
    void deleteRemovesAnnouncement() {
        Announcement announcement = announcement(1, null);
        given(announcementRepository.findById(1)).willReturn(Optional.of(announcement));

        service().delete(1);

        verify(announcementRepository).delete(announcement);
    }

    @Test
    void deleteMissingAnnouncementReturnsNotFound() {
        given(announcementRepository.findById(1)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().delete(1)).isInstanceOf(ResourceNotFoundException.class);
    }

    private CriteriaMocks<Announcement> applyCapturedSpecification() {
        @SuppressWarnings("unchecked")
        ArgumentCaptor<Specification<Announcement>> spec = ArgumentCaptor.forClass(Specification.class);
        verify(announcementRepository).findAll(spec.capture(), any(Pageable.class));
        CriteriaMocks<Announcement> criteria = new CriteriaMocks<>();
        criteria.apply(spec.getValue());
        return criteria;
    }

    private static void runAs(String... authorities) {
        SecurityContextHolder.getContext().setAuthentication(new TestingAuthenticationToken("user", null, authorities));
    }

    private static Employee author() {
        Employee employee = new Employee();
        employee.setId(1);
        employee.setFirstName("Jan");
        employee.setLastName("Grygier");
        return employee;
    }

    private static Announcement announcement(int id, Instant expiresAt) {
        Announcement announcement = new Announcement();
        announcement.setId(id);
        announcement.setTitle("Ogłoszenie " + id);
        announcement.setContent("Treść");
        announcement.setPublishedAt(Instant.parse("2026-12-01T08:00:00Z"));
        announcement.setExpiresAt(expiresAt);
        announcement.setAuthor(author());
        return announcement;
    }
}
