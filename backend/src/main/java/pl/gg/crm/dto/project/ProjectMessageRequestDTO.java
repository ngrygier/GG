package pl.gg.crm.dto.project;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Nowa wiadomość na czacie projektu. Autora i datę ustala serwer. */
public record ProjectMessageRequestDTO(@NotBlank @Size(max = 2000) String content) {
}
