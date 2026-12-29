package pl.gg.crm.validation;

import java.time.LocalDate;

/** Reguła dat umowy pracownika, wspólna dla tworzenia i edycji. */
public final class ContractDates {

    private ContractDates() {
    }

    /**
     * Umowa nie może kończyć się przed datą zatrudnienia. Brak którejkolwiek daty nie jest tu błędem:
     * brak końca umowy oznacza czas nieokreślony, a brak daty zatrudnienia zgłasza {@code @NotNull}.
     */
    public static boolean isValid(LocalDate hireDate, LocalDate contractExpireDate) {
        return hireDate == null || contractExpireDate == null || !contractExpireDate.isBefore(hireDate);
    }
}
