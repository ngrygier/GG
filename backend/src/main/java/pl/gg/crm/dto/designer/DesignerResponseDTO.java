package pl.gg.crm.dto.designer;

/** Projektant w API (szczegóły i listy). Projektant-firma może nie mieć imienia i nazwiska ({@code null}). */
public record DesignerResponseDTO(
        Integer id,
        String firstName,
        String lastName,
        String companyName,
        String phoneNumber,
        String email,
        String note
) {
}
