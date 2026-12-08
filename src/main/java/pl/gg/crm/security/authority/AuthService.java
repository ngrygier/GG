package pl.gg.crm.security.authority;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.gg.crm.entity.CustomUserDetails;
import pl.gg.crm.entity.User;
import pl.gg.crm.repository.UserRepository;
import pl.gg.crm.security.authority.dto.LoginResponse;
import pl.gg.crm.security.jwt.JwtProperties;
import pl.gg.crm.security.jwt.JwtSigningProperties;
import pl.gg.crm.service.UserService;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Collection;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final long ACCESS_TOKEN_VALIDITY_MINUTES = 45;
    private static final String TOKEN_TYPE = "Bearer";

    private final JwtEncoder jwtEncoder;
    private final JwtProperties jwtProperties;
    private final JwtSigningProperties signingProperties;
    private final UserRepository userRepository;
    private final UserService userService;

    /**
     * Wystawia token po udanym logowaniu. Dla konta z hasłem tymczasowym token nie niesie ról ani uprawnień,
     * tylko {@link AuthorityMapper#PASSWORD_CHANGE_REQUIRED} - pozwala wyłącznie zmienić hasło.
     */
    @Transactional(readOnly = true)
    public LoginResponse login(Authentication authentication) {

        // Pobieramy użytkownika na podstawie username z Authentication.
        User user = userRepository.findByUsername(authentication.getName())
                .orElseThrow(() ->
                        new IllegalStateException("Authenticated user not found")
                );

        return issueToken(user, authentication.getAuthorities());
    }

    /**
     * Zmienia hasło i od razu wystawia token z pełnymi uprawnieniami, więc nie trzeba logować się ponownie.
     */
    @Transactional
    public LoginResponse changePassword(Integer userId, String currentPassword, String newPassword) {
        User user = userService.changePassword(userId, currentPassword, newPassword);
        return issueToken(user, new CustomUserDetails(user).getAuthorities());
    }

    private LoginResponse issueToken(User user, Collection<? extends GrantedAuthority> authorities) {
        boolean passwordChangeRequired = Boolean.TRUE.equals(user.getMustChangePassword());

        Instant now = Instant.now();
        Instant expiresAt = now.plus(
                ACCESS_TOKEN_VALIDITY_MINUTES,
                ChronoUnit.MINUTES
        );

        // Pobieramy role i permissions z GrantedAuthority.
        List<String> roles = passwordChangeRequired ? List.of() : authorities.stream()
                .map(GrantedAuthority::getAuthority)
                .filter(authority -> authority.startsWith(AuthorityMapper.ROLE_PREFIX))
                .map(authority -> authority.substring(AuthorityMapper.ROLE_PREFIX.length()))
                .toList();

        List<String> permissions = passwordChangeRequired ? List.of(AuthorityMapper.PASSWORD_CHANGE_REQUIRED) : authorities.stream()
                .map(GrantedAuthority::getAuthority)
                .filter(authority -> !authority.startsWith(AuthorityMapper.ROLE_PREFIX))
                .toList();

        // Budujemy claims JWT.
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(jwtProperties.issuer())
                .audience(List.of(jwtProperties.audience()))
                .subject(String.valueOf(user.getId()))
                .issuedAt(now)
                .expiresAt(expiresAt)
                .claim(jwtProperties.rolesClaim(), roles)
                .claim(jwtProperties.permissionsClaim(), permissions)
                .build();

        // Nagłówek JWT - algorytm RS256 i obowiązkowy kid.
        JwsHeader header = JwsHeader.with(SignatureAlgorithm.RS256)
                .keyId(signingProperties.keyId())
                .build();

        // Podpisujemy i kodujemy token.
        String accessToken = jwtEncoder.encode(
                JwtEncoderParameters.from(header, claims)
        ).getTokenValue();

        return new LoginResponse(accessToken, null, TOKEN_TYPE, passwordChangeRequired);
    }
}
