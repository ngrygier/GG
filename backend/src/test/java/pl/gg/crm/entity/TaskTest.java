package pl.gg.crm.entity;

import org.junit.jupiter.api.Test;
import pl.gg.crm.enums.TaskStatus;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TaskTest {

    private static final Instant FIRST = Instant.parse("2026-12-05T10:00:00Z");
    private static final Instant LATER = Instant.parse("2026-12-06T10:00:00Z");

    @Test
    void newTaskIsToDo() {
        Task task = new Task();

        assertThat(task.getStatus()).isEqualTo(TaskStatus.TO_DO);
        assertThat(task.getCompletedAt()).isNull();
    }

    @Test
    void startingDoesNotSetCompletionTime() {
        Task task = new Task();

        task.changeStatus(TaskStatus.IN_PROGRESS, FIRST);

        assertThat(task.getStatus()).isEqualTo(TaskStatus.IN_PROGRESS);
        assertThat(task.getCompletedAt()).isNull();
    }

    @Test
    void completingSetsCompletionTime() {
        Task task = new Task();
        task.changeStatus(TaskStatus.IN_PROGRESS, FIRST);

        task.changeStatus(TaskStatus.DONE, LATER);

        assertThat(task.getStatus()).isEqualTo(TaskStatus.DONE);
        assertThat(task.getCompletedAt()).isEqualTo(LATER);
    }

    @Test
    void completingAgainKeepsOriginalCompletionTime() {
        Task task = new Task();
        task.changeStatus(TaskStatus.DONE, FIRST);

        task.changeStatus(TaskStatus.DONE, LATER);

        assertThat(task.getCompletedAt()).isEqualTo(FIRST);
    }

    @Test
    void leavingDoneClearsCompletionTime() {
        Task reopened = new Task();
        reopened.changeStatus(TaskStatus.DONE, FIRST);
        Task backInProgress = new Task();
        backInProgress.changeStatus(TaskStatus.DONE, FIRST);

        reopened.changeStatus(TaskStatus.TO_DO, LATER);
        backInProgress.changeStatus(TaskStatus.IN_PROGRESS, LATER);

        assertThat(reopened.getStatus()).isEqualTo(TaskStatus.TO_DO);
        assertThat(reopened.getCompletedAt()).isNull();
        assertThat(backInProgress.getStatus()).isEqualTo(TaskStatus.IN_PROGRESS);
        assertThat(backInProgress.getCompletedAt()).isNull();
    }

    @Test
    void statusIsRequired() {
        Task task = new Task();

        assertThatThrownBy(() -> task.changeStatus(null, FIRST)).isInstanceOf(NullPointerException.class);
        assertThat(task.getStatus()).isEqualTo(TaskStatus.TO_DO);
    }
}
