package pl.gg.crm.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pl.gg.crm.dto.offer.OfferAttachmentResponseDTO;
import pl.gg.crm.entity.OfferAttachment;

import java.util.List;
import java.util.Optional;

public interface OfferAttachmentRepository extends JpaRepository<OfferAttachment, Integer> {

    /** Lista bez treści plików - nie wczytujemy ich z bazy tylko po to, żeby pokazać nazwy. */
    @Query("""
            SELECT new pl.gg.crm.dto.offer.OfferAttachmentResponseDTO(
                a.id, a.fileName, a.contentType, a.fileSize, a.createdAt)
            FROM OfferAttachment a
            WHERE a.offer.id = :offerId
            ORDER BY a.id
            """)
    List<OfferAttachmentResponseDTO> findInfoByOfferId(@Param("offerId") Integer offerId);

    Optional<OfferAttachment> findByIdAndOffer_Id(Integer id, Integer offerId);

    /** Usuwa bez wczytywania treści pliku. Zwraca liczbę usuniętych wierszy. */
    @Modifying
    @Query("DELETE FROM OfferAttachment a WHERE a.id = :id AND a.offer.id = :offerId")
    int deleteByIdAndOfferId(@Param("id") Integer id, @Param("offerId") Integer offerId);

    @Query("""
            SELECT new pl.gg.crm.dto.offer.OfferAttachmentResponseDTO(
                a.id, a.fileName, a.contentType, a.fileSize, a.createdAt)
            FROM OfferAttachment a
            WHERE a.contract.id = :contractId
            ORDER BY a.id
            """)
    List<OfferAttachmentResponseDTO> findInfoByContractId(@Param("contractId") Integer contractId);

    Optional<OfferAttachment> findByIdAndContract_Id(Integer id, Integer contractId);

    @Modifying
    @Query("DELETE FROM OfferAttachment a WHERE a.id = :id AND a.contract.id = :contractId")
    int deleteByIdAndContractId(@Param("id") Integer id, @Param("contractId") Integer contractId);
}
