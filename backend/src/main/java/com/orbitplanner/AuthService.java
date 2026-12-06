package com.orbitplanner;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
public class AuthService {
    public static final String COOKIE_NAME = "taskflow_session";
    private final JdbcTemplate jdbc;
    private final BCryptPasswordEncoder encoder;
    private final boolean secureCookie;
    private final SecureRandom random = new SecureRandom();

    public AuthService(JdbcTemplate jdbc, BCryptPasswordEncoder encoder,
                       @Value("${app.cookie.secure:false}") boolean secureCookie) {
        this.jdbc = jdbc;
        this.encoder = encoder;
        this.secureCookie = secureCookie;
    }

    public String newId() { return UUID.randomUUID().toString(); }
    public String now() { return Instant.now().toString(); }

    public String usernameFor(String email) {
        String root = email.contains("@") ? email.substring(0, email.indexOf('@')) : email;
        String candidate = root.replaceAll("[^a-zA-Z0-9._-]", "").toLowerCase(Locale.ROOT);
        if (candidate.isBlank()) candidate = "user";
        String value = candidate;
        int suffix = 1;
        while (!jdbc.queryForList("SELECT id FROM users WHERE lower(username)=lower(?)", value).isEmpty()) {
            value = candidate + suffix++;
        }
        return value;
    }

    public void createUser(String name, String email, String password) {
        String id = newId(), timestamp = now();
        jdbc.update("INSERT INTO users(id,username,email,password_hash,name,role,is_active,email_verified,created_at) VALUES(?,?,?,?,?,'USER',1,0,?)",
            id, usernameFor(email), email, encoder.encode(password), name, timestamp);
        jdbc.update("INSERT INTO user_preferences(user_id) VALUES(?)", id);
    }

    public Map<String, Object> signIn(String emailOrUsername, String password,
                                      boolean remember, HttpServletResponse response) {
        Map<String, Object> user = one("SELECT id,password_hash,is_active FROM users WHERE lower(email)=lower(?) OR lower(username)=lower(?)",
            emailOrUsername, emailOrUsername);
        if (user == null || number(user.get("is_active")) == 0
                || !encoder.matches(password, String.valueOf(user.get("password_hash")))) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect.");
        }
        startSession(String.valueOf(user.get("id")), remember, response);
        return publicUser(String.valueOf(user.get("id")));
    }

    public void startSession(String userId, boolean remember, HttpServletResponse response) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String created = now();
        String expires = Instant.now().plus(remember ? Duration.ofDays(30) : Duration.ofDays(1)).toString();
        jdbc.update("INSERT INTO sessions(id,user_id,token_hash,created_at,expires_at) VALUES(?,?,?,?,?)",
            newId(), userId, digest(token), created, expires);
        String cookie = COOKIE_NAME + "=" + token + "; Path=/; HttpOnly; SameSite=Lax";
        if (remember) cookie += "; Max-Age=" + (30 * 24 * 60 * 60);
        if (secureCookie) cookie += "; Secure";
        response.addHeader("Set-Cookie", cookie);
    }

    public void endSession(HttpServletRequest request, HttpServletResponse response) {
        String token = readCookie(request);
        if (token != null) jdbc.update("DELETE FROM sessions WHERE token_hash=?", digest(token));
        String cookie = COOKIE_NAME + "=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0";
        if (secureCookie) cookie += "; Secure";
        response.addHeader("Set-Cookie", cookie);
    }

    public String requireUserId(HttpServletRequest request) {
        String token = readCookie(request);
        if (token == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "Please sign in to continue.");
        Map<String,Object> row = one("SELECT s.user_id,u.is_active,s.expires_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?",
            digest(token));
        if (row == null || number(row.get("is_active")) == 0) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Your session has expired. Please sign in again.");
        }
        try {
            if (Instant.parse(String.valueOf(row.get("expires_at"))).isBefore(Instant.now())) {
                jdbc.update("DELETE FROM sessions WHERE token_hash=?", digest(token));
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Your session has expired. Please sign in again.");
            }
        } catch (java.time.format.DateTimeParseException ignored) {}
        return String.valueOf(row.get("user_id"));
    }

    public void requireAdmin(String userId) {
        Map<String,Object> row = one("SELECT role FROM users WHERE id=?", userId);
        if (row == null || !"ADMIN".equalsIgnoreCase(String.valueOf(row.get("role")))) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Administrator access is required.");
        }
    }

    public Map<String,Object> publicUser(String userId) {
        Map<String,Object> user = one("SELECT id,username,email,name,role,is_active,email_verified,created_at,onboarded_at FROM users WHERE id=?", userId);
        if (user == null) throw new ApiException(HttpStatus.NOT_FOUND, "That account is not available.");
        Map<String,Object> p = one("SELECT * FROM user_preferences WHERE user_id=?", userId);
        Map<String,Object> prefs = new LinkedHashMap<>();
        if (p != null) {
            prefs.put("theme", p.get("theme"));
            prefs.put("language", p.get("language"));
            prefs.put("timezone", p.get("timezone"));
            prefs.put("weekStart", p.get("week_start"));
            prefs.put("dateFormat", p.get("date_format"));
            prefs.put("workStyle", p.get("work_style"));
            prefs.put("workStart", p.get("work_start"));
            prefs.put("workEnd", p.get("work_end"));
            prefs.put("goals", parseJsonArray(p.get("goals")));
            prefs.put("role", p.get("role"));
            prefs.put("teamSize", p.get("team_size"));
            prefs.put("bio", p.get("bio"));
            prefs.put("emailNotifications", number(p.get("email_notifications")) != 0);
            prefs.put("inAppNotifications", number(p.get("in_app_notifications")) != 0);
            prefs.put("reminderLeadMinutes", p.get("reminder_lead_minutes"));
            prefs.put("density", p.get("density"));
            prefs.put("reduceMotion", number(p.get("reduce_motion")) != 0);
            prefs.put("accent", p.get("accent"));
        }
        return map("id",user.get("id"),"username",user.get("username"),"email",user.get("email"),
            "name",user.get("name"),"role",user.get("role"),"isAdmin","ADMIN".equals(user.get("role")),
            "active",number(user.get("is_active")) != 0,"emailVerified",number(user.get("email_verified")) != 0,
            "createdAt",user.get("created_at"),"onboardedAt",user.get("onboarded_at"),"preferences",prefs);
    }

    public String issueEmailToken(String userId, String kind, int minutes) {
        byte[] bytes = new byte[24];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        jdbc.update("INSERT INTO email_tokens(id,user_id,kind,token_hash,expires_at,created_at) VALUES(?,?,?,?,?,?)",
            newId(), userId, kind, digest(token), Instant.now().plus(Duration.ofMinutes(minutes)).toString(), now());
        return token;
    }

    public String consumeEmailToken(String token, String kind) {
        Map<String,Object> row = one("SELECT id,user_id,expires_at,used_at FROM email_tokens WHERE token_hash=? AND kind=?",
            digest(token), kind);
        if (row == null || row.get("used_at") != null
                || Instant.parse(String.valueOf(row.get("expires_at"))).isBefore(Instant.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This link is invalid or has expired. Request a new one.");
        }
        jdbc.update("UPDATE email_tokens SET used_at=? WHERE id=?", now(), row.get("id"));
        return String.valueOf(row.get("user_id"));
    }

    public void clearSessions(String userId) {
        jdbc.update("DELETE FROM sessions WHERE user_id=?", userId);
    }

    public void setPassword(String userId, String password) {
        jdbc.update("UPDATE users SET password_hash=? WHERE id=?", encoder.encode(password), userId);
    }

    public boolean verifyPassword(String userId, String password) {
        Map<String,Object> row = one("SELECT password_hash FROM users WHERE id=?", userId);
        return row != null && encoder.matches(password, String.valueOf(row.get("password_hash")));
    }

    public void audit(String actor, String target, String type, String details) {
        jdbc.update("INSERT INTO audit_events(id,actor_user_id,target_user_id,event_type,details,created_at) VALUES(?,?,?,?,?,?)",
            newId(), actor, target, type, details, now());
    }

    private String readCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return null;
        for (Cookie cookie : cookies) if (COOKIE_NAME.equals(cookie.getName())) return cookie.getValue();
        return null;
    }

    private String digest(String value) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-256 is unavailable", ex);
        }
    }

    private static Object[] parseJsonArray(Object value) {
        if (value == null) return new Object[0];
        try {
            String raw = String.valueOf(value).trim();
            if (raw.startsWith("[") && raw.endsWith("]")) {
                raw = raw.substring(1, raw.length()-1).trim();
                if (raw.isEmpty()) return new Object[0];
                return Arrays.stream(raw.split(",")).map(s -> s.trim().replaceAll("^\"|\"$", "")).toArray();
            }
        } catch (Exception ignored) {}
        return new Object[0];
    }

    private Map<String,Object> one(String sql, Object... args) {
        List<Map<String,Object>> rows = jdbc.queryForList(sql, args);
        return rows.isEmpty() ? null : rows.get(0);
    }

    private int number(Object value) {
        return value instanceof Number n ? n.intValue() : (value == null ? 0 : Integer.parseInt(value.toString()));
    }

    public static Map<String,Object> map(Object... entries) {
        Map<String,Object> out = new LinkedHashMap<>();
        for (int i=0; i+1<entries.length; i+=2) out.put(String.valueOf(entries[i]), entries[i+1]);
        return out;
    }
}
