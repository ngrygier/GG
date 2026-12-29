package pl.gg.crm.dto.project;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** Utworzenie projektu z podpisanej umowy (WF12). Klient i oferta pochodzą z umowy, status to PENDING. */
public record ProjectCreateRequestDTO(

        @NotBlank
        @Size(max = 150)
        String projectName,

        String description,

        LocalDate startDate,

        LocalDate endDate,

        @NotBlank
        @Size(max = 100)
        String installationStreet,

        @NotBlank
        @Size(max = 10)
        String installationBuildingNumber,

        @Size(max = 10)
        String installationApartmentNumber,

        @NotBlank
        @Size(max = 10)
        String installationPostalCode,

        @NotBlank
        @Size(max = 100)
        String installationCity

) {}
