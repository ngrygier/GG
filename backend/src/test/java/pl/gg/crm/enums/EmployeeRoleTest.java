package pl.gg.crm.enums;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Macierz uprawnień modułu "Zadania i ogłoszenia". */
class EmployeeRoleTest {

    @Test
    void ownerManagesTasksAndAnnouncements() {
        assertThat(EmployeeRole.OWNER.getPermissions()).contains(
                Permission.TASK_VIEW_ALL, Permission.TASK_CREATE, Permission.TASK_UPDATE, Permission.TASK_DELETE,
                Permission.ANNOUNCEMENT_CREATE, Permission.ANNOUNCEMENT_UPDATE, Permission.ANNOUNCEMENT_DELETE);
    }

    @Test
    void officeWorkerManagesTasksButOnlyReadsAnnouncements() {
        assertThat(EmployeeRole.OFFICE_WORKER.getPermissions())
                .contains(Permission.TASK_READ, Permission.TASK_COMPLETE, Permission.TASK_VIEW_ALL,
                        Permission.TASK_CREATE, Permission.TASK_UPDATE, Permission.TASK_DELETE,
                        Permission.ANNOUNCEMENT_READ)
                .doesNotContain(Permission.ANNOUNCEMENT_CREATE, Permission.ANNOUNCEMENT_UPDATE,
                        Permission.ANNOUNCEMENT_DELETE);
    }

    @Test
    void productionWorkerSeesAndCompletesOnlyOwnTasksAndReadsAnnouncements() {
        assertThat(EmployeeRole.PRODUCTION_WORKER.getPermissions())
                .contains(Permission.TASK_READ, Permission.TASK_COMPLETE, Permission.ANNOUNCEMENT_READ)
                .doesNotContain(Permission.TASK_VIEW_ALL, Permission.TASK_CREATE, Permission.TASK_UPDATE,
                        Permission.TASK_DELETE, Permission.ANNOUNCEMENT_CREATE, Permission.ANNOUNCEMENT_UPDATE,
                        Permission.ANNOUNCEMENT_DELETE);
    }

    @Test
    void ownerAndOfficeWorkerCreateTasksForThemselvesButProductionWorkerDoesNot() {
        assertThat(EmployeeRole.OWNER.getPermissions()).contains(Permission.TASK_CREATE_OWN);
        assertThat(EmployeeRole.OFFICE_WORKER.getPermissions()).contains(Permission.TASK_CREATE_OWN);
        assertThat(EmployeeRole.PRODUCTION_WORKER.getPermissions()).doesNotContain(Permission.TASK_CREATE_OWN);
    }

    @Test
    void officeWorkerEditsContractsButOnlyOwnerDeletesThem() {
        assertThat(EmployeeRole.OWNER.getPermissions()).contains(Permission.CONTRACT_DELETE);
        assertThat(EmployeeRole.OFFICE_WORKER.getPermissions())
                .contains(Permission.CONTRACT_CREATE, Permission.CONTRACT_UPDATE)
                .doesNotContain(Permission.CONTRACT_DELETE);
    }
}
