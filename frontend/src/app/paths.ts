/**
 * Ścieżki aplikacji (SPA) w jednym miejscu - linki i router korzystają z tych stałych.
 *
 * WAŻNE: ścieżki SPA nie mogą zaczynać się od `/api/` ani `/auth/` - te prefiksy należą do backendu
 * (proxy Vite, a docelowo reverse proxy). Stąd strona logowania to `/login`, a nie `/auth/login`.
 */
export const paths = {
  home: '/',
  login: '/login',
  /** Obowiązkowa zmiana hasła tymczasowego (poza layoutem CRM). */
  changePassword: '/change-password',
  clients: '/clients',
  clientNew: '/clients/new',
  clientDetails: '/clients/:id',
  clientEdit: '/clients/:id/edit',
  designers: '/designers',
  designerNew: '/designers/new',
  designerDetails: '/designers/:id',
  designerEdit: '/designers/:id/edit',
  offers: '/offers',
  offerNew: '/offers/new',
  offerDetails: '/offers/:id',
  offerEdit: '/offers/:id/edit',
  projects: '/projects',
  projectDetails: '/projects/:id',
  projectEdit: '/projects/:id/edit',
  contracts: '/contracts',
  contractDetails: '/contracts/:id',
  contractEdit: '/contracts/:id/edit',
  calendar: '/calendar',
  employees: '/employees',
  employeeNew: '/employees/new',
  employeeDetails: '/employees/:id',
  employeeEdit: '/employees/:id/edit',
  tasks: '/tasks',
  taskNew: '/tasks/new',
  taskDetails: '/tasks/:id',
  taskEdit: '/tasks/:id/edit',
  myTasks: '/my-tasks',
  myTaskNew: '/my-tasks/new',
  myTaskDetails: '/my-tasks/:id',
  announcements: '/tasks/announcements',
  announcementNew: '/tasks/announcements/new',
  announcementEdit: '/tasks/announcements/:id/edit',
  settings: '/settings',
} as const;

export function clientPath(id: number): string {
  return `${paths.clients}/${id}`;
}

export function clientEditPath(id: number): string {
  return `${clientPath(id)}/edit`;
}

export function taskPath(id: number): string {
  return `${paths.tasks}/${id}`;
}

export function taskEditPath(id: number): string {
  return `${taskPath(id)}/edit`;
}

export function myTaskPath(id: number): string {
  return `${paths.myTasks}/${id}`;
}

export function announcementEditPath(id: number): string {
  return paths.announcementEdit.replace(':id', String(id));
}

export function designerPath(id: number): string {
  return `${paths.designers}/${id}`;
}

export function designerEditPath(id: number): string {
  return `${designerPath(id)}/edit`;
}

export function offerPath(id: number): string {
  return `${paths.offers}/${id}`;
}

export function offerEditPath(id: number): string {
  return `${offerPath(id)}/edit`;
}

export function projectPath(id: number): string {
  return `${paths.projects}/${id}`;
}

export function projectEditPath(id: number): string {
  return `${projectPath(id)}/edit`;
}

export function contractPath(id: number): string {
  return `${paths.contracts}/${id}`;
}

export function contractEditPath(id: number): string {
  return `${contractPath(id)}/edit`;
}

export function employeePath(id: number): string {
  return `${paths.employees}/${id}`;
}

export function employeeEditPath(id: number): string {
  return `${employeePath(id)}/edit`;
}

const REDIRECT_PARAM = 'redirect';

/** Adres strony logowania z zapamiętanym miejscem powrotu (np. `/login?redirect=%2Fclients`). */
export function loginPath(returnTo?: string): string {
  if (!returnTo || returnTo === paths.home) {
    return paths.login;
  }
  return `${paths.login}?${new URLSearchParams({ [REDIRECT_PARAM]: returnTo }).toString()}`;
}

/** Adres obowiązkowej zmiany hasła z zapamiętanym miejscem powrotu (jak {@link loginPath}). */
export function changePasswordPath(returnTo?: string): string {
  if (!returnTo || returnTo === paths.home) {
    return paths.changePassword;
  }
  return `${paths.changePassword}?${new URLSearchParams({ [REDIRECT_PARAM]: returnTo }).toString()}`;
}

/**
 * Miejsce powrotu po zalogowaniu. Akceptuje wyłącznie ścieżki wewnętrzne aplikacji, żeby parametr `redirect`
 * nie mógł przekierować użytkownika na obcą stronę (`//evil.example`, `https://...`).
 */
export function getSafeRedirect(searchParams: URLSearchParams): string {
  const target = searchParams.get(REDIRECT_PARAM);
  if (
    !target ||
    !target.startsWith('/') ||
    target.startsWith('//') ||
    target.startsWith('/\\') ||
    target.startsWith(paths.login) ||
    target.startsWith(paths.changePassword)
  ) {
    return paths.home;
  }
  return target;
}
