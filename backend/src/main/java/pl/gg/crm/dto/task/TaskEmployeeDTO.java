package pl.gg.crm.dto.task;

/** Pracownik przypisany do zadania - tyle, ile potrzeba do listy i linku do jego zadań. */
public record TaskEmployeeDTO(Integer id, String firstName, String lastName) {
}
