package pl.gg.crm.mapper;

import org.springframework.stereotype.Component;
import pl.gg.crm.dto.designer.DesignerCreateRequestDTO;
import pl.gg.crm.dto.designer.DesignerResponseDTO;
import pl.gg.crm.dto.designer.DesignerUpdateRequestDTO;
import pl.gg.crm.entity.Designer;
import pl.gg.crm.validation.PhoneNumbers;

import java.util.Locale;

/**
 * Mapowanie projektanta na DTO i z powrotem, razem z normalizacją danych wejściowych
 * (trim, puste pola opcjonalne jako {@code null}, email małymi literami, telefon bez separatorów) - tak samo jak w {@link ClientMapper}.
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
                designer.getPhoneNumber(),
                designer.getEmail(),
                designer.getNote());
    }

    private static void applyFields(Designer designer, String firstName, String lastName, String companyName,
                                    String phoneNumber, String email, String note) {
        designer.setFirstName(trimToNull(firstName));
        designer.setLastName(trimToNull(lastName));
        designer.setCompanyName(trimToNull(companyName));
        designer.setPhoneNumber(PhoneNumbers.normalize(phoneNumber));
        designer.setEmail(email.trim().toLowerCase(Locale.ROOT));
        designer.setNote(trimToNull(note));
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
