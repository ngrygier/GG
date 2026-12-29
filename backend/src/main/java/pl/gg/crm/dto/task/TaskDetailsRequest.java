package pl.gg.crm.dto.task;

import jakarta.validation.constraints.AssertTrue;
import pl.gg.crm.validation.SupportedInstants;

import java.time.Instant;

/**
 * Pola wspólne dla {@link TaskRequestDTO} (zakładka "Zadania") i {@link MyTaskRequestDTO} ("Moje zadania"):
 * nazwa, opis, opcjonalny projekt i termin. Limity długości i sprawdzenie zakresu terminu są tu w jednym miejscu;
 * {@code @AssertTrue} na metodzie domyślnej dziedziczą wszystkie rekordy implementujące interfejs.
 */
public interface TaskDetailsRequest {

    int MAX_NAME_LENGTH = 255;
    int MAX_DESCRIPTION_LENGTH = 5000;

    String name();

    String description();

    /** Powiązany projekt - opcjonalny. */
    Integer projectId();

    /** Termin (data i godzina, ISO-8601, np. {@code 2026-12-20T15:00:00Z}) - opcjonalny. */
    Instant deadline();

    @AssertTrue(message = "deadline " + SupportedInstants.MESSAGE)
    default boolean isDeadlineSupported() {
        return SupportedInstants.isSupported(deadline());
    }
}
