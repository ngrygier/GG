package pl.gg.crm.controller;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import pl.gg.crm.exception.InvalidRequestException;

import java.util.Set;

/**
 * Ujednolica {@link Pageable} z żądania: limit rozmiaru strony, biała lista pól sortowania
 * i {@code id} jako ostatni klucz sortowania (stabilna kolejność między stronami).
 */
final class PageRequests {

    static final String ID = "id";

    private PageRequests() {
    }

    static Pageable sanitize(Pageable pageable, Set<String> sortableProperties, int maxPageSize) {
        Sort sort = pageable.getSort();
        sort.forEach(order -> {
            if (!sortableProperties.contains(order.getProperty())) {
                throw new InvalidRequestException("Sorting by '" + order.getProperty() + "' is not supported. Allowed: "
                        + String.join(", ", sortableProperties.stream().sorted().toList()));
            }
        });
        if (sort.getOrderFor(ID) == null) {
            sort = sort.and(Sort.by(ID));
        }
        int size = Math.min(pageable.getPageSize(), maxPageSize);
        // JPA przyjmuje offset jako int - większy kończyłby się 500 zamiast 400.
        if ((long) pageable.getPageNumber() * size > Integer.MAX_VALUE) {
            throw new InvalidRequestException("Page number " + pageable.getPageNumber() + " is too large");
        }
        return PageRequest.of(pageable.getPageNumber(), size, sort);
    }
}
