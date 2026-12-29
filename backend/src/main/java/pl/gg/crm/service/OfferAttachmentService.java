package pl.gg.crm.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.gg.crm.dto.offer.OfferAttachmentFileDTO;
import pl.gg.crm.dto.offer.OfferAttachmentResponseDTO;
import pl.gg.crm.entity.Contract;
import pl.gg.crm.entity.Offer;
import pl.gg.crm.entity.OfferAttachment;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.repository.ContractRepository;
import pl.gg.crm.repository.OfferAttachmentRepository;
import pl.gg.crm.repository.OfferRepository;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * Załączniki do oferty i umowy: PDF, JPG i PNG. Limit rozmiaru pliku jest w {@code application.yml}
 * ({@code spring.servlet.multipart}).
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OfferAttachmentService {

    private static final String RESOURCE = "Attachment";
    private static final int MAX_FILE_NAME_LENGTH = 255;

    private static final byte[] PDF = {'%', 'P', 'D', 'F', '-'};
    private static final byte[] JPG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};

    private final OfferAttachmentRepository offerAttachmentRepository;
    private final OfferRepository offerRepository;
    private final ContractRepository contractRepository;

    public List<OfferAttachmentResponseDTO> getAttachments(Integer offerId) {
        if (!offerRepository.existsById(offerId)) {
            throw new ResourceNotFoundException("Offer", offerId);
        }
        return offerAttachmentRepository.findInfoByOfferId(offerId);
    }

    public OfferAttachmentFileDTO getFile(Integer offerId, Integer attachmentId) {
        return offerAttachmentRepository.findByIdAndOffer_Id(attachmentId, offerId)
                .map(OfferAttachmentService::toFile)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, attachmentId));
    }

    @Transactional
    public OfferAttachmentResponseDTO addAttachment(Integer offerId, String fileName, byte[] content) {
        Offer offer = offerRepository.findById(offerId)
                .orElseThrow(() -> new ResourceNotFoundException("Offer", offerId));

        OfferAttachment attachment = new OfferAttachment();
        attachment.setOffer(offer);
        return save(attachment, fileName, content);
    }

    @Transactional
    public void deleteAttachment(Integer offerId, Integer attachmentId) {
        if (offerAttachmentRepository.deleteByIdAndOfferId(attachmentId, offerId) == 0) {
            throw new ResourceNotFoundException(RESOURCE, attachmentId);
        }
    }

    public List<OfferAttachmentResponseDTO> getContractAttachments(Integer contractId) {
        if (!contractRepository.existsById(contractId)) {
            throw new ResourceNotFoundException("Contract", contractId);
        }
        return offerAttachmentRepository.findInfoByContractId(contractId);
    }

    public OfferAttachmentFileDTO getContractFile(Integer contractId, Integer attachmentId) {
        return offerAttachmentRepository.findByIdAndContract_Id(attachmentId, contractId)
                .map(OfferAttachmentService::toFile)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, attachmentId));
    }

    @Transactional
    public OfferAttachmentResponseDTO addContractAttachment(Integer contractId, String fileName, byte[] content) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new ResourceNotFoundException("Contract", contractId));

        OfferAttachment attachment = new OfferAttachment();
        attachment.setContract(contract);
        return save(attachment, fileName, content);
    }

    @Transactional
    public void deleteContractAttachment(Integer contractId, Integer attachmentId) {
        if (offerAttachmentRepository.deleteByIdAndContractId(attachmentId, contractId) == 0) {
            throw new ResourceNotFoundException(RESOURCE, attachmentId);
        }
    }

    private OfferAttachmentResponseDTO save(OfferAttachment attachment, String fileName, byte[] content) {
        attachment.setFileName(cleanFileName(fileName));
        attachment.setContentType(detectContentType(content));
        attachment.setFileSize(content.length);
        attachment.setContent(content);
        // PostgreSQL przechowuje mikrosekundy - obcinamy, żeby odpowiedź była równa temu, co zapisano.
        attachment.setCreatedAt(Instant.now().truncatedTo(ChronoUnit.MICROS));

        OfferAttachment saved = offerAttachmentRepository.save(attachment);
        return new OfferAttachmentResponseDTO(saved.getId(), saved.getFileName(), saved.getContentType(),
                saved.getFileSize(), saved.getCreatedAt());
    }

    private static OfferAttachmentFileDTO toFile(OfferAttachment attachment) {
        return new OfferAttachmentFileDTO(attachment.getFileName(), attachment.getContentType(), attachment.getContent());
    }

    // Typ z początku pliku, bo rozszerzenie i Content-Type od klienta mogą być dowolne
    private static String detectContentType(byte[] content) {
        if (startsWith(content, PDF)) {
            return MediaType.APPLICATION_PDF_VALUE;
        }
        if (startsWith(content, JPG)) {
            return MediaType.IMAGE_JPEG_VALUE;
        }
        if (startsWith(content, PNG)) {
            return MediaType.IMAGE_PNG_VALUE;
        }
        throw new InvalidRequestException("Only PDF, JPG and PNG files are allowed");
    }

    private static boolean startsWith(byte[] content, byte[] prefix) {
        if (content.length < prefix.length) {
            return false;
        }
        for (int i = 0; i < prefix.length; i++) {
            if (content[i] != prefix[i]) {
                return false;
            }
        }
        return true;
    }

    // Niektórzy klienci wysyłają pełną ścieżkę - zostawiamy samą nazwę pliku
    private static String cleanFileName(String fileName) {
        String name = fileName == null ? "" : fileName;
        name = name.substring(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1)
                .replaceAll("\\p{Cntrl}", "")
                .trim();
        if (name.isEmpty() || name.length() > MAX_FILE_NAME_LENGTH) {
            throw new InvalidRequestException("File name must have between 1 and " + MAX_FILE_NAME_LENGTH + " characters");
        }
        return name;
    }
}
