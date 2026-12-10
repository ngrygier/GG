package pl.gg.crm.dto.designer;

/** Projektant w API (szczegóły i listy). */
public record DesignerResponseDTO(
        Integer id,
        String firstName,
        String lastName,
        String phoneNumber,
        String email
) {
}
