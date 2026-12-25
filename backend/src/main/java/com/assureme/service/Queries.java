package com.assureme.service;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

/** Shared building blocks for filtered, paged lists. */
final class Queries {
    private Queries() {}

    /** Collects only the conditions whose value was supplied. */
    static final class Filter<T> {
        private record Rule<T>(java.util.function.BiFunction<Root<T>, CriteriaBuilder, Predicate> build) {}

        private final List<Rule<T>> rules = new ArrayList<>();

        /** Adds "path = value" unless the value is missing or blank. */
        Filter<T> eq(Function<Root<T>, Path<?>> path, Object value) {
            if (value != null && !value.toString().isBlank()) {
                rules.add(new Rule<>((root, cb) -> cb.equal(path.apply(root), value)));
            }
            return this;
        }

        /** Case-insensitive "contains" across several columns, with LIKE wildcards in the input escaped. */
        Filter<T> search(String text, Function<Root<T>, List<Expression<String>>> columns) {
            if (text != null && !text.isBlank()) {
                String pattern = "%" + text.toLowerCase(Locale.ROOT)
                        .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
                rules.add(new Rule<>((root, cb) -> cb.or(columns.apply(root).stream()
                        .map(column -> cb.like(cb.lower(column), pattern, '\\'))
                        .toArray(Predicate[]::new))));
            }
            return this;
        }

        Specification<T> build() {
            return (root, query, cb) -> cb.and(rules.stream()
                    .map(rule -> rule.build().apply(root, cb))
                    .toArray(Predicate[]::new));
        }
    }

    static Pageable newest(int page, int limit, String by) {
        return PageRequest.of(Math.max(page, 1) - 1, Math.clamp(limit, 1, 100), // The id breaks ties: without it, rows with the same time change places after an update
                Sort.by(Sort.Direction.DESC, by, "id"));
    }

    static <T> Map<String, Object> paged(String key, Page<T> result, Function<T, ?> view, int page) {
        return Map.of(key, result.stream().map(view).toList(), "totalCount", result.getTotalElements(),
                "currentPage", Math.max(page, 1), "totalPages", result.getTotalPages());
    }

    @SafeVarargs
    static <E> List<E> list(E... items) {
        return Arrays.asList(items);
    }
}
