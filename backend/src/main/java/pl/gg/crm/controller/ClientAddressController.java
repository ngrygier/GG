package pl.gg.crm.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import pl.gg.crm.dto.client.ClientAddressRequestDTO;
import pl.gg.crm.dto.client.ClientAddressResponseDTO;
import pl.gg.crm.service.ClientAddressService;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/clients/{clientId}/addresses")
@RequiredArgsConstructor
public class ClientAddressController {

    private final ClientAddressService clientAddressService;

    @GetMapping
    public List<ClientAddressResponseDTO> list(@PathVariable Integer clientId) {
        return clientAddressService.list(clientId);
    }

    @PostMapping
    public ResponseEntity<ClientAddressResponseDTO> add(@PathVariable Integer clientId,
                                                     @Valid @RequestBody ClientAddressRequestDTO request) {
        ClientAddressResponseDTO created = clientAddressService.add(clientId, request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequestUri()
                .path("/{addressId}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{addressId}")
    public ClientAddressResponseDTO update(@PathVariable Integer clientId,
                                        @PathVariable Integer addressId,
                                        @Valid @RequestBody ClientAddressRequestDTO request) {
        return clientAddressService.update(clientId, addressId, request);
    }

    @DeleteMapping("/{addressId}")
    public ResponseEntity<Void> delete(@PathVariable Integer clientId, @PathVariable Integer addressId) {
        clientAddressService.delete(clientId, addressId);
        return ResponseEntity.noContent().build();
    }
}
