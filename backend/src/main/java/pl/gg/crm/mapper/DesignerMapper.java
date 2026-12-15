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
 * (trim, email małymi literami, telefon bez separatorów) - tak samo jak w {@link ClientMapper}.
 */
@Component
public class DesignerMapper {

    public Designer toEntity(DesignerCreateRequestDTO request) {
        Designer designer = new Designer();
        applyFields(designer, request.firstName(), request.lastName(), request.phoneNumber(), request.email());
        return designer;
    }

    public void applyUpdate(Designer designer, DesignerUpdateRequestDTO request) {
        applyFields(designer, request.firstName(), request.lastName(), request.phoneNumber(), request.email());
    }

    public DesignerResponseDTO toResponse(Designer designer) {
        return new DesignerResponseDTO(
                designer.getId(),
                designer.getFirstName(),
                designer.getLastName(),
                designer.getPhoneNumber(),
                designer.getEmail());
    }

    private static void applyFields(Designer designer, String firstName, String lastName,
                                    String phoneNumber, String email) {
        designer.setFirstName(firstName.trim());
        designer.setLastName(lastName.trim());
        designer.setPhoneNumber(PhoneNumbers.normalize(phoneNumber));
        designer.setEmail(email.trim().toLowerCase(Locale.ROOT));
    }
}
