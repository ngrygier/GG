package pl.gg.crm.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import pl.gg.crm.dto.offer.OfferAttachmentResponseDTO;
import pl.gg.crm.service.OfferAttachmentService;

import java.io.IOException;
import java.util.List;

/** Załączniki do umowy, tak samo jak w ofertach ({@link OfferAttachmentController}). */
@RestController
@RequestMapping("/api/contracts/{contractId}/attachments")
@RequiredArgsConstructor
public class ContractAttachmentController {

    private final OfferAttachmentService offerAttachmentService;

    @GetMapping
    @PreAuthorize("hasAuthority('CONTRACT_READ')")
    public List<OfferAttachmentResponseDTO> getAttachments(@PathVariable Integer contractId) {
        return offerAttachmentService.getContractAttachments(contractId);
    }

    @GetMapping("/{attachmentId}")
    @PreAuthorize("hasAuthority('CONTRACT_READ')")
    public ResponseEntity<byte[]> downloadAttachment(@PathVariable Integer contractId, @PathVariable Integer attachmentId) {
        return OfferAttachmentController.toResponse(offerAttachmentService.getContractFile(contractId, attachmentId));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAuthority('CONTRACT_UPDATE')")
    @ResponseStatus(HttpStatus.CREATED)
    public OfferAttachmentResponseDTO addAttachment(
            @PathVariable Integer contractId,
            @RequestParam MultipartFile file
    ) throws IOException {
        return offerAttachmentService.addContractAttachment(contractId, file.getOriginalFilename(), file.getBytes());
    }

    @DeleteMapping("/{attachmentId}")
    @PreAuthorize("hasAuthority('CONTRACT_UPDATE')")
    public ResponseEntity<Void> deleteAttachment(@PathVariable Integer contractId, @PathVariable Integer attachmentId) {
        offerAttachmentService.deleteContractAttachment(contractId, attachmentId);
        return ResponseEntity.noContent().build();
    }
}
