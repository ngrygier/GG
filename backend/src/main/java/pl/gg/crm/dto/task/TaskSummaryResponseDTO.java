package pl.gg.crm.dto.task;

/** Liczba zadań: wszystkich oraz w każdym statusie (TO_DO, IN_PROGRESS, DONE). */
public record TaskSummaryResponseDTO(long total, long todo, long inProgress, long done) {
}
