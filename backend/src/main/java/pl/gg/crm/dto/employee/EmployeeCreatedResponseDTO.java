package pl.gg.crm.dto.employee;

/**
 * Odpowiedź na utworzenie pracownika. To jedyne miejsce, w którym zwracane jest hasło tymczasowe:
 * w bazie jest tylko jego hash, więc później nie da się go ponownie pobrać.
 *
 * @param username          wygenerowany login
 * @param temporaryPassword hasło tymczasowe do przekazania pracownikowi; trzeba je zmienić przy pierwszym logowaniu
 */
public record EmployeeCreatedResponseDTO(
        EmployeeResponseDTO employee,
        String username,
        String temporaryPassword
) {}
