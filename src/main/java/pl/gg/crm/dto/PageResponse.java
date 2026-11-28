package pl.gg.crm.dto;

import org.springframework.data.domain.Page;

import java.util.List;

/**
 * Stabilny kontrakt strony wyników w API (zamiast serializowania {@link Page} wprost).
 *
 * @param page numer strony liczony od 0
 */
public record PageResponse<T>(
        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages
) {

    public static <T> PageResponse<T> from(Page<T> page) {
        return new PageResponse<>(
                page.getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages());
    }
}
