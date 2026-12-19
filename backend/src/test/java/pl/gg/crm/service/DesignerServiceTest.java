package pl.gg.crm.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import pl.gg.crm.dto.designer.DesignerCreateRequestDTO;
import pl.gg.crm.dto.designer.DesignerResponseDTO;
import pl.gg.crm.dto.designer.DesignerUpdateRequestDTO;
import pl.gg.crm.entity.Designer;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.mapper.DesignerMapper;
import pl.gg.crm.repository.DesignerRepository;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class DesignerServiceTest {

    @Mock
    private DesignerRepository designerRepository;

    private DesignerService service() {
        return new DesignerService(designerRepository, new DesignerMapper());
    }

    // ---------- CRUD ----------

    @Test
    void createNormalizesAndSavesDesigner() {
        given(designerRepository.save(any())).willAnswer(invocation -> {
            Designer designer = invocation.getArgument(0);
            designer.setId(3);
            return designer;
        });

        DesignerResponseDTO response = service().create(
                new DesignerCreateRequestDTO("  Anna ", " Nowak  ", " Studio AN ", "+48 600-123 456",
                        " Anna.Nowak@Example.com ", " Poleca nas od lat "));

        ArgumentCaptor<Designer> saved = ArgumentCaptor.forClass(Designer.class);
        verify(designerRepository).save(saved.capture());
        assertThat(saved.getValue().getFirstName()).isEqualTo("Anna");
        assertThat(saved.getValue().getLastName()).isEqualTo("Nowak");
        assertThat(saved.getValue().getPhoneNumber()).isEqualTo("+48600123456");
        assertThat(saved.getValue().getEmail()).isEqualTo("anna.nowak@example.com");
        assertThat(response).isEqualTo(
                new DesignerResponseDTO(3, "Anna", "Nowak", "Studio AN", "Studio AN", "+48600123456", "anna.nowak@example.com",
                        "Poleca nas od lat"));
    }

    @Test
    void getByIdReturnsDesigner() {
        given(designerRepository.findById(3)).willReturn(Optional.of(designer(3)));

        assertThat(service().getById(3).id()).isEqualTo(3);
    }

    @Test
    void getByIdThrowsNotFoundForMissingDesigner() {
        given(designerRepository.findById(5)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().getById(5))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Designer with id 5 not found");
    }

    @Test
    void getAllReturnsDesignersInGivenOrder() {
        given(designerRepository.findAll(Sort.by("id")))
                .willReturn(List.of(designer(1), designer(2)));

        assertThat(service().getAll(Sort.by("id"))).extracting(DesignerResponseDTO::id).containsExactly(1, 2);
    }

    @Test
    void updateReplacesAllFields() {
        Designer existing = designer(3);
        given(designerRepository.findById(3)).willReturn(Optional.of(existing));

        DesignerResponseDTO response = service().update(3,
                new DesignerUpdateRequestDTO("Ewa", "Kowalska", null, "500 100 200", "EWA@example.com", null));

        assertThat(existing.getFirstName()).isEqualTo("Ewa");
        assertThat(existing.getPhoneNumber()).isEqualTo("500100200");
        assertThat(response).isEqualTo(new DesignerResponseDTO(3, "Ewa", "Kowalska", null, "Ewa Kowalska", "500100200", "ewa@example.com", null));
    }

    @Test
    void updateToCompanyOnlyStoresBlankFieldsAsNull() {
        Designer existing = designer(3);
        existing.setNote("stara notatka");
        given(designerRepository.findById(3)).willReturn(Optional.of(existing));

        DesignerResponseDTO response = service().update(3,
                new DesignerUpdateRequestDTO("  ", null, "Studio AN", "500100200", "biuro@example.com", " "));

        assertThat(existing.getFirstName()).isNull();
        assertThat(existing.getNote()).isNull();
        assertThat(response).isEqualTo(
                new DesignerResponseDTO(3, null, null, "Studio AN", "Studio AN", "500100200", "biuro@example.com", null));
    }

    @Test
    void updateFromCompanyToPersonClearsCompanyName() {
        for (String companyName : new String[]{null, "", " "}) {
            Designer existing = designer(3);
            existing.setFirstName(null);
            existing.setLastName(null);
            existing.setCompanyName("Studio AN");
            given(designerRepository.findById(3)).willReturn(Optional.of(existing));

            DesignerResponseDTO response = service().update(3, new DesignerUpdateRequestDTO(
                    "Ewa", "Kowalska", companyName, "500100200", "ewa@example.com", null));

            assertThat(existing.getCompanyName()).isNull();
            assertThat(response.displayName()).isEqualTo("Ewa Kowalska");
        }
    }

    @Test
    void updateThrowsNotFoundForMissingDesigner() {
        given(designerRepository.findById(5)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().update(5,
                new DesignerUpdateRequestDTO("Ewa", "Kowalska", null, "500100200", "ewa@example.com", null)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void deleteRemovesDesignerWithoutCommissions() {
        Designer existing = designer(3);
        given(designerRepository.findById(3)).willReturn(Optional.of(existing));
        given(designerRepository.hasCommissions(3)).willReturn(false);

        service().delete(3);

        verify(designerRepository).delete(existing);
        verify(designerRepository).flush();
    }

    @Test
    void deleteRejectsDesignerWithCommissions() {
        given(designerRepository.findById(3)).willReturn(Optional.of(designer(3)));
        given(designerRepository.hasCommissions(3)).willReturn(true);

        assertThatThrownBy(() -> service().delete(3))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("Designer 3 cannot be deleted because it has related designer commissions");
        verify(designerRepository, never()).delete(any());
    }

    @Test
    void deleteThrowsNotFoundForMissingDesigner() {
        given(designerRepository.findById(5)).willReturn(Optional.empty());

        assertThatThrownBy(() -> service().delete(5)).isInstanceOf(ResourceNotFoundException.class);
        verify(designerRepository, never()).delete(any());
    }

    // ---------- Wyszukiwanie ----------

    @Test
    void searchMethodsPassTrimmedValuesToRepository() {
        given(designerRepository.findByFirstNameContainingIgnoreCase("an", DesignerService.DEFAULT_SORT)).willReturn(List.of(designer(1)));
        given(designerRepository.findByLastNameContainingIgnoreCase("now", DesignerService.DEFAULT_SORT)).willReturn(List.of(designer(2)));
        given(designerRepository.findByFirstNameContainingIgnoreCaseAndLastNameContainingIgnoreCase(
                "an", "now", DesignerService.DEFAULT_SORT))
                .willReturn(List.of(designer(3)));
        given(designerRepository.findByEmailContainingIgnoreCase("example", DesignerService.DEFAULT_SORT)).willReturn(List.of(designer(4)));
        given(designerRepository.search("nowak", DesignerService.DEFAULT_SORT)).willReturn(List.of(designer(5)));

        assertThat(service().searchByFirstName(" an ")).extracting(DesignerResponseDTO::id).containsExactly(1);
        assertThat(service().searchByLastName("now")).extracting(DesignerResponseDTO::id).containsExactly(2);
        assertThat(service().searchByFullName("an", " now")).extracting(DesignerResponseDTO::id).containsExactly(3);
        assertThat(service().searchByEmail("example ")).extracting(DesignerResponseDTO::id).containsExactly(4);
        assertThat(service().search("  nowak", DesignerService.DEFAULT_SORT)).extracting(DesignerResponseDTO::id).containsExactly(5);
    }

    @Test
    void phoneSearchUsesNormalizedFragment() {
        given(designerRepository.findByPhoneNumberContaining("600123", DesignerService.DEFAULT_SORT)).willReturn(List.of(designer(1)));

        assertThat(service().searchByPhoneNumber("600 12-3")).extracting(DesignerResponseDTO::id).containsExactly(1);
    }

    @Test
    void searchRejectsBlankInputWithoutQueryingDatabase() {
        assertThatThrownBy(() -> service().searchByFirstName("  ")).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> service().searchByLastName(null)).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> service().searchByFullName("Anna", "")).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> service().searchByEmail("")).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> service().searchByPhoneNumber("abc")).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> service().search(" ", DesignerService.DEFAULT_SORT)).isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> service().findByCommissionStatus(null)).isInstanceOf(InvalidRequestException.class);
        verifyNoInteractions(designerRepository);
    }

    // ---------- Filtrowanie ----------

    @Test
    void filterTurnsBlankParametersIntoNullAndNormalizesPhone() {
        given(designerRepository.filter("Anna", null, "Studio", null, "600123", Sort.by("id"))).willReturn(List.of(designer(1)));

        assertThat(service().filter(" Anna ", "  ", " Studio ", null, "600-123", Sort.by("id")))
                .extracting(DesignerResponseDTO::id).containsExactly(1);
    }

    @Test
    void filterWithoutCriteriaPassesOnlyNulls() {
        given(designerRepository.filter(null, null, null, null, null, DesignerService.DEFAULT_SORT)).willReturn(List.of());

        assertThat(service().filter(null, "", " ", "\u2003", null, DesignerService.DEFAULT_SORT)).isEmpty();
    }

    @Test
    void filtersByCommissionClientAndStatus() {
        given(designerRepository.findByCommissionClientId(7, DesignerService.DEFAULT_SORT)).willReturn(List.of(designer(1)));
        given(designerRepository.findByCommissionStatus("PAID", DesignerService.DEFAULT_SORT)).willReturn(List.of(designer(2)));

        assertThat(service().findByCommissionClient(7)).extracting(DesignerResponseDTO::id).containsExactly(1);
        assertThat(service().findByCommissionStatus(" PAID ")).extracting(DesignerResponseDTO::id).containsExactly(2);
    }

    private static Designer designer(int id) {
        Designer designer = new Designer();
        designer.setId(id);
        designer.setFirstName("Anna");
        designer.setLastName("Nowak");
        designer.setPhoneNumber("600123456");
        designer.setEmail("anna@example.com");
        return designer;
    }
}
