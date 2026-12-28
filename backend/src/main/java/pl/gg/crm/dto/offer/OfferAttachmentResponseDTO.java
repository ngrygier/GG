package pl.gg.crm.dto.offer;

import java.time.Instant;

/**
 * Załącznik oferty bez treści pliku.
 *
 * @param fileSize rozmiar w bajtach
 */
public record OfferAttachmentResponseDTO(
        Integer id,
        String fileName,
        String contentType,
        Integer fileSize,
        Instant createdAt
) {
}
