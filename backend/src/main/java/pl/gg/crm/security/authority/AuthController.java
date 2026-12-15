package pl.gg.crm.security.authority;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.authentication.InsufficientAuthenticationException;
import org.springframework.web.bind.annotation.*;

import pl.gg.crm.security.authority.dto.ChangePasswordRequest;
import pl.gg.crm.security.authority.dto.LoginRequest;
import pl.gg.crm.security.authority.dto.LoginResponse;
import pl.gg.crm.security.user.CurrentUserIdResolver;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final AuthService authService;
    private final CurrentUserIdResolver currentUserIdResolver;

    @PostMapping("/login")
    public LoginResponse login(@RequestBody LoginRequest request) {

        Authentication authentication =
                authenticationManager.authenticate(
                        new UsernamePasswordAuthenticationToken(
                                request.username(),
                                request.password()
                        )
                );

        return authService.login(authentication);
    }

    /**
     * Zmiana hasła zalogowanego użytkownika - jedyny endpoint dostępny z tokenem wydanym dla hasła tymczasowego.
     * Zwraca nowy token z pełnymi uprawnieniami.
     */
    @PostMapping("/change-password")
    public LoginResponse changePassword(Authentication authentication,
                                        @Valid @RequestBody ChangePasswordRequest request) {
        Integer userId = currentUserIdResolver.resolveUserId(authentication)
                .map(Math::toIntExact)
                .orElseThrow(() -> new InsufficientAuthenticationException("Access token does not identify a user"));
        return authService.changePassword(userId, request.currentPassword(), request.newPassword());
    }
}
