package pl.gg.crm.dto.task;

/** Liczba zadań: wszystkich, do zrobienia (TODO) i zakończonych (DONE). */
public record TaskSummaryResponseDTO(long total, long todo, long done) {
}
