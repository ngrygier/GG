
package pl.gg.crm.enums;

public enum Permission {

    EMPLOYEE_READ,
    EMPLOYEE_CREATE,
    EMPLOYEE_UPDATE,
    EMPLOYEE_DELETE,

    CLIENT_READ,
    CLIENT_CREATE,
    CLIENT_UPDATE,
    CLIENT_DELETE,

    DESIGNER_READ,
    DESIGNER_CREATE,
    DESIGNER_UPDATE,
    DESIGNER_DELETE,

    PROJECT_READ,
    PROJECT_CREATE,
    PROJECT_UPDATE,

    // TASK_READ - własne zadania; TASK_VIEW_ALL - wszystkie zadania; TASK_UPDATE - pełna edycja dowolnego zadania;
    // TASK_COMPLETE - oznaczenie własnego zadania jako zakończonego;
    // TASK_CREATE_OWN - dodanie zadania w "Moich zadaniach", przypisanego automatycznie do siebie
    TASK_READ,
    TASK_VIEW_ALL,
    TASK_CREATE,
    TASK_CREATE_OWN,
    TASK_UPDATE,
    TASK_COMPLETE,
    TASK_DELETE,

    ANNOUNCEMENT_READ,
    ANNOUNCEMENT_CREATE,
    ANNOUNCEMENT_UPDATE,
    ANNOUNCEMENT_DELETE,

    OFFER_READ,
    OFFER_CREATE,
    OFFER_UPDATE,

    CONTRACT_READ,
    CONTRACT_CREATE,
    CONTRACT_UPDATE,
    CONTRACT_DELETE
}
