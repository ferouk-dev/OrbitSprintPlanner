package com.orbitplanner;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import java.time.Instant;
import java.util.UUID;

@SpringBootApplication
public class OrbitPlannerApplication {
    public static void main(String[] args) {
        SpringApplication.run(OrbitPlannerApplication.class, args);
    }

    @Bean
    CommandLineRunner initializeSystem(JdbcTemplate jdbc,
                                       BCryptPasswordEncoder encoder,
                                       org.springframework.core.env.Environment env) {
        return args -> {
            String now = Instant.now().toString();
            jdbc.update("INSERT OR IGNORE INTO system_config(config_key, config_value, updated_at) VALUES('max_wip_limit','3',?)", now);

            Integer admins = jdbc.queryForObject("SELECT COUNT(*) FROM users WHERE role='ADMIN'", Integer.class);
            if (admins == null || admins == 0) {
                String email = env.getProperty("app.admin.email", "admin@local.test").trim().toLowerCase();
                String password = env.getProperty("app.admin.password", "ChangeMe123!");
                String name = env.getProperty("app.admin.name", "Workspace Admin");
                String username = email.contains("@") ? email.substring(0, email.indexOf('@')) : email;
                String id = UUID.randomUUID().toString();
                jdbc.update("INSERT OR IGNORE INTO users (id, username, email, password_hash, name, role, is_active, email_verified, created_at, onboarded_at) VALUES(?,?,?,?,?,'ADMIN',1,1,?,?)",
                    id, username, email, encoder.encode(password), name, now, now);
                var rows = jdbc.queryForList("SELECT id FROM users WHERE email=?", email);
                if (!rows.isEmpty()) jdbc.update("INSERT OR IGNORE INTO user_preferences(user_id) VALUES(?)", rows.get(0).get("id"));
                System.out.println("[Orbit Planner] Initial admin account: " + email);
                System.out.println("[Orbit Planner] Change APP_ADMIN_PASSWORD before exposing this server publicly.");
            }
        };
    }

    @Bean
    BCryptPasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
