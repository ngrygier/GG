package pl.gg.crm.controller;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.announcement.AnnouncementAuthorDTO;
import pl.gg.crm.dto.announcement.AnnouncementResponseDTO;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.security.support.SecurityTestConfig;
import pl.gg.crm.service.AnnouncementService;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.endsWith;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Warstwa HTTP zakładki "Ogłoszenia". Uprawnienia sprawdza {@code AnnouncementServiceSecurityTest}.
 */
@WebMvcTest(controllers = AnnouncementController.class)
@Import(SecurityTestConfig.class)
@WithMockUser
class AnnouncementControllerTest {

    private static final String VALID_BODY = """
            {"title":"Przerwa świąteczna","content":"Biuro zamknięte 24-26.12.","expiresAt":"2026-12-27T00:00:00Z"}
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private AnnouncementService announcementService;

    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void createReturns201WithLocation() throws Exception {
        given(announcementService.create(any())).willReturn(response(1));

        mvc.perform(post("/api/announcements").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, endsWith("/api/announcements/1")))
                .andExpect(jsonPath("$.title").value("Przerwa świąteczna"))
                .andExpect(jsonPath("$.author.lastName").value("Grygier"))
                .andExpect(jsonPath("$.expired").value(false));
    }

    @Test
    void createWithInvalidBodyReturns400AndDoesNotCallService() throws Exception {
        mvc.perform(post("/api/announcements").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"" + "x".repeat(201) + "\",\"content\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.title").exists())
                .andExpect(jsonPath("$.errors.content").exists());
        verifyNoInteractions(announcementService);
    }

    @Test
    void expiryBeforePublicationReturns400() throws Exception {
        given(announcementService.create(any())).willThrow(new InvalidRequestException("expiresAt must be after publishedAt"));

        mvc.perform(post("/api/announcements").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isBadRequest());
    }

    @Test
    void listHidesExpiredByDefaultAndSortsNewestFirst() throws Exception {
        given(filterAnnouncements()).willReturn(page(response(1)));

        mvc.perform(get("/api/announcements").param("q", "przerwa"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(1));

        ArgumentCaptor<Pageable> pageable = ArgumentCaptor.forClass(Pageable.class);
        verify(announcementService).filterAnnouncements(eq("przerwa"), eq(false), eq(null), eq(null), eq(null),
                pageable.capture());
        assertThat(pageable.getValue().getSort()).isEqualTo(AnnouncementService.DEFAULT_SORT);
    }

    @Test
    void listPassesIncludeExpired() throws Exception {
        given(filterAnnouncements()).willReturn(page());

        mvc.perform(get("/api/announcements").param("includeExpired", "true")).andExpect(status().isOk());

        verify(announcementService).filterAnnouncements(eq(null), eq(true), eq(null), eq(null), eq(null),
                any(Pageable.class));
    }

    @Test
    void listPassesPublicationRangeAndAuthor() throws Exception {
        given(filterAnnouncements()).willReturn(page());

        mvc.perform(get("/api/announcements").param("q", "urlop")
                        .param("publishedFrom", "2026-12-01").param("publishedTo", "2026-12-31").param("authorId", "7"))
                .andExpect(status().isOk());

        verify(announcementService).filterAnnouncements(eq("urlop"), eq(false), eq(LocalDate.of(2026, 12, 1)),
                eq(LocalDate.of(2026, 12, 31)), eq(7), any(Pageable.class));
    }

    @Test
    void listRejectsMalformedFilters() throws Exception {
        mvc.perform(get("/api/announcements").param("publishedFrom", "yesterday")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/announcements").param("publishedTo", "2026-12-01T00:00:00Z"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/announcements").param("authorId", "abc")).andExpect(status().isBadRequest());
        verifyNoInteractions(announcementService);
    }

    @Test
    void invalidPublicationRangeFromServiceIsBadRequest() throws Exception {
        given(filterAnnouncements()).willThrow(new InvalidRequestException("publishedFrom must not be after publishedTo"));

        mvc.perform(get("/api/announcements").param("publishedFrom", "2026-12-31").param("publishedTo", "2026-12-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("publishedFrom must not be after publishedTo"));
    }

    @Test
    void getMissingAnnouncementReturns404() throws Exception {
        given(announcementService.getById(9)).willThrow(new ResourceNotFoundException("Announcement", 9));

        mvc.perform(get("/api/announcements/9")).andExpect(status().isNotFound());
    }

    @Test
    void updateReturns200() throws Exception {
        given(announcementService.update(eq(1), any())).willReturn(response(1));

        mvc.perform(put("/api/announcements/1").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isOk());
    }

    @Test
    void deleteReturns204() throws Exception {
        mvc.perform(delete("/api/announcements/1")).andExpect(status().isNoContent());
        verify(announcementService).delete(1);
    }

    private static AnnouncementResponseDTO response(int id) {
        return new AnnouncementResponseDTO(id, "Przerwa świąteczna", "Biuro zamknięte 24-26.12.",
                Instant.parse("2026-12-10T08:00:00Z"), Instant.parse("2026-12-27T00:00:00Z"), false,
                new AnnouncementAuthorDTO(1, "Jan", "Grygier"));
    }

    private PageResponse<AnnouncementResponseDTO> filterAnnouncements() {
        return announcementService.filterAnnouncements(any(), anyBoolean(), any(), any(), any(), any());
    }

    private static PageResponse<AnnouncementResponseDTO> page(AnnouncementResponseDTO... content) {
        return new PageResponse<>(List.of(content), 0, 10, content.length, 1, true, true, false, false);
    }
}
