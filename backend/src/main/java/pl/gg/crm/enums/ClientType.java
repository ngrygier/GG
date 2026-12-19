package pl.gg.crm.enums;

import pl.gg.crm.validation.Texts;

/**
 * Typ klienta wyliczany z danych - w bazie nie ma osobnej kolumny.
 * Klient z nazwą firmy (także z osobą kontaktową) to {@link #COMPANY}, pozostali to {@link #INDIVIDUAL}.
 */
public enum ClientType {

    INDIVIDUAL,
    COMPANY;

    public static ClientType fromCompanyName(String companyName) {
        return Texts.hasText(companyName) ? COMPANY : INDIVIDUAL;
    }
}
