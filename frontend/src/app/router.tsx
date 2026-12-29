import { createBrowserRouter, Outlet } from 'react-router';
import { Permissions } from '@/auth/permissions';
import { RequireAuth } from '@/auth/RequireAuth';
import { RequirePermission } from '@/auth/RequirePermission';
import { AppLayout } from '@/components/layout/AppLayout';
import { PLACEHOLDER_NAV } from '@/components/layout/navigation';
import { ChangePasswordPage } from '@/features/account/pages/ChangePasswordPage';
import { SettingsPage } from '@/features/account/pages/SettingsPage';
import { ClientCreatePage } from '@/features/clients/pages/ClientCreatePage';
import { ClientEditPage } from '@/features/clients/pages/ClientEditPage';
import { ClientProfilePage } from '@/features/clients/pages/ClientProfilePage';
import { ClientsListPage } from '@/features/clients/pages/ClientsListPage';
import { ContractDetailsPage } from '@/features/contracts/pages/ContractDetailsPage';
import { ContractEditPage } from '@/features/contracts/pages/ContractEditPage';
import { ContractsListPage } from '@/features/contracts/pages/ContractsListPage';
import { DesignerCreatePage } from '@/features/designers/pages/DesignerCreatePage';
import { DesignerEditPage } from '@/features/designers/pages/DesignerEditPage';
import { DesignerProfilePage } from '@/features/designers/pages/DesignerProfilePage';
import { DesignersListPage } from '@/features/designers/pages/DesignersListPage';
import { EmployeeCreatePage } from '@/features/employees/pages/EmployeeCreatePage';
import { EmployeeEditPage } from '@/features/employees/pages/EmployeeEditPage';
import { EmployeeProfilePage } from '@/features/employees/pages/EmployeeProfilePage';
import { EmployeesListPage } from '@/features/employees/pages/EmployeesListPage';
import { OfferCreatePage } from '@/features/offers/pages/OfferCreatePage';
import { OfferDetailsPage } from '@/features/offers/pages/OfferDetailsPage';
import { OfferEditPage } from '@/features/offers/pages/OfferEditPage';
import { OffersListPage } from '@/features/offers/pages/OffersListPage';
import { ProjectDetailsPage } from '@/features/projects/pages/ProjectDetailsPage';
import { ProjectEditPage } from '@/features/projects/pages/ProjectEditPage';
import { ProjectsListPage } from '@/features/projects/pages/ProjectsListPage';
import { AnnouncementCreatePage } from '@/features/tasks/pages/AnnouncementCreatePage';
import { AnnouncementEditPage } from '@/features/tasks/pages/AnnouncementEditPage';
import { AnnouncementsListPage } from '@/features/tasks/pages/AnnouncementsListPage';
import { MyTaskCreatePage } from '@/features/tasks/pages/MyTaskCreatePage';
import { MyTasksListPage } from '@/features/tasks/pages/MyTasksListPage';
import { TaskCreatePage } from '@/features/tasks/pages/TaskCreatePage';
import { TaskDetailsPage } from '@/features/tasks/pages/TaskDetailsPage';
import { TaskEditPage } from '@/features/tasks/pages/TaskEditPage';
import { TasksListPage } from '@/features/tasks/pages/TasksListPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { RouteErrorPage } from '@/pages/RouteErrorPage';
import { paths } from './paths';

export const router = createBrowserRouter([
  {
    path: paths.login,
    element: <LoginPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: paths.changePassword,
    element: (
      <RequireAuth>
        <ChangePasswordPage />
      </RequireAuth>
    ),
    errorElement: <RouteErrorPage />,
  },
  {
    path: paths.home,
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      {
        path: paths.clients,
        element: (
          <RequirePermission permission={Permissions.CLIENT_READ}>
            <Outlet />
          </RequirePermission>
        ),
        children: [
          { index: true, element: <ClientsListPage /> },
          {
            path: paths.clientNew,
            element: (
              <RequirePermission permission={Permissions.CLIENT_CREATE}>
                <ClientCreatePage />
              </RequirePermission>
            ),
          },
          { path: paths.clientDetails, element: <ClientProfilePage /> },
          {
            path: paths.clientEdit,
            element: (
              <RequirePermission permission={Permissions.CLIENT_UPDATE}>
                <ClientEditPage />
              </RequirePermission>
            ),
          },
        ],
      },
      {
        path: paths.designers,
        element: (
          <RequirePermission permission={Permissions.DESIGNER_READ}>
            <Outlet />
          </RequirePermission>
        ),
        children: [
          { index: true, element: <DesignersListPage /> },
          {
            path: paths.designerNew,
            element: (
              <RequirePermission permission={Permissions.DESIGNER_CREATE}>
                <DesignerCreatePage />
              </RequirePermission>
            ),
          },
          { path: paths.designerDetails, element: <DesignerProfilePage /> },
          {
            path: paths.designerEdit,
            element: (
              <RequirePermission permission={Permissions.DESIGNER_UPDATE}>
                <DesignerEditPage />
              </RequirePermission>
            ),
          },
        ],
      },
      {
        path: paths.offers,
        element: (
          <RequirePermission permission={Permissions.OFFER_READ}>
            <Outlet />
          </RequirePermission>
        ),
        children: [
          { index: true, element: <OffersListPage /> },
          {
            path: paths.offerNew,
            element: (
              <RequirePermission permission={Permissions.OFFER_CREATE}>
                <OfferCreatePage />
              </RequirePermission>
            ),
          },
          { path: paths.offerDetails, element: <OfferDetailsPage /> },
          {
            path: paths.offerEdit,
            element: (
              <RequirePermission permission={Permissions.OFFER_UPDATE}>
                <OfferEditPage />
              </RequirePermission>
            ),
          },
        ],
      },
      {
        // Projekty nie mają strony tworzenia - backend nie udostępnia jeszcze `POST /api/projects`.
        path: paths.projects,
        element: (
          <RequirePermission permission={Permissions.PROJECT_READ}>
            <Outlet />
          </RequirePermission>
        ),
        children: [
          { index: true, element: <ProjectsListPage /> },
          { path: paths.projectDetails, element: <ProjectDetailsPage /> },
          {
            path: paths.projectEdit,
            element: (
              <RequirePermission permission={Permissions.PROJECT_UPDATE}>
                <ProjectEditPage />
              </RequirePermission>
            ),
          },
        ],
      },
      {
        // Umowy powstają wyłącznie z zaakceptowanych ofert (szczegóły oferty) - moduł nie ma strony tworzenia.
        path: paths.contracts,
        element: (
          <RequirePermission permission={Permissions.CONTRACT_READ}>
            <Outlet />
          </RequirePermission>
        ),
        children: [
          { index: true, element: <ContractsListPage /> },
          { path: paths.contractDetails, element: <ContractDetailsPage /> },
          {
            path: paths.contractEdit,
            element: (
              <RequirePermission permission={Permissions.CONTRACT_UPDATE}>
                <ContractEditPage />
              </RequirePermission>
            ),
          },
        ],
      },
      {
        path: paths.employees,
        element: (
          <RequirePermission permission={Permissions.EMPLOYEE_READ}>
            <Outlet />
          </RequirePermission>
        ),
        children: [
          { index: true, element: <EmployeesListPage /> },
          {
            path: paths.employeeNew,
            element: (
              <RequirePermission permission={Permissions.EMPLOYEE_CREATE}>
                <EmployeeCreatePage />
              </RequirePermission>
            ),
          },
          { path: paths.employeeDetails, element: <EmployeeProfilePage /> },
          {
            path: paths.employeeEdit,
            element: (
              <RequirePermission permission={Permissions.EMPLOYEE_UPDATE}>
                <EmployeeEditPage />
              </RequirePermission>
            ),
          },
        ],
      },
      {
        path: paths.tasks,
        element: (
          <RequirePermission permission={Permissions.TASK_READ}>
            <Outlet />
          </RequirePermission>
        ),
        children: [
          { index: true, element: <TasksListPage /> },
          {
            path: paths.taskNew,
            element: (
              <RequirePermission permission={Permissions.TASK_CREATE}>
                <TaskCreatePage />
              </RequirePermission>
            ),
          },
          { path: paths.taskDetails, element: <TaskDetailsPage /> },
          {
            path: paths.taskEdit,
            element: (
              <RequirePermission permission={Permissions.TASK_UPDATE}>
                <TaskEditPage />
              </RequirePermission>
            ),
          },
        ],
      },
      {
        // Dostęp na poziomie trasy - pozycja w menu jest ukryta z tego samego powodu, ale bezpośredni adres
        // też musi być zablokowany (PRODUCTION_WORKER nie ma TASK_CREATE_OWN).
        path: paths.myTasks,
        element: (
          <RequirePermission permission={Permissions.TASK_CREATE_OWN}>
            <Outlet />
          </RequirePermission>
        ),
        children: [
          { index: true, element: <MyTasksListPage /> },
          { path: paths.myTaskNew, element: <MyTaskCreatePage /> },
          { path: paths.myTaskDetails, element: <TaskDetailsPage ownTasks /> },
        ],
      },
      {
        path: paths.announcements,
        element: (
          <RequirePermission permission={Permissions.ANNOUNCEMENT_READ}>
            <Outlet />
          </RequirePermission>
        ),
        children: [
          { index: true, element: <AnnouncementsListPage /> },
          {
            path: paths.announcementNew,
            element: (
              <RequirePermission permission={Permissions.ANNOUNCEMENT_CREATE}>
                <AnnouncementCreatePage />
              </RequirePermission>
            ),
          },
          {
            path: paths.announcementEdit,
            element: (
              <RequirePermission permission={Permissions.ANNOUNCEMENT_UPDATE}>
                <AnnouncementEditPage />
              </RequirePermission>
            ),
          },
        ],
      },
      { path: paths.settings, element: <SettingsPage /> },
      ...PLACEHOLDER_NAV.map((item) => ({
        path: item.to,
        element: item.permission ? (
          <RequirePermission permission={item.permission}>
            <PlaceholderPage title={item.label} />
          </RequirePermission>
        ) : (
          <PlaceholderPage title={item.label} />
        ),
      })),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
