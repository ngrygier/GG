import { createBrowserRouter, Outlet } from 'react-router';
import { Permissions } from '@/auth/permissions';
import { RequireAuth } from '@/auth/RequireAuth';
import { RequirePermission } from '@/auth/RequirePermission';
import { AppLayout } from '@/components/layout/AppLayout';
import { PLACEHOLDER_NAV } from '@/components/layout/navigation';
import { ClientCreatePage } from '@/features/clients/pages/ClientCreatePage';
import { ClientEditPage } from '@/features/clients/pages/ClientEditPage';
import { ClientProfilePage } from '@/features/clients/pages/ClientProfilePage';
import { ClientsListPage } from '@/features/clients/pages/ClientsListPage';
import { DesignerCreatePage } from '@/features/designers/pages/DesignerCreatePage';
import { DesignerEditPage } from '@/features/designers/pages/DesignerEditPage';
import { DesignerProfilePage } from '@/features/designers/pages/DesignerProfilePage';
import { DesignersListPage } from '@/features/designers/pages/DesignersListPage';
import { EmployeeCreatePage } from '@/features/employees/pages/EmployeeCreatePage';
import { EmployeeEditPage } from '@/features/employees/pages/EmployeeEditPage';
import { EmployeeProfilePage } from '@/features/employees/pages/EmployeeProfilePage';
import { EmployeesListPage } from '@/features/employees/pages/EmployeesListPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { RouteErrorPage } from '@/pages/RouteErrorPage';
import { paths } from './paths';

/**
 * Konfiguracja tras.
 *  - `/login` - publiczna,
 *  - pozostałe - tylko po zalogowaniu (RequireAuth), we wspólnym layoucie CRM,
 *  - moduły z wymaganym uprawnieniem owinięte RequirePermission.
 */
export const router = createBrowserRouter([
  {
    path: paths.login,
    element: <LoginPage />,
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
        path: paths.employees,
        element: (
          <RequirePermission permission={Permissions.EMPLOYEE_READ}>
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
      ...PLACEHOLDER_NAV.map((item) => ({
        path: item.to,
        element: <PlaceholderPage title={item.label} />,
      })),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
