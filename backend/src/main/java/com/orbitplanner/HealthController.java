package com.orbitplanner;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class HealthController {
    private final JdbcTemplate jdbc;

    public HealthController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/api/health")
    public Map<String, Object> health() {
        // Execute a lightweight query so this endpoint confirms that SQLite is ready too.
        jdbc.queryForObject("SELECT 1", Integer.class);
        return Map.of(
            "status", "ok",
            "service", "orbit-sprint-planner",
            "database", "connected"
        );
    }
}
