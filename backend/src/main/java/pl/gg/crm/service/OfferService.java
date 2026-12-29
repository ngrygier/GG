package pl.gg.crm.service;

import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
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
import pl.gg.crm.repository.specification.OfferSpecifications;
import pl.gg.crm.security.user.CurrentUserIdResolver;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Offer module (SWS WF21, WF22, WF23, WF24, WF25).
 * TODO: offer document (WF26).
 */
@Service
@Transactional
@RequiredArgsConstructor
public class OfferService {

    public static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "offerDate").and(Sort.by("id"));
    public static final Set<String> SORTABLE_FIELDS =
            Set.of("id", "offerNumber", "offerDate", "validUntil", "totalAmount", "status");

    private static final String DUPLICATE_NUMBER = "Offer with this number already exists";

    private final OfferRepository offerRepository;
    private final ClientRepository clientRepository;
    private final EmployeeRepository employeeRepository;
    private final ContractRepository contractRepository;
    private final CurrentUserIdResolver currentUserIdResolver;

    /** Lista z opcjonalnymi filtrami łączonymi AND (WF24); puste parametry są pomijane. */
    @Transactional(readOnly = true)
    public PageResponse<OfferResponseDTO> filterOffers(String q,
                                                       Integer clientId,
                                                       OfferStatus status,
                                                       Integer createdById,
                                                       LocalDate offerDateFrom,
                                                       LocalDate offerDateTo,
                                                       BigDecimal amountFrom,
                                                       BigDecimal amountTo,
                                                       Pageable pageable) {
        if (offerDateFrom != null && offerDateTo != null && offerDateFrom.isAfter(offerDateTo)) {
            throw new InvalidRequestException("offerDateFrom must not be after offerDateTo");
        }
        if (amountFrom != null && amountTo != null && amountFrom.compareTo(amountTo) > 0) {
            throw new InvalidRequestException("amountFrom must not be greater than amountTo");
        }

        List<Specification<Offer>> specs = new ArrayList<>();
        if (q != null && !q.isBlank()) {
            specs.add(OfferSpecifications.matchesQuery(q));
        }
        if (clientId != null) {
            specs.add(OfferSpecifications.hasClient(clientId));
        }
        if (status != null) {
            specs.add(OfferSpecifications.hasStatus(status));
        }
        if (createdById != null) {
            specs.add(OfferSpecifications.createdBy(createdById));
        }
        if (offerDateFrom != null) {
            specs.add(OfferSpecifications.offerDateFrom(offerDateFrom));
        }
        if (offerDateTo != null) {
            specs.add(OfferSpecifications.offerDateTo(offerDateTo));
        }
        if (amountFrom != null) {
            specs.add(OfferSpecifications.amountFrom(amountFrom));
        }
        if (amountTo != null) {
            specs.add(OfferSpecifications.amountTo(amountTo));
        }

        Page<Offer> offers = offerRepository.findAll(Specification.allOf(specs), pageable);
        Map<Integer, Integer> contractIds = findContractIds(offers.getContent());
        return PageResponse.from(offers, offer -> toDTO(offer, contractIds.get(offer.getId())));
    }

    @Transactional(readOnly = true)
    public OfferResponseDTO getOfferById(Integer id) {
        return toDTO(findOfferOrThrow(id));
    }

    public OfferResponseDTO createOffer(OfferRequestDTO dto, Authentication authentication) {
        String offerNumber = dto.offerNumber().trim();
        if (offerRepository.existsByOfferNumber(offerNumber)) {
            throw new BusinessRuleViolationException(DUPLICATE_NUMBER);
        }

        Offer offer = new Offer();
        offer.setCreatedBy(findCurrentEmployee(authentication));
        apply(offer, dto);

        return toDTO(saveOrThrowDuplicate(offer));
    }

    public OfferResponseDTO updateOffer(Integer id, OfferRequestDTO dto) {
        Offer offer = findOfferOrThrow(id);
        String offerNumber = dto.offerNumber().trim();
        if (!offer.getOfferNumber().equals(offerNumber) && offerRepository.existsByOfferNumber(offerNumber)) {
            throw new BusinessRuleViolationException(DUPLICATE_NUMBER);
        }

        apply(offer, dto);

        return toDTO(saveOrThrowDuplicate(offer));
    }

    /** Zmienia tylko status, reszta oferty zostaje bez zmian. */
    public OfferResponseDTO updateOfferStatus(Integer id, OfferStatusRequestDTO dto) {
        Offer offer = findOfferOrThrow(id);
        offer.setStatus(dto.status().name());

        return toDTO(offerRepository.save(offer));
    }

    /** Usuwa ofertę z bazy. Oferta powiązana z projektem nie zostanie usunięta. */
    public void deleteOffer(Integer id) {
        Offer offer = findOfferOrThrow(id);
        try {
            offerRepository.delete(offer);
            offerRepository.flush();
        } catch (DataIntegrityViolationException e) {
            throw new BusinessRuleViolationException("Offer is linked to a project or contract and cannot be deleted");
        }
    }

    private Offer findOfferOrThrow(Integer id) {
        return offerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Offer", id));
    }

    private void apply(Offer offer, OfferRequestDTO dto) {
        if (dto.validUntil().isBefore(dto.offerDate())) {
            throw new InvalidRequestException("Valid until date cannot be before offer date");
        }

        Client client = clientRepository.findById(dto.clientId())
                .orElseThrow(() -> new ResourceNotFoundException("Client", dto.clientId()));

        offer.setClient(client);
        offer.setOfferNumber(dto.offerNumber().trim());
        offer.setOfferDate(dto.offerDate());
        offer.setValidUntil(dto.validUntil());
        offer.setTotalAmount(dto.totalAmount());
        offer.setStatus(dto.status().name());
        offer.setDescription(trimToNull(dto.description()));
    }

    // existsByOfferNumber nie chroni przed dwoma równoczesnymi requestami - wtedy łapiemy unique z bazy
    private Offer saveOrThrowDuplicate(Offer offer) {
        try {
            return offerRepository.saveAndFlush(offer);
        } catch (DataIntegrityViolationException e) {
            throw new BusinessRuleViolationException(DUPLICATE_NUMBER);
        }
    }

    // sub w JWT to id użytkownika (tabela users), a nie id pracownika
    private Employee findCurrentEmployee(Authentication authentication) {
        Integer userId = currentUserIdResolver.resolveUserId(authentication)
                .map(Long::intValue)
                .orElseThrow(() -> new AccessDeniedException("Current user is unknown"));

        Specification<Employee> byUserId = (root, query, cb) -> cb.equal(root.get("user").get("id"), userId);
        return employeeRepository.findOne(byUserId)
                .orElseThrow(() -> new AccessDeniedException("Current user is not an employee"));
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    /** Id umów według id oferty - jedno zapytanie dla całej strony. */
    private Map<Integer, Integer> findContractIds(List<Offer> offers) {
        return contractRepository.findByOffer_IdIn(offers.stream().map(Offer::getId).toList()).stream()
                .collect(Collectors.toMap(contract -> contract.getOffer().getId(), Contract::getId));
    }

    private OfferResponseDTO toDTO(Offer offer) {
        return toDTO(offer, findContractIds(List.of(offer)).get(offer.getId()));
    }

    private static OfferResponseDTO toDTO(Offer offer, Integer contractId) {
        return new OfferResponseDTO(
                offer.getId(),
                offer.getClient().getId(),
                offer.getCreatedBy() != null ? offer.getCreatedBy().getId() : null,
                offer.getOfferNumber(),
                offer.getOfferDate(),
                offer.getValidUntil(),
                offer.getTotalAmount(),
                offer.getStatus(),
                offer.getDescription(),
                contractId
        );
    }
}
