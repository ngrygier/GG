package pl.gg.crm.enums;

/**
 * Statusy oferty. W bazie zapisywane jako tekst ({@code offers.status}), np. {@code "SENT"}.
 */
public enum OfferStatus {

    /** Szkic. */
    DRAFT,
    /** Wysłana. */
    SENT,
    /** Zaakceptowana. */
    ACCEPTED,
    /** Odrzucona. */
    REJECTED
}
