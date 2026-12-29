package pl.gg.crm.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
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
import pl.gg.crm.dto.offer.OfferAttachmentFileDTO;
import pl.gg.crm.dto.offer.OfferAttachmentResponseDTO;
import pl.gg.crm.service.OfferAttachmentService;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;

/** Załączniki do oferty. Dodawanie i usuwanie to edycja oferty ({@code OFFER_UPDATE}). */
@RestController
@RequestMapping("/api/offers/{offerId}/attachments")
@RequiredArgsConstructor
public class OfferAttachmentController {

    private final OfferAttachmentService offerAttachmentService;

    @GetMapping
    @PreAuthorize("hasAuthority('OFFER_READ')")
    public List<OfferAttachmentResponseDTO> getAttachments(@PathVariable Integer offerId) {
        return offerAttachmentService.getAttachments(offerId);
    }

    /** Pobiera treść pliku. */
    @GetMapping("/{attachmentId}")
    @PreAuthorize("hasAuthority('OFFER_READ')")
    public ResponseEntity<byte[]> downloadAttachment(@PathVariable Integer offerId, @PathVariable Integer attachmentId) {
        return toResponse(offerAttachmentService.getFile(offerId, attachmentId));
    }

    /** Jeden plik w polu {@code file} ({@code multipart/form-data}). */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAuthority('OFFER_UPDATE')")
    @ResponseStatus(HttpStatus.CREATED)
    public OfferAttachmentResponseDTO addAttachment(
            @PathVariable Integer offerId,
            @RequestParam MultipartFile file
    ) throws IOException {
        return offerAttachmentService.addAttachment(offerId, file.getOriginalFilename(), file.getBytes());
    }

    @DeleteMapping("/{attachmentId}")
    @PreAuthorize("hasAuthority('OFFER_UPDATE')")
    public ResponseEntity<Void> deleteAttachment(@PathVariable Integer offerId, @PathVariable Integer attachmentId) {
        offerAttachmentService.deleteAttachment(offerId, attachmentId);
        return ResponseEntity.noContent().build();
    }

    static ResponseEntity<byte[]> toResponse(OfferAttachmentFileDTO file) {
        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(file.fileName(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(file.content());
    }
}
