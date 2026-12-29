package pl.gg.crm.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import pl.gg.crm.common.pagination.PageResponse;
import pl.gg.crm.dto.offer.OfferRequestDTO;
import pl.gg.crm.dto.offer.OfferResponseDTO;
import pl.gg.crm.dto.offer.OfferStatusRequestDTO;
import pl.gg.crm.entity.Client;
import pl.gg.crm.entity.Contract;
import pl.gg.crm.entity.Employee;
import pl.gg.crm.entity.Offer;
import pl.gg.crm.enums.OfferStatus;
import pl.gg.crm.exception.BusinessRuleViolationException;
import pl.gg.crm.exception.InvalidRequestException;
import pl.gg.crm.exception.ResourceNotFoundException;
import pl.gg.crm.repository.ClientRepository;
import pl.gg.crm.repository.ContractRepository;
import pl.gg.crm.repository.EmployeeRepository;
import pl.gg.crm.repository.OfferRepository;
import pl.gg.crm.security.user.CurrentUserIdResolver;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OfferServiceTest {

    @Mock
    private OfferRepository offerRepository;

    @Mock
    private ClientRepository clientRepository;

    @Mock
    private EmployeeRepository employeeRepository;

    @Mock
    private ContractRepository contractRepository;

    @Mock
    private CurrentUserIdResolver currentUserIdResolver;

    private final Authentication authentication = mock(Authentication.class);

    private OfferService offerService;

    @BeforeEach
    void setUp() {
        offerService = new OfferService(offerRepository, clientRepository, employeeRepository, contractRepository,
                currentUserIdResolver);
    }

    // ---------- List ----------

    @Test
    @SuppressWarnings("unchecked")
    void returnsPageOfFilteredOffers() {
        Pageable pageable = PageRequest.of(1, 5, OfferService.DEFAULT_SORT);
        when(offerRepository.findAll(any(Specification.class), eq(pageable)))
                .thenReturn(new PageImpl<>(List.of(offer(1, "OF/1")), pageable, 6));

        PageResponse<OfferResponseDTO> result = offerService.filterOffers("kowalski OF/1", 5, OfferStatus.SENT, 7,
                LocalDate.of(2026, 1, 1), LocalDate.of(2026, 6, 30),
                new BigDecimal("100.00"), new BigDecimal("5000.00"), pageable);

        assertThat(result.content()).extracting(OfferResponseDTO::offerNumber).containsExactly("OF/1");
        assertThat(result.page()).isEqualTo(1);
        assertThat(result.totalElements()).isEqualTo(6);
    }

    @Test
    @SuppressWarnings("unchecked")
    void returnsContractIdOnlyForOfferWithContract() {
        Pageable pageable = PageRequest.of(0, 10, OfferService.DEFAULT_SORT);
        Offer withContract = offer(1, "OF/1");
        Contract contract = new Contract();
        contract.setId(12);
        contract.setOffer(withContract);
        when(offerRepository.findAll(any(Specification.class), eq(pageable)))
                .thenReturn(new PageImpl<>(List.of(withContract, offer(2, "OF/2")), pageable, 2));
        when(contractRepository.findByOffer_IdIn(List.of(1, 2))).thenReturn(List.of(contract));

        PageResponse<OfferResponseDTO> result = offerService.filterOffers(null, null, null, null, null, null,
                null, null, pageable);

        assertThat(result.content()).extracting(OfferResponseDTO::contractId).containsExactly(12, null);
    }

    @Test
    @SuppressWarnings("unchecked")
    void returnsAllOffersWhenNoFiltersGiven() {
        Pageable pageable = PageRequest.of(0, 10, OfferService.DEFAULT_SORT);
        when(offerRepository.findAll(any(Specification.class), eq(pageable))).thenReturn(Page.empty(pageable));

        PageResponse<OfferResponseDTO> result = offerService.filterOffers("  ", null, null, null, null, null,
                null, null, pageable);

        assertThat(result.content()).isEmpty();
    }

    @Test
    @SuppressWarnings("unchecked")
    void acceptsEqualRangeBounds() {
        Pageable pageable = PageRequest.of(0, 10);
        LocalDate day = LocalDate.of(2026, 3, 1);
        BigDecimal amount = new BigDecimal("1000.00");
        when(offerRepository.findAll(any(Specification.class), eq(pageable))).thenReturn(Page.empty(pageable));

        assertThat(offerService.filterOffers(null, null, null, null, day, day, amount, new BigDecimal("1000"),
                pageable).content()).isEmpty();
    }

    @Test
    void rejectsOfferDateFromAfterOfferDateTo() {
        assertThatThrownBy(() -> offerService.filterOffers(null, null, null, null,
                LocalDate.of(2026, 6, 1), LocalDate.of(2026, 1, 1), null, null, PageRequest.of(0, 10)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("offerDateFrom must not be after offerDateTo");
        verifyNoInteractions(offerRepository);
    }

    @Test
    void rejectsAmountFromGreaterThanAmountTo() {
        assertThatThrownBy(() -> offerService.filterOffers(null, null, null, null, null, null,
                new BigDecimal("500"), new BigDecimal("100"), PageRequest.of(0, 10)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("amountFrom must not be greater than amountTo");
        verifyNoInteractions(offerRepository);
    }

    // ---------- Get ----------

    @Test
    void returnsOfferDetails() {
        when(offerRepository.findById(1)).thenReturn(Optional.of(offer(1, "OF/1")));

        OfferResponseDTO result = offerService.getOfferById(1);

        assertThat(result.id()).isEqualTo(1);
        assertThat(result.clientId()).isEqualTo(5);
        assertThat(result.createdById()).isEqualTo(7);
    }

    @Test
    void returnsNullCreatorWhenEmployeeWasDeleted() {
        Offer offer = offer(1, "OF/1");
        offer.setCreatedBy(null);
        when(offerRepository.findById(1)).thenReturn(Optional.of(offer));

        assertThat(offerService.getOfferById(1).createdById()).isNull();
    }

    @Test
    void throwsWhenOfferDoesNotExist() {
        when(offerRepository.findById(99)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> offerService.getOfferById(99))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Offer with id 99 not found");
    }

    // ---------- Create ----------

    @Test
    @SuppressWarnings("unchecked")
    void createsOfferForEmployeeOfLoggedUser() {
        when(offerRepository.existsByOfferNumber("OF/1")).thenReturn(false);
        when(currentUserIdResolver.resolveUserId(authentication)).thenReturn(Optional.of(42L));
        when(employeeRepository.findOne(any(Specification.class))).thenReturn(Optional.of(employee(7)));
        when(clientRepository.findById(5)).thenReturn(Optional.of(client(5)));
        when(offerRepository.saveAndFlush(any(Offer.class))).thenAnswer(invocation -> {
            Offer saved = invocation.getArgument(0);
            saved.setId(10);
            return saved;
        });

        OfferResponseDTO result = offerService.createOffer(request(" OF/1 ", 5), authentication);

        assertThat(result.id()).isEqualTo(10);
        assertThat(result.offerNumber()).isEqualTo("OF/1");
        assertThat(result.createdById()).isEqualTo(7);
        assertThat(result.status()).isEqualTo("DRAFT");
        assertThat(result.description()).isNull();
    }

    @Test
    @SuppressWarnings("unchecked")
    void rejectsCreateWhenLoggedUserIsNotEmployee() {
        when(offerRepository.existsByOfferNumber("OF/1")).thenReturn(false);
        when(currentUserIdResolver.resolveUserId(authentication)).thenReturn(Optional.of(42L));
        when(employeeRepository.findOne(any(Specification.class))).thenReturn(Optional.empty());

        assertThatThrownBy(() -> offerService.createOffer(request("OF/1", 5), authentication))
                .isInstanceOf(AccessDeniedException.class);
        verify(offerRepository, never()).saveAndFlush(any());
    }

    @Test
    void rejectsCreateWithTakenNumber() {
        when(offerRepository.existsByOfferNumber("OF/1")).thenReturn(true);

        assertThatThrownBy(() -> offerService.createOffer(request("OF/1", 5), authentication))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("Offer with this number already exists");
    }

    @Test
    @SuppressWarnings("unchecked")
    void rejectsCreateWhenNumberIsTakenAtTheSameTime() {
        when(offerRepository.existsByOfferNumber("OF/1")).thenReturn(false);
        when(currentUserIdResolver.resolveUserId(authentication)).thenReturn(Optional.of(42L));
        when(employeeRepository.findOne(any(Specification.class))).thenReturn(Optional.of(employee(7)));
        when(clientRepository.findById(5)).thenReturn(Optional.of(client(5)));
        when(offerRepository.saveAndFlush(any(Offer.class)))
                .thenThrow(new DataIntegrityViolationException("offers_offer_number_key"));

        assertThatThrownBy(() -> offerService.createOffer(request("OF/1", 5), authentication))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("Offer with this number already exists");
    }

    @Test
    @SuppressWarnings("unchecked")
    void rejectsCreateWithUnknownClient() {
        when(offerRepository.existsByOfferNumber("OF/1")).thenReturn(false);
        when(currentUserIdResolver.resolveUserId(authentication)).thenReturn(Optional.of(42L));
        when(employeeRepository.findOne(any(Specification.class))).thenReturn(Optional.of(employee(7)));
        when(clientRepository.findById(5)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> offerService.createOffer(request("OF/1", 5), authentication))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Client with id 5 not found");
    }

    @Test
    @SuppressWarnings("unchecked")
    void rejectsValidUntilBeforeOfferDate() {
        when(offerRepository.existsByOfferNumber("OF/1")).thenReturn(false);
        when(currentUserIdResolver.resolveUserId(authentication)).thenReturn(Optional.of(42L));
        when(employeeRepository.findOne(any(Specification.class))).thenReturn(Optional.of(employee(7)));
        OfferRequestDTO request = new OfferRequestDTO(5, "OF/1", LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 11, 1), new BigDecimal("1000.00"), OfferStatus.DRAFT, null);

        assertThatThrownBy(() -> offerService.createOffer(request, authentication))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage("Valid until date cannot be before offer date");
    }

    // ---------- Update ----------

    @Test
    void updatesOfferWithoutChangingCreator() {
        Offer offer = offer(1, "OF/1");
        when(offerRepository.findById(1)).thenReturn(Optional.of(offer));
        when(offerRepository.existsByOfferNumber("OF/2")).thenReturn(false);
        when(clientRepository.findById(8)).thenReturn(Optional.of(client(8)));
        when(offerRepository.saveAndFlush(offer)).thenReturn(offer);

        OfferResponseDTO result = offerService.updateOffer(1, request("OF/2", 8));

        assertThat(result.offerNumber()).isEqualTo("OF/2");
        assertThat(result.clientId()).isEqualTo(8);
        assertThat(result.createdById()).isEqualTo(7);
    }

    @Test
    void allowsKeepingTheSameNumberOnUpdate() {
        Offer offer = offer(1, "OF/1");
        when(offerRepository.findById(1)).thenReturn(Optional.of(offer));
        when(clientRepository.findById(5)).thenReturn(Optional.of(client(5)));
        when(offerRepository.saveAndFlush(offer)).thenReturn(offer);

        offerService.updateOffer(1, request("OF/1", 5));

        verify(offerRepository, never()).existsByOfferNumber(any());
    }

    @Test
    void rejectsUpdateWithNumberOfAnotherOffer() {
        when(offerRepository.findById(1)).thenReturn(Optional.of(offer(1, "OF/1")));
        when(offerRepository.existsByOfferNumber("OF/2")).thenReturn(true);

        assertThatThrownBy(() -> offerService.updateOffer(1, request("OF/2", 5)))
                .isInstanceOf(BusinessRuleViolationException.class);
    }

    // ---------- Status ----------

    @Test
    void updatesOnlyStatus() {
        Offer offer = offer(1, "OF/1");
        offer.setDescription("granit");
        when(offerRepository.findById(1)).thenReturn(Optional.of(offer));
        when(offerRepository.save(offer)).thenReturn(offer);

        OfferResponseDTO result = offerService.updateOfferStatus(1, new OfferStatusRequestDTO(OfferStatus.ACCEPTED));

        assertThat(result).isEqualTo(new OfferResponseDTO(1, 5, 7, "OF/1", LocalDate.of(2026, 11, 1),
                LocalDate.of(2026, 12, 1), new BigDecimal("1000.00"), "ACCEPTED", "granit", null));
    }

    @Test
    void rejectsStatusUpdateOfMissingOffer() {
        when(offerRepository.findById(99)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> offerService.updateOfferStatus(99, new OfferStatusRequestDTO(OfferStatus.SENT)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ---------- Delete ----------

    @Test
    void deletesOffer() {
        Offer offer = offer(1, "OF/1");
        when(offerRepository.findById(1)).thenReturn(Optional.of(offer));

        offerService.deleteOffer(1);

        verify(offerRepository).delete(offer);
        verify(offerRepository).flush();
    }

    @Test
    void rejectsDeletingOfferLinkedToProject() {
        when(offerRepository.findById(1)).thenReturn(Optional.of(offer(1, "OF/1")));
        doThrow(new DataIntegrityViolationException("fk")).when(offerRepository).flush();

        assertThatThrownBy(() -> offerService.deleteOffer(1))
                .isInstanceOf(BusinessRuleViolationException.class)
                .hasMessage("Offer is linked to a project or contract and cannot be deleted");
    }

    // ---------- Helpers ----------

    private static OfferRequestDTO request(String number, Integer clientId) {
        return new OfferRequestDTO(clientId, number, LocalDate.of(2026, 11, 1), LocalDate.of(2026, 12, 1),
                new BigDecimal("1000.00"), OfferStatus.DRAFT, "  ");
    }

    private static Client client(Integer id) {
        Client client = new Client();
        client.setId(id);
        return client;
    }

    private static Employee employee(Integer id) {
        Employee employee = new Employee();
        employee.setId(id);
        return employee;
    }

    private static Offer offer(Integer id, String number) {
        Offer offer = new Offer();
        offer.setId(id);
        offer.setClient(client(5));
        offer.setCreatedBy(employee(7));
        offer.setOfferNumber(number);
        offer.setOfferDate(LocalDate.of(2026, 11, 1));
        offer.setValidUntil(LocalDate.of(2026, 12, 1));
        offer.setTotalAmount(new BigDecimal("1000.00"));
        offer.setStatus("DRAFT");
        return offer;
    }
}
