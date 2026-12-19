package pl.gg.crm.mapper;

import org.springframework.stereotype.Component;
import pl.gg.crm.dto.designer.DesignerCreateRequestDTO;
import pl.gg.crm.dto.designer.DesignerResponseDTO;
import pl.gg.crm.dto.designer.DesignerUpdateRequestDTO;
import pl.gg.crm.entity.Designer;
import pl.gg.crm.validation.PhoneNumbers;
import pl.gg.crm.validation.Texts;

import java.util.Locale;

/**
 * Mapowanie projektanta na DTO i z powrotem, razem z normalizacją danych wejściowych
 * (bez pustych znaków na brzegach, puste pola opcjonalne jako {@code null}, email małymi literami, telefon bez separatorów) - tak samo jak w {@link ClientMapper}.
 */
@Component
public class DesignerMapper {

    public Designer toEntity(DesignerCreateRequestDTO request) {
        Designer designer = new Designer();
        applyFields(designer, request.firstName(), request.lastName(), request.companyName(),
                request.phoneNumber(), request.email(), request.note());
        return designer;
    }

    public void applyUpdate(Designer designer, DesignerUpdateRequestDTO request) {
        applyFields(designer, request.firstName(), request.lastName(), request.companyName(),
                request.phoneNumber(), request.email(), request.note());
    }

    public DesignerResponseDTO toResponse(Designer designer) {
        return new DesignerResponseDTO(
                designer.getId(),
                designer.getFirstName(),
                designer.getLastName(),
                designer.getCompanyName(),
                DisplayNames.of(designer.getFirstName(), designer.getLastName(), designer.getCompanyName()),
                designer.getPhoneNumber(),
                designer.getEmail(),
                designer.getNote());
    }

    private static void applyFields(Designer designer, String firstName, String lastName, String companyName,
                                    String phoneNumber, String email, String note) {
        designer.setFirstName(Texts.stripToNull(firstName));
        designer.setLastName(Texts.stripToNull(lastName));
        designer.setCompanyName(Texts.stripToNull(companyName));
        designer.setPhoneNumber(PhoneNumbers.normalize(phoneNumber));
        designer.setEmail(email.trim().toLowerCase(Locale.ROOT));
        designer.setNote(Texts.stripToNull(note));
    }
}
