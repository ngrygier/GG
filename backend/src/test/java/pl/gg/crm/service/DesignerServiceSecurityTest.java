package pl.gg.crm.service;

import jakarta.validation.ConstraintViolationException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;
import org.springframework.validation.beanvalidation.MethodValidationPostProcessor;
import pl.gg.crm.dto.designer.DesignerCreateRequestDTO;
import pl.gg.crm.dto.designer.DesignerUpdateRequestDTO;
import pl.gg.crm.enums.EmployeeRole;
import pl.gg.crm.enums.Permission;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.mapper.DesignerMapper;
import pl.gg.crm.repository.DesignerRepository;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;

/**
 * Uprawnienia na metodach {@link DesignerService} ({@code DESIGNER_READ/CREATE/UPDATE/DELETE}), ich przypisanie
 * do ról oraz walidacja argumentów przy wywołaniu z innego modułu.
 */
@SpringJUnitConfig(DesignerServiceSecurityTest.Config.class)
class DesignerServiceSecurityTest {

    @Configuration
    @EnableMethodSecurity
    @Import({DesignerService.class, DesignerMapper.class})
    static class Config {

        @Bean
        static LocalValidatorFactoryBean validator() {
            return new LocalValidatorFactoryBean();
        }

        @Bean
        static MethodValidationPostProcessor methodValidationPostProcessor() {
            return new MethodValidationPostProcessor();
        }
    }

    @Autowired
    private DesignerService designerService;

    @MockitoBean
    private DesignerRepository designerRepository;

    @Test
    @WithMockUser(authorities = "DESIGNER_READ")
    void readPermissionAllowsReadingOnly() {
        given(designerRepository.findAll(any(Sort.class))).willReturn(List.of());
        given(designerRepository.search("x", DesignerService.DEFAULT_SORT)).willReturn(List.of());
        given(designerRepository.filter(null, null, null, null, null, DesignerService.DEFAULT_SORT)).willReturn(List.of());

        assertThatCode(() -> designerService.getAll(DesignerService.DEFAULT_SORT)).doesNotThrowAnyException();
        assertThatCode(() -> designerService.search("x", DesignerService.DEFAULT_SORT)).doesNotThrowAnyException();
        assertThatCode(() -> designerService.filter(null, null, null, null, null, DesignerService.DEFAULT_SORT)).doesNotThrowAnyException();
        assertThatThrownBy(() -> designerService.create(create())).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> designerService.update(1, update())).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> designerService.delete(1)).isInstanceOf(AccessDeniedException.class);
    }

    @Test
    @WithMockUser(authorities = {"PROJECT_READ", "TASK_READ", "TASK_UPDATE"})
    void productionWorkerPermissionsDoNotGrantDesignerAccess() {
        assertThatThrownBy(() -> designerService.getById(1)).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> designerService.searchByLastName("x")).isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> designerService.findByCommissionClient(1)).isInstanceOf(AccessDeniedException.class);
        verifyNoInteractions(designerRepository);
    }

    @Test
    @WithMockUser(roles = "OWNER")
    void roleWithoutPermissionIsDenied() {
        assertThatThrownBy(() -> designerService.getById(1)).isInstanceOf(AccessDeniedException.class);
    }

    @Test
    @WithMockUser(authorities = "DESIGNER_CREATE")
    void createPermissionAllowsCreate() {
        given(designerRepository.save(any())).willAnswer(invocation -> invocation.getArgument(0));

        assertThatCode(() -> designerService.create(create())).doesNotThrowAnyException();
    }

    @Test
    @WithMockUser(authorities = "DESIGNER_UPDATE")
    void updatePermissionAllowsUpdate() {
        given(designerRepository.findById(1)).willReturn(Optional.empty());

        // Przechodzi przez @PreAuthorize i dochodzi do logiki (404 zamiast 403).
        assertThatThrownBy(() -> designerService.update(1, update())).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    @WithMockUser(authorities = "DESIGNER_DELETE")
    void deletePermissionAllowsDelete() {
        given(designerRepository.findById(1)).willReturn(Optional.empty());

        assertThatThrownBy(() -> designerService.delete(1)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    @WithMockUser(authorities = {"DESIGNER_CREATE", "DESIGNER_UPDATE"})
    void invalidRequestsAreRejectedBeforeTouchingTheDatabase() {
        assertThatThrownBy(() -> designerService.create(null)).isInstanceOf(ConstraintViolationException.class);
        assertThatThrownBy(() -> designerService.create(
                new DesignerCreateRequestDTO("", "Nowak", null, "600123456", "anna@example.com", null)))
                .isInstanceOf(ConstraintViolationException.class);
        assertThatThrownBy(() -> designerService.update(1,
                new DesignerUpdateRequestDTO("Anna", "Nowak", null, "12", "not-an-email", null)))
                .isInstanceOf(ConstraintViolationException.class);
        verifyNoInteractions(designerRepository);
    }

    @Test
    void rolesHaveExpectedDesignerPermissions() {
        assertThat(EmployeeRole.OWNER.getPermissions()).contains(
                Permission.DESIGNER_READ, Permission.DESIGNER_CREATE,
                Permission.DESIGNER_UPDATE, Permission.DESIGNER_DELETE);
        assertThat(EmployeeRole.OFFICE_WORKER.getPermissions())
                .contains(Permission.DESIGNER_READ, Permission.DESIGNER_CREATE, Permission.DESIGNER_UPDATE)
                .doesNotContain(Permission.DESIGNER_DELETE);
        assertThat(EmployeeRole.PRODUCTION_WORKER.getPermissions()).doesNotContain(
                Permission.DESIGNER_READ, Permission.DESIGNER_CREATE,
                Permission.DESIGNER_UPDATE, Permission.DESIGNER_DELETE);
    }

    private static DesignerCreateRequestDTO create() {
        return new DesignerCreateRequestDTO("Anna", "Nowak", null, "600123456", "anna@example.com", null);
    }

    private static DesignerUpdateRequestDTO update() {
        return new DesignerUpdateRequestDTO("Anna", "Nowak", null, "600123456", "anna@example.com", null);
    }
}
