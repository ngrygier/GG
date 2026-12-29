
package pl.gg.crm.enums;

import lombok.Getter;

import java.util.Set;

@Getter
public enum EmployeeRole {

    OWNER(Set.of(
            Permission.values()
    )),

    OFFICE_WORKER(Set.of(
            Permission.EMPLOYEE_READ,
            Permission.CLIENT_READ,
            Permission.CLIENT_CREATE,
            Permission.CLIENT_UPDATE,
            Permission.CLIENT_DELETE,
            Permission.DESIGNER_READ,
            Permission.DESIGNER_CREATE,
            Permission.DESIGNER_UPDATE,
            Permission.PROJECT_READ,
            Permission.PROJECT_CREATE,
            Permission.PROJECT_UPDATE,
            Permission.TASK_READ,
            Permission.TASK_CREATE_OWN,
            Permission.TASK_COMPLETE,
            // zadania ze wszystkimi przypisanymi oprócz właściciela; te z właścicielem ukrywa TaskService
            Permission.TASK_VIEW_ALL,
            Permission.TASK_CREATE,
            Permission.TASK_UPDATE,
            Permission.TASK_DELETE,
            Permission.ANNOUNCEMENT_READ,
            Permission.OFFER_READ,
            Permission.OFFER_CREATE,
            Permission.OFFER_UPDATE,
            Permission.CONTRACT_READ,
            Permission.CONTRACT_CREATE,
            Permission.CONTRACT_UPDATE
    )),

    PRODUCTION_WORKER(Set.of(
            Permission.PROJECT_READ,
            Permission.TASK_READ,
            Permission.TASK_COMPLETE,
            Permission.ANNOUNCEMENT_READ
    ));

    private final Set<Permission> permissions;

    EmployeeRole(Set<Permission> permissions) {
        this.permissions = permissions;
    }

}
