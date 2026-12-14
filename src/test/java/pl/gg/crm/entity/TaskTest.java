package pl.gg.crm.entity;

import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class TaskTest {

    private static final Instant FIRST = Instant.parse("2026-12-05T10:00:00Z");
    private static final Instant LATER = Instant.parse("2026-12-06T10:00:00Z");

    @Test
    void completingSetsCompletionTime() {
        Task task = new Task();

        task.changeStatus(true, FIRST);

        assertThat(task.getCompleted()).isTrue();
        assertThat(task.getCompletedAt()).isEqualTo(FIRST);
    }

    @Test
    void completingAgainKeepsOriginalCompletionTime() {
        Task task = new Task();
        task.changeStatus(true, FIRST);

        task.changeStatus(true, LATER);

        assertThat(task.getCompletedAt()).isEqualTo(FIRST);
    }

    @Test
    void reopeningClearsCompletionTime() {
        Task task = new Task();
        task.changeStatus(true, FIRST);

        task.changeStatus(false, LATER);

        assertThat(task.getCompleted()).isFalse();
        assertThat(task.getCompletedAt()).isNull();
    }
}
