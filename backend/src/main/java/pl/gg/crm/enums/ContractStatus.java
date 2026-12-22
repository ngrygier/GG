package pl.gg.crm.enums;

/**
 * Status umowy. W bazie zapisywany jako tekst ({@code contracts.status}), np. {@code "SIGNED"}.
 */
public enum ContractStatus {

    /** Szkic. */
    DRAFT,
    /** Wysłana. */
    SENT,
    /** Podpisana. */
    SIGNED
}
