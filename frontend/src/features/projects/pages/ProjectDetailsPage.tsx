import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { isApiError } from '@/api/ApiError';
import { projectEditPath } from '@/app/paths';
import { hasPermission, Permissions } from '@/auth/permissions';
import { useAuth } from '@/auth/useAuth';
import { PageActions } from '@/components/layout/PageActions';
import { BackLink } from '@/components/ui/BackLink';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { parseEntityId } from '@/utils/entityId';
import { DeadlineInfo } from '../components/DeadlineInfo';
import { ProjectChat } from '../components/ProjectChat';
import { ProjectDetailState } from '../components/ProjectDetailState';
import { ProjectDetailTabs } from '../components/ProjectDetailTabs';
import { ProjectStatusAction } from '../components/ProjectStatusAction';
import { ProjectStatusBadge } from '../components/ProjectStatusBadge';
import { ProjectSummary } from '../components/ProjectSummary';
import { ProjectTasks } from '../components/ProjectTasks';
import { useProject } from '../hooks/useProjects';
import {
  getListBackTarget,
  panelId,
  parseProjectTab,
  tabId,
  type ProjectTab,
  type ProjectsNavigationState,
} from '../navigation';
import type { Project } from '../types';
import styles from './ProjectPage.module.scss';

function TabPanel({ tab, project }: { tab: ProjectTab; project: Project }) {
  return (
    <div id={panelId(tab)} role="tabpanel" aria-labelledby={tabId(tab)} className={styles.panel}>
      {tab === 'summary' && <ProjectSummary project={project} />}
      {tab === 'tasks' && <ProjectTasks projectId={project.id} />}
      {tab === 'chat' && <ProjectChat projectId={project.id} />}
    </div>
  );
}

/**
 * Szczegóły projektu (`GET /api/projects/{id}`): nagłówek z nazwą, statusem i terminem oraz zakładki
 * Podsumowanie, Zadania i Czat (wybrana zakładka jest w adresie). Zmiana statusu tutaj, edycja na osobnej
 * stronie - obie tylko z `PROJECT_UPDATE`.
 */
export function ProjectDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { session } = useAuth();
  const canEdit = hasPermission(session, Permissions.PROJECT_UPDATE);

  const projectId = parseEntityId(id);
  const backTo = getListBackTarget(location.state);
  const tab = parseProjectTab(searchParams);
  const projectQuery = useProject(projectId);
  // Po odświeżeniu projekt mógł zniknąć (404) - nie pokazujemy wtedy danych z cache.
  const isGone = isApiError(projectQuery.error) && projectQuery.error.isNotFound;
  const project = isGone ? undefined : projectQuery.data;

  const changeTab = (next: ProjectTab) => {
    const params = new URLSearchParams(searchParams);
    if (next === 'summary') {
      params.delete('tab');
    } else {
      params.set('tab', next);
    }
    // Stan nawigacji (adres listy) zostaje, żeby "Powrót do listy" działał po zmianie zakładki.
    setSearchParams(params, { replace: true, state: location.state });
  };

  const openEdit = () => {
    if (project) {
      const state: ProjectsNavigationState = { from: backTo, fromDetails: true };
      navigate(projectEditPath(project.id), { state });
    }
  };

  return (
    <>
      {canEdit && (
        <PageActions>
          {project && (
            <ProjectStatusAction project={project} onGone={() => void projectQuery.refetch()} />
          )}
          <Button variant="ghost" disabled={!project} onClick={openEdit}>
            Edytuj projekt
          </Button>
        </PageActions>
      )}

      <Card grow className={styles.card}>
        <BackLink to={backTo}>Powrót do listy projektów</BackLink>
        {project ? (
          <>
            <header className={styles.header}>
              <div className={styles.headingRow}>
                <h1 className={styles.name}>{project.projectName}</h1>
                <ProjectStatusBadge status={project.status} className={styles.status} />
              </div>
              <div className={styles.metaRow}>
                <span className={styles.meta}>Projekt nr {project.id}</span>
                <DeadlineInfo project={project} />
              </div>
            </header>
            <ProjectDetailTabs value={tab} onChange={changeTab} />
            <TabPanel tab={tab} project={project} />
          </>
        ) : (
          <ProjectDetailState
            isInvalidId={projectId === null}
            error={projectQuery.error}
            onRetry={() => void projectQuery.refetch()}
          />
        )}
      </Card>
    </>
  );
}
