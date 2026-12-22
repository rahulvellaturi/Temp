package com.assureme.security;

import com.assureme.config.AppProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.web.filter.OncePerRequestFilter;

/** Fixed-window request limit per client address, held in memory (one server instance). */
class RateLimitFilter extends OncePerRequestFilter {

    private record Window(long resetsAt, int count) {}

    private final AppProperties.RateLimit limit;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    RateLimitFilter(AppProperties.RateLimit limit) {
        this.limit = limit;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long now = System.currentTimeMillis();
        if (windows.size() > 10_000) {
            windows.values().removeIf(w -> w.resetsAt() <= now);
        }
        Window window = windows.compute(request.getRemoteAddr(), (ip, current) ->
                current == null || current.resetsAt() <= now
                        ? new Window(now + limit.window().toMillis(), 1)
                        : new Window(current.resetsAt(), current.count() + 1));

        response.setHeader("X-RateLimit-Limit", String.valueOf(limit.maxRequests()));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(Math.max(0, limit.maxRequests() - window.count())));
        response.setHeader("X-RateLimit-Reset", String.valueOf(window.resetsAt() / 1000));
        if (window.count() > limit.maxRequests()) {
            response.setStatus(429);
            response.getWriter().write("Too many requests from this IP, please try again later.");
            return;
        }
        chain.doFilter(request, response);
    }
}
