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
    void workersSeeAndCompleteOnlyOwnTasksAndReadAnnouncements() {
        for (EmployeeRole role : new EmployeeRole[]{EmployeeRole.OFFICE_WORKER, EmployeeRole.PRODUCTION_WORKER}) {
            assertThat(role.getPermissions())
                    .as(role.name())
                    .contains(Permission.TASK_READ, Permission.TASK_COMPLETE, Permission.ANNOUNCEMENT_READ)
                    .doesNotContain(Permission.TASK_VIEW_ALL, Permission.TASK_CREATE, Permission.TASK_UPDATE,
                            Permission.TASK_DELETE, Permission.ANNOUNCEMENT_CREATE, Permission.ANNOUNCEMENT_UPDATE,
                            Permission.ANNOUNCEMENT_DELETE);
        }
    }

    @Test
    void officeWorkerEditsContractsButOnlyOwnerDeletesThem() {
        assertThat(EmployeeRole.OWNER.getPermissions()).contains(Permission.CONTRACT_DELETE);
        assertThat(EmployeeRole.OFFICE_WORKER.getPermissions())
                .contains(Permission.CONTRACT_CREATE, Permission.CONTRACT_UPDATE)
                .doesNotContain(Permission.CONTRACT_DELETE);
    }
}
