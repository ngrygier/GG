package pl.gg.crm.entity;

import org.junit.jupiter.api.Test;
import pl.gg.crm.enums.TaskStatus;

import java.time.Instant;
import java.util.List;
import java.util.Set;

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

    @Test
    void newTaskHasNoAssignees() {
        assertThat(new Task().getAssignees()).isEmpty();
    }

    @Test
    void replacingAssigneesSetsWholeNewSet() {
        Employee first = employee(1);
        Employee second = employee(2);
        Employee third = employee(3);
        Task task = new Task();
        task.replaceAssignees(List.of(first, second));
        Set<Employee> assignees = task.getAssignees();

        task.replaceAssignees(List.of(second, third));

        assertThat(task.getAssignees()).containsExactlyInAnyOrder(second, third);
        // ta sama kolekcja - Hibernate śledzi zmiany w zarządzanym zbiorze zamiast podmieniać go w całości
        assertThat(task.getAssignees()).isSameAs(assignees);
    }

    @Test
    void assigneesAreRequired() {
        Task task = new Task();

        assertThatThrownBy(() -> task.replaceAssignees(null)).isInstanceOf(NullPointerException.class);
    }

    private static Employee employee(int id) {
        Employee employee = new Employee();
        employee.setId(id);
        return employee;
    }
}
