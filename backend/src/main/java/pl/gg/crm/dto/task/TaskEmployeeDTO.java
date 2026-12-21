package pl.gg.crm.dto.task;

/** Jeden z pracowników przypisanych do zadania - tyle, ile potrzeba do listy i linku do jego zadań. */
public record TaskEmployeeDTO(Integer id, String firstName, String lastName) {
}
