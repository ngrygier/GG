package pl.gg.crm.dto.client;

/**
 * Projektant, który polecił klienta - tyle, ile potrzeba do wyświetlenia i linku do projektanta.
 * Wypełniona jest nazwa firmy albo imię i nazwisko (mogą być oba).
 */
public record ClientDesignerDTO(Integer id, String firstName, String lastName, String companyName) {
}
