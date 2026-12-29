package pl.gg.crm.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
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

import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OfferAttachmentServiceTest {

    private static final byte[] PDF = "%PDF-1.7".getBytes(StandardCharsets.US_ASCII);

    @Mock
    private OfferAttachmentRepository offerAttachmentRepository;

    @Mock
    private OfferRepository offerRepository;

    @Mock
    private ContractRepository contractRepository;

    @InjectMocks
    private OfferAttachmentService offerAttachmentService;

    @ParameterizedTest
    @CsvSource({
            "255044462D312E37, application/pdf",
            "FFD8FFE000104A46, image/jpeg",
            "89504E470D0A1A0A, image/png"
    })
    void savesAllowedFileTypes(String hex, String contentType) {
        byte[] content = HexFormat.of().parseHex(hex);
        Offer offer = new Offer();
        when(offerRepository.findById(3)).thenReturn(Optional.of(offer));
        when(offerAttachmentRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        OfferAttachmentResponseDTO result = offerAttachmentService.addAttachment(3, "C:\\skany\\płyta 1.pdf", content);

        ArgumentCaptor<OfferAttachment> saved = ArgumentCaptor.forClass(OfferAttachment.class);
        verify(offerAttachmentRepository).save(saved.capture());
        assertThat(saved.getValue().getOffer()).isSameAs(offer);
        assertThat(saved.getValue().getContent()).isEqualTo(content);
        assertThat(result.fileName()).isEqualTo("płyta 1.pdf");
        assertThat(result.contentType()).isEqualTo(contentType);
        assertThat(result.fileSize()).isEqualTo(8);
        assertThat(result.createdAt()).isNotNull();
    }

    @Test
    void rejectsOtherFilesEvenWithPdfName() {
        when(offerRepository.findById(3)).thenReturn(Optional.of(new Offer()));

        for (String content : new String[]{"", "%PD", "<html></html>"}) {
            assertThatThrownBy(() -> offerAttachmentService.addAttachment(3, "a.pdf", content.getBytes(StandardCharsets.US_ASCII)))
                    .isInstanceOf(InvalidRequestException.class);
        }
        verifyNoInteractions(offerAttachmentRepository);
    }

    @Test
    void rejectsMissingOrTooLongFileName() {
        when(offerRepository.findById(3)).thenReturn(Optional.of(new Offer()));

        for (String name : new String[]{null, " ", "skany/", "a".repeat(256)}) {
            assertThatThrownBy(() -> offerAttachmentService.addAttachment(3, name, PDF))
                    .isInstanceOf(InvalidRequestException.class);
        }
        verifyNoInteractions(offerAttachmentRepository);
    }

    @Test
    void throwsWhenOfferDoesNotExist() {
        when(offerRepository.findById(99)).thenReturn(Optional.empty());
        when(offerRepository.existsById(99)).thenReturn(false);

        assertThatThrownBy(() -> offerAttachmentService.addAttachment(99, "a.pdf", PDF))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> offerAttachmentService.getAttachments(99))
                .isInstanceOf(ResourceNotFoundException.class);
        verifyNoInteractions(offerAttachmentRepository);
    }

    @Test
    void returnsFile() {
        OfferAttachment attachment = new OfferAttachment();
        attachment.setFileName("a.pdf");
        attachment.setContentType("application/pdf");
        attachment.setContent(PDF);
        when(offerAttachmentRepository.findByIdAndOffer_Id(7, 3)).thenReturn(Optional.of(attachment));

        OfferAttachmentFileDTO file = offerAttachmentService.getFile(3, 7);

        assertThat(file.fileName()).isEqualTo("a.pdf");
        assertThat(file.contentType()).isEqualTo("application/pdf");
        assertThat(file.content()).isEqualTo(PDF);
    }

    @Test
    void attachmentOfAnotherOfferIsNotFound() {
        when(offerAttachmentRepository.findByIdAndOffer_Id(7, 4)).thenReturn(Optional.empty());
        when(offerAttachmentRepository.deleteByIdAndOfferId(7, 4)).thenReturn(0);

        assertThatThrownBy(() -> offerAttachmentService.getFile(4, 7))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> offerAttachmentService.deleteAttachment(4, 7))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void savesContractAttachmentWithoutOffer() {
        Contract contract = new Contract();
        when(contractRepository.findById(5)).thenReturn(Optional.of(contract));
        when(offerAttachmentRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        OfferAttachmentResponseDTO result = offerAttachmentService.addContractAttachment(5, "umowa.pdf", PDF);

        ArgumentCaptor<OfferAttachment> saved = ArgumentCaptor.forClass(OfferAttachment.class);
        verify(offerAttachmentRepository).save(saved.capture());
        assertThat(saved.getValue().getContract()).isSameAs(contract);
        assertThat(saved.getValue().getOffer()).isNull();
        assertThat(result.fileName()).isEqualTo("umowa.pdf");
    }

    @Test
    void missingContractOrItsAttachmentIsNotFound() {
        assertThatThrownBy(() -> offerAttachmentService.addContractAttachment(99, "a.pdf", PDF))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> offerAttachmentService.getContractAttachments(99))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> offerAttachmentService.getContractFile(5, 7))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> offerAttachmentService.deleteContractAttachment(5, 7))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
