package pl.gg.crm.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pl.gg.crm.dto.client.ClientAddressResponseDTO;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.security.support.SecurityTestConfig;
import pl.gg.crm.service.ClientAddressService;

import java.util.List;

import static org.hamcrest.Matchers.endsWith;
import static org.mockito.ArgumentMatchers.any;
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

@WebMvcTest(controllers = ClientAddressController.class)
@Import(SecurityTestConfig.class)
@WithMockUser
class ClientAddressControllerTest {

    private static final String BODY = """
            {"street":"Długa","buildingNumber":"5","apartmentNumber":"2","postalCode":"30-001","city":"Kraków"}
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private ClientAddressService clientAddressService;

    // SecurityConfig wymaga UserDetailsService (logowanie), którego @WebMvcTest nie tworzy.
    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void listReturnsAddresses() throws Exception {
        given(clientAddressService.list(1)).willReturn(List.of(address(10)));

        mvc.perform(get("/api/clients/1/addresses"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(10))
                .andExpect(jsonPath("$[0].label").value("Siedziba główna"))
                .andExpect(jsonPath("$[0].city").value("Kraków"));
    }

    @Test
    void addReturns201WithLocation() throws Exception {
        given(clientAddressService.add(eq(1), any())).willReturn(address(10));

        mvc.perform(post("/api/clients/1/addresses").param("source", "form")
                        .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isCreated())
                .andExpect(header().string(HttpHeaders.LOCATION, endsWith("/api/clients/1/addresses/10")));
    }

    @Test
    void addWithInvalidBodyReturns400() throws Exception {
        mvc.perform(post("/api/clients/1/addresses").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"street\":\"\",\"buildingNumber\":\"12345678901\",\"postalCode\":\"30-001\",\"city\":\"Kraków\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.street").exists())
                .andExpect(jsonPath("$.errors.buildingNumber").exists());
        verifyNoInteractions(clientAddressService);
    }

    @Test
    void addWithTooLongLabelReturns400() throws Exception {
        mvc.perform(post("/api/clients/1/addresses").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"label\":\"" + "x".repeat(51) + "\",\"street\":\"Długa\",\"buildingNumber\":\"5\","
                                + "\"postalCode\":\"30-001\",\"city\":\"Kraków\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.label").exists());
        verifyNoInteractions(clientAddressService);
    }

    @Test
    void updateOfAddressFromAnotherClientReturns404() throws Exception {
        given(clientAddressService.update(eq(1), eq(99), any()))
                .willThrow(new ResourceNotFoundException("Client address", 99));

        mvc.perform(put("/api/clients/1/addresses/99").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Client address with id 99 not found"));
    }

    @Test
    void deleteReturns204() throws Exception {
        mvc.perform(delete("/api/clients/1/addresses/10")).andExpect(status().isNoContent());
        verify(clientAddressService).delete(1, 10);
    }

    private static ClientAddressResponseDTO address(int id) {
        return new ClientAddressResponseDTO(id, "Siedziba główna", "Długa", "5", "2", "30-001", "Kraków");
    }
}
