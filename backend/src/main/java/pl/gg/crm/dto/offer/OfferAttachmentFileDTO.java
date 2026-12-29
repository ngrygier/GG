package pl.gg.crm.dto.offer;

/** Plik załącznika do pobrania. */
public record OfferAttachmentFileDTO(String fileName, String contentType, byte[] content) {
}
