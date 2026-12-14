package pl.gg.crm.security.authority.dto;

/**
 * @param passwordChangeRequired {@code true} dla konta z hasłem tymczasowym: token pozwala wtedy wyłącznie
 *                               na {@code POST /auth/change-password}, a frontend powinien przekierować do zmiany hasła
 */
public record LoginResponse(
        String accessToken,
        String refreshToken,
        String tokenType,
        boolean passwordChangeRequired
) {}
