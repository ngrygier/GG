package pl.gg.crm.service;

import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import pl.gg.crm.dto.announcement.AnnouncementRequestDTO;
import pl.gg.crm.enums.EmployeeRole;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.mapper.AnnouncementMapper;
import pl.gg.crm.repository.AnnouncementRepository;
import pl.gg.crm.security.user.CurrentEmployeeResolver;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;

/**
 * Uprawnienia na metodach {@link AnnouncementService} dla prawdziwych ról z {@link EmployeeRole}.
 */
@SpringJUnitConfig(AnnouncementServiceSecurityTest.Config.class)
class AnnouncementServiceSecurityTest {

    @Configuration
    @EnableMethodSecurity
    @Import({AnnouncementService.class, AnnouncementMapper.class})
    static class Config {
    }

    private static final AnnouncementRequestDTO REQUEST = new AnnouncementRequestDTO("Tytuł", "Treść", null);

    @Autowired
    private AnnouncementService announcementService;

    @MockitoBean
    private AnnouncementRepository announcementRepository;

    @MockitoBean
    private CurrentEmployeeResolver currentEmployeeResolver;

    @BeforeEach
    void setUp() {
        given(announcementRepository.findAll(any(Specification.class), any(Pageable.class))).willReturn(Page.empty());
        given(announcementRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));
    }

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void ownerCanManageAnnouncementsAndSeeExpiredOnes() {
        runAs(EmployeeRole.OWNER);

        assertAllowed(() -> announcementService.filterAnnouncements(null, false, null, null, null, Pageable.unpaged()));
        assertAllowed(() -> announcementService.filterAnnouncements(null, true, null, null, null, Pageable.unpaged()));
        assertAllowed(() -> announcementService.filterAnnouncements(null, true, LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 31), 1, Pageable.unpaged()));
        assertAllowed(() -> announcementService.getById(1));
        assertAllowed(() -> announcementService.update(1, REQUEST));
        assertAllowed(() -> announcementService.delete(1));
        assertThatCode(() -> announcementService.create(REQUEST)).doesNotThrowAnyException();
    }

    @Test
    void officeWorkerCanOnlyRead() {
        runAs(EmployeeRole.OFFICE_WORKER);
        assertReadOnly();
    }

    @Test
    void productionWorkerCanOnlyRead() {
        runAs(EmployeeRole.PRODUCTION_WORKER);
        assertReadOnly();
    }

    private void assertReadOnly() {
        assertAllowed(() -> announcementService.filterAnnouncements("urlop", false, null, null, null, Pageable.unpaged()));
        assertAllowed(() -> announcementService.getById(1));

        assertAllowed(() -> announcementService.filterAnnouncements(null, false, LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 31), 1, Pageable.unpaged()));
        assertDenied(() -> announcementService.filterAnnouncements(null, true, null, null, null, Pageable.unpaged()));
        assertDenied(() -> announcementService.filterAnnouncements(null, true, LocalDate.of(2026, 12, 1),
                null, 1, Pageable.unpaged()));
        assertDenied(() -> announcementService.create(REQUEST));
        assertDenied(() -> announcementService.update(1, REQUEST));
        assertDenied(() -> announcementService.delete(1));
    }

    private static void runAs(EmployeeRole role) {
        SecurityContextHolder.getContext().setAuthentication(new TestingAuthenticationToken("user", null,
                role.getPermissions().stream().map(permission -> new SimpleGrantedAuthority(permission.name())).toList()));
    }

    private static void assertAllowed(ThrowingCallable call) {
        assertThatCode(() -> {
            try {
                call.call();
            } catch (ResourceNotFoundException ignored) {
                // doszło do logiki serwisu
            }
        }).doesNotThrowAnyException();
    }

    private static void assertDenied(ThrowingCallable call) {
        assertThatThrownBy(call).isInstanceOf(AccessDeniedException.class);
    }
}
