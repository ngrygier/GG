package pl.gg.crm.dto.employee;

/**
 * Odpowiedź na reset hasła przez właściciela. Hasło tymczasowe jest zwracane tylko tutaj - w bazie jest jego hash.
 *
 * @param username          login pracownika
 * @param temporaryPassword nowe hasło tymczasowe; trzeba je zmienić przy następnym logowaniu
 */
public record PasswordResetResponseDTO(
        String username,
        String temporaryPassword
) {}
