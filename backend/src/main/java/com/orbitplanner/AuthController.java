package com.orbitplanner;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.Locale;
import java.util.Map;

import static com.orbitplanner.AuthService.map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;
    private final JdbcTemplate jdbc;

    public AuthController(AuthService auth, JdbcTemplate jdbc) {
        this.auth = auth;
        this.jdbc = jdbc;
    }

    @PostMapping("/signup")
    public ResponseEntity<?> signup(@RequestBody Map<String,Object> body, HttpServletResponse response) {
        String name = value(body,"name").trim();
        String email = value(body,"email").trim().toLowerCase(Locale.ROOT);
        String password = value(body,"password");
        if (name.length() < 2 || name.length() > 80) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "Enter a name between 2 and 80 characters.");
        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "Enter a valid email address.");
        if (password.length() < 8 || password.length() > 100) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "Use a password with at least 8 characters.");
        if (!jdbc.queryForList("SELECT id FROM users WHERE lower(email)=lower(?)", email).isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with that email already exists.");
        }
        auth.createUser(name, email, password);
        Map<String,Object> created = jdbc.queryForMap("SELECT id FROM users WHERE lower(email)=lower(?)", email);
        String userId = String.valueOf(created.get("id"));
        auth.startSession(userId, true, response);
        String token = auth.issueEmailToken(userId,"verify",24*60);
        String path = "/verify-email?token=" + token;
        System.out.println("[Orbit Planner] Verification link for " + email + ": " + path);
        return ResponseEntity.status(HttpStatus.CREATED).body(map("user",auth.publicUser(userId),"devVerifyPath",path));
    }

    @PostMapping("/signin")
    public Map<String,Object> signin(@RequestBody Map<String,Object> body, HttpServletResponse response) {
        String login = value(body,"email").trim();
        String password = value(body,"password");
        boolean remember = !Boolean.FALSE.equals(body.get("remember"));
        Map<String,Object> user = auth.signIn(login,password,remember,response);
        auth.audit(String.valueOf(user.get("id")),String.valueOf(user.get("id")),"AUTH_SIGN_IN","Signed in");
        return map("user",user);
    }

    @PostMapping("/signout")
    public Map<String,Object> signout(HttpServletRequest request,HttpServletResponse response) {
        String userId = null;
        try { userId = auth.requireUserId(request); } catch (ApiException ignored) {}
        auth.endSession(request,response);
        if (userId != null) auth.audit(userId,userId,"AUTH_SIGN_OUT","Signed out");
        return map("ok",true);
    }

    @GetMapping("/me")
    public Map<String,Object> me(HttpServletRequest request) {
        String userId = auth.requireUserId(request);
        return map("user",auth.publicUser(userId));
    }

    @PostMapping("/verify-email")
    public Map<String,Object> verifyEmail(@RequestBody Map<String,Object> body) {
        String token = value(body,"token");
        if (token.isBlank()) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"This verification link is incomplete.");
        String userId = auth.consumeEmailToken(token,"verify");
        jdbc.update("UPDATE users SET email_verified=1 WHERE id=?",userId);
        return map("user",auth.publicUser(userId));
    }

    @PostMapping("/resend-verification")
    public Map<String,Object> resend(HttpServletRequest request) {
        String userId = auth.requireUserId(request);
        Map<String,Object> user = auth.publicUser(userId);
        if (Boolean.TRUE.equals(user.get("emailVerified"))) return map("alreadyVerified",true);
        String token = auth.issueEmailToken(userId,"verify",24*60);
        String path = "/verify-email?token="+token;
        System.out.println("[Orbit Planner] Verification link for "+user.get("email")+": "+path);
        return map("devVerifyPath",path);
    }

    @PostMapping("/forgot-password")
    public Map<String,Object> forgot(@RequestBody Map<String,Object> body) {
        String email = value(body,"email").trim().toLowerCase(Locale.ROOT);
        var rows = jdbc.queryForList("SELECT id FROM users WHERE lower(email)=lower(?)",email);
        if (rows.isEmpty()) return map("ok",true);
        String userId = String.valueOf(rows.get(0).get("id"));
        String token = auth.issueEmailToken(userId,"reset",60);
        String path = "/reset-password?token="+token;
        System.out.println("[Orbit Planner] Password reset link for "+email+": "+path);
        return map("ok",true,"devResetPath",path);
    }

    @PostMapping("/reset-password")
    public Map<String,Object> reset(@RequestBody Map<String,Object> body) {
        String token = value(body,"token");
        String password = value(body,"password");
        if (password.length()<8 || password.length()>100) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"Use a password with at least 8 characters.");
        String userId = auth.consumeEmailToken(token,"reset");
        auth.setPassword(userId,password);
        auth.clearSessions(userId);
        return map("ok",true);
    }

    @PatchMapping("/password")
    public Map<String,Object> changePassword(@RequestBody Map<String,Object> body,HttpServletRequest request) {
        String userId = auth.requireUserId(request);
        if (!auth.verifyPassword(userId,value(body,"currentPassword"))) throw new ApiException(HttpStatus.UNAUTHORIZED,"Your current password is incorrect.");
        String password = value(body,"password");
        if (password.length()<8 || password.length()>100) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"Use a password with at least 8 characters.");
        auth.setPassword(userId,password);
        return map("ok",true);
    }

    @DeleteMapping("/account")
    public Map<String,Object> deleteAccount(@RequestBody Map<String,Object> body,HttpServletRequest request,HttpServletResponse response) {
        String userId = auth.requireUserId(request);
        if (!auth.verifyPassword(userId,value(body,"password"))) throw new ApiException(HttpStatus.UNAUTHORIZED,"That password is incorrect.");
        jdbc.update("DELETE FROM users WHERE id=?",userId);
        auth.endSession(request,response);
        return map("ok",true);
    }

    private static String value(Map<String,Object> body,String key) {
        Object value = body.get(key);
        return value == null ? "" : String.valueOf(value);
    }
}
