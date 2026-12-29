import { useLocation, useNavigate, useParams } from 'react-router';
import { projectPath } from '@/app/paths';
import { BackLink } from '@/components/ui/BackLink';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/components/ui/useToast';
import { parseEntityId } from '@/utils/entityId';
import { ProjectDetailState } from '../components/ProjectDetailState';
import { ProjectForm } from '../components/ProjectForm';
import { useProject, useUpdateProject } from '../hooks/useProjects';
import { getListBackTarget, isFromDetails, type ProjectsNavigationState } from '../navigation';
import {
  toFormValues,
  toProjectRequest,
  toSubmitFailure,
  type ProjectFormValues,
} from '../projectForm';
import type { Project } from '../types';
import styles from './ProjectPage.module.scss';

/** Edycja projektu (`PUT /api/projects/{id}` - pełny stan projektu). Wymaga `PROJECT_UPDATE` (trasa). */
export function ProjectEditPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const showToast = useToast();

  const projectId = parseEntityId(id);
  const backTo = getListBackTarget(location.state);
  const detailsState: ProjectsNavigationState = { from: backTo };
  const projectQuery = useProject(projectId);
  const updateProject = useUpdateProject();
  const project = projectQuery.data;

  /** Krok wstecz, jeśli edycję otwarto ze szczegółów (bez dublowania wpisów w historii). */
  const returnToDetails = (targetId: number) => {
    if (isFromDetails(location.state)) {
      navigate(-1);
    } else {
      navigate(projectPath(targetId), { replace: true, state: detailsState });
    }
  };

  const save = async (current: Project, values: ProjectFormValues) => {
    try {
      await updateProject.mutateAsync({ id: current.id, request: toProjectRequest(values) });
      showToast('Projekt został zapisany.');
      returnToDetails(current.id);
      return undefined;
    } catch (error) {
      return toSubmitFailure(error);
    }
  };

  return (
    <Card grow className={styles.card}>
      {projectId !== null && (
        <BackLink to={projectPath(projectId)} state={detailsState}>
          Powrót do projektu
        </BackLink>
      )}
      {project ? (
        <>
          <h1 className={styles.title}>Edycja projektu</h1>
          <ProjectForm
            key={project.id}
            project={project}
            initialValues={toFormValues(project)}
            onSubmit={(values) => save(project, values)}
            onCancel={() => returnToDetails(project.id)}
          />
        </>
      ) : (
        <ProjectDetailState
          isInvalidId={projectId === null}
          error={projectQuery.error}
          onRetry={() => void projectQuery.refetch()}
        />
      )}
    </Card>
  );
}
