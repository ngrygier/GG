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
import pl.gg.crm.dto.offer.OfferAttachmentFileDTO;
import pl.gg.crm.dto.offer.OfferAttachmentResponseDTO;
import pl.gg.crm.security.support.SecurityTestConfig;
import pl.gg.crm.service.OfferAttachmentService;

import java.time.Instant;
import java.util.List;

import static org.hamcrest.Matchers.startsWith;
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

@WebMvcTest(controllers = ContractAttachmentController.class)
@Import(SecurityTestConfig.class)
class ContractAttachmentControllerTest {

    private static final String URL = "/api/contracts/5/attachments";
    private static final byte[] JPG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
    private static final MockMultipartFile FILE =
            new MockMultipartFile("file", "skan.jpg", MediaType.IMAGE_JPEG_VALUE, JPG);
    private static final OfferAttachmentResponseDTO ATTACHMENT =
            new OfferAttachmentResponseDTO(7, "skan.jpg", "image/jpeg", 3, Instant.parse("2026-12-29T10:00:00Z"));

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private OfferAttachmentService offerAttachmentService;

    @Test
    @WithMockUser(authorities = "CONTRACT_READ")
    void listsAndDownloadsButCannotChange() throws Exception {
        when(offerAttachmentService.getContractAttachments(5)).thenReturn(List.of(ATTACHMENT));
        when(offerAttachmentService.getContractFile(5, 7))
                .thenReturn(new OfferAttachmentFileDTO("skan.jpg", "image/jpeg", JPG));

        mvc.perform(get(URL)).andExpect(status().isOk()).andExpect(jsonPath("$[0].fileName").value("skan.jpg"));
        mvc.perform(get(URL + "/7"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG))
                .andExpect(content().bytes(JPG))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, startsWith("attachment")));

        mvc.perform(multipart(URL).file(FILE)).andExpect(status().isForbidden());
        mvc.perform(delete(URL + "/7")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(authorities = "CONTRACT_UPDATE")
    void addsAndDeletesAttachment() throws Exception {
        when(offerAttachmentService.addContractAttachment(5, "skan.jpg", JPG)).thenReturn(ATTACHMENT);

        mvc.perform(multipart(URL).file(FILE)).andExpect(status().isCreated()).andExpect(jsonPath("$.id").value(7));
        mvc.perform(delete(URL + "/7")).andExpect(status().isNoContent());
        verify(offerAttachmentService).deleteContractAttachment(5, 7);
    }

    @Test
    @WithMockUser(authorities = {"OFFER_READ", "OFFER_UPDATE"})
    void offerPermissionsAreNotEnough() throws Exception {
        mvc.perform(get(URL)).andExpect(status().isForbidden());
        mvc.perform(get(URL + "/7")).andExpect(status().isForbidden());
        mvc.perform(multipart(URL).file(FILE)).andExpect(status().isForbidden());
        verifyNoInteractions(offerAttachmentService);
    }
}
