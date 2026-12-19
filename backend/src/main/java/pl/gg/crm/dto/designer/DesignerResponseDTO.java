package pl.gg.crm.dto.designer;

/**
 * Projektant w API (szczegóły i listy). Projektant-firma może nie mieć imienia i nazwiska ({@code null}).
 *
 * @param displayName nazwa firmy albo "Imię Nazwisko" - gotowa etykieta dla UI
 */
public record DesignerResponseDTO(
        Integer id,
        String firstName,
        String lastName,
        String companyName,
        String displayName,
        String phoneNumber,
        String email,
        String note
) {
}
