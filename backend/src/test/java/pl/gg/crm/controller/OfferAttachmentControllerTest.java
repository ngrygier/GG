package pl.gg.crm.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import pl.gg.crm.dto.offer.OfferAttachmentFileDTO;
import pl.gg.crm.dto.offer.OfferAttachmentResponseDTO;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.security.support.SecurityTestConfig;
import pl.gg.crm.service.OfferAttachmentService;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.startsWith;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = OfferAttachmentController.class)
@Import(SecurityTestConfig.class)
class OfferAttachmentControllerTest {

    private static final String URL = "/api/offers/3/attachments";
    private static final byte[] PDF = "%PDF-1.7".getBytes(StandardCharsets.US_ASCII);
    private static final MockMultipartFile FILE =
            new MockMultipartFile("file", "projekt.pdf", MediaType.APPLICATION_PDF_VALUE, PDF);

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private OfferAttachmentService offerAttachmentService;

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void returnsAttachments() throws Exception {
        when(offerAttachmentService.getAttachments(3)).thenReturn(List.of(attachment()));

        mvc.perform(get(URL))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(7))
                .andExpect(jsonPath("$[0].fileName").value("projekt.pdf"))
                .andExpect(jsonPath("$[0].contentType").value("application/pdf"))
                .andExpect(jsonPath("$[0].fileSize").value(8));
    }

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void downloadsFileWithPolishName() throws Exception {
        when(offerAttachmentService.getFile(3, 7))
                .thenReturn(new OfferAttachmentFileDTO("płyta.pdf", "application/pdf", PDF));

        mvc.perform(get(URL + "/7"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(content().bytes(PDF))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, startsWith("attachment")))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, containsString("p%C5%82yta.pdf")));
    }

    @Test
    @WithMockUser(authorities = "OFFER_UPDATE")
    void addsAttachment() throws Exception {
        when(offerAttachmentService.addAttachment(3, "projekt.pdf", PDF)).thenReturn(attachment());

        mvc.perform(multipart(URL).file(FILE))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(7));
    }

    @Test
    @WithMockUser(authorities = "OFFER_UPDATE")
    void rejectsMissingWrongOrTooLargeFile() throws Exception {
        mvc.perform(multipart(URL)).andExpect(status().isBadRequest());
        verifyNoInteractions(offerAttachmentService);

        when(offerAttachmentService.addAttachment(any(), any(), any()))
                .thenThrow(new InvalidRequestException("Only PDF, JPG and PNG files are allowed"))
                .thenThrow(new MaxUploadSizeExceededException(10));
        mvc.perform(multipart(URL).file(FILE)).andExpect(status().isBadRequest());
        mvc.perform(multipart(URL).file(FILE)).andExpect(status().is(413));
    }

    @Test
    @WithMockUser(authorities = "OFFER_UPDATE")
    void deletesAttachment() throws Exception {
        mvc.perform(delete(URL + "/7")).andExpect(status().isNoContent());
        verify(offerAttachmentService).deleteAttachment(3, 7);

        doThrow(new ResourceNotFoundException("Offer attachment", 8))
                .when(offerAttachmentService).deleteAttachment(3, 8);
        mvc.perform(delete(URL + "/8")).andExpect(status().isNotFound());
    }

    @Test
    @WithMockUser(authorities = "OFFER_READ")
    void rejectsChangesWithoutOfferUpdate() throws Exception {
        mvc.perform(multipart(URL).file(FILE)).andExpect(status().isForbidden());
        mvc.perform(delete(URL + "/7")).andExpect(status().isForbidden());
        verifyNoInteractions(offerAttachmentService);
    }

    @Test
    @WithMockUser(authorities = "CLIENT_READ")
    void rejectsReadingWithoutOfferRead() throws Exception {
        mvc.perform(get(URL)).andExpect(status().isForbidden());
        mvc.perform(get(URL + "/7")).andExpect(status().isForbidden());
        verifyNoInteractions(offerAttachmentService);
    }

    @Test
    void rejectsUnauthenticatedRequest() throws Exception {
        mvc.perform(get(URL)).andExpect(status().isUnauthorized());
        verifyNoInteractions(offerAttachmentService);
    }

    private static OfferAttachmentResponseDTO attachment() {
        return new OfferAttachmentResponseDTO(7, "projekt.pdf", "application/pdf", 8,
                Instant.parse("2026-12-22T10:00:00Z"));
    }
}
