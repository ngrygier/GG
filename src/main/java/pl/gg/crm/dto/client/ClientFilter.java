package pl.gg.crm.dto.client;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.format.annotation.DateTimeFormat;
import pl.gg.crm.enums.ClientType;

import java.time.LocalDate;

/**
 * Kryteria listy klientów (parametry zapytania). Wszystkie są opcjonalne i łączone logiką AND.
 * Pola tekstowe dopasowują fragment bez rozróżniania wielkości liter, {@code postalCode} - prefiks.
 * Kryteria adresowe ({@code city}, {@code street}, {@code postalCode}) muszą być spełnione przez ten sam adres.
 *
 * @param active      {@code true}/{@code false}; pominięte = wszyscy klienci
 * @param phone       porównywane po samych cyfrach (np. {@code 600-123} pasuje do {@code +48600123456})
 * @param createdFrom data utworzenia od (włącznie, strefa Europe/Warsaw)
 * @param createdTo   data utworzenia do (włącznie, strefa Europe/Warsaw)
 * @param q           wyszukiwanie tekstowe po wielu polach naraz
 */
public record ClientFilter(
        @Size(max = 100) String name,
        ClientType type,
        Boolean active,
        @Size(max = 100) String email,
        @Size(max = 20) @Pattern(regexp = ".*\\d.*", message = "must contain at least one digit") String phone,
        @Size(max = 100) String city,
        @Size(max = 100) String street,
        @Size(max = 10) String postalCode,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdFrom,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate createdTo,
        @Size(max = 100) String q
) {

    /** Zakres obsługiwany przez obliczenia na datach i typ timestamp w PostgreSQL. */
    static final LocalDate MIN_DATE = LocalDate.of(1900, 1, 1);
    static final LocalDate MAX_DATE = LocalDate.of(9999, 12, 31);

    public static ClientFilter empty() {
        return new ClientFilter(null, null, null, null, null, null, null, null, null, null, null);
    }

    @AssertTrue(message = "createdFrom must not be after createdTo")
    public boolean isDateRangeValid() {
        return createdFrom == null || createdTo == null || !createdFrom.isAfter(createdTo);
    }

    @AssertTrue(message = "createdFrom and createdTo must be between 1900-01-01 and 9999-12-31")
    public boolean isDateRangeSupported() {
        return isSupported(createdFrom) && isSupported(createdTo);
    }

    private static boolean isSupported(LocalDate date) {
        return date == null || (!date.isBefore(MIN_DATE) && !date.isAfter(MAX_DATE));
    }
}
