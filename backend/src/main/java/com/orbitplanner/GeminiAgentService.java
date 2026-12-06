package com.orbitplanner;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;

@Service
public class GeminiAgentService {
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;
    private final String apiKey;
    private final String model;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15)).build();

    public GeminiAgentService(JdbcTemplate jdbc, ObjectMapper mapper,
            @Value("${app.gemini.api-key:}") String apiKey,
            @Value("${app.gemini.model:gemini-2.5-flash}") String model) {
        this.jdbc = jdbc; this.mapper = mapper; this.apiKey = apiKey == null ? "" : apiKey.trim(); this.model = model;
    }

    public boolean isConfigured() { return !apiKey.isBlank(); }
    public String model() { return model; }

    public Map<String,Object> send(String userId, Map<String,Object> body) {
        if (!isConfigured()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "Gemini is not configured. Set the GEMINI_API_KEY environment variable and restart OrbitSprintPlanner.");
        String content = Objects.toString(body.get("content"), "").trim();
        if (content.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Write a message first.");
        if (content.length() > 2000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Messages must be 2,000 characters or fewer.");

        String threadId = Objects.toString(body.get("threadId"), "").trim();
        if (threadId.isBlank()) {
            threadId = UUID.randomUUID().toString();
            String ts = now();
            jdbc.update("INSERT INTO agent_threads(id,user_id,title,created_at,updated_at) VALUES(?,?, 'New conversation',?,?)", threadId, userId, ts, ts);
        } else if (jdbc.queryForList("SELECT id FROM agent_threads WHERE id=? AND user_id=?", threadId, userId).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "That conversation is not available.");
        }

        String ts = now();
        jdbc.update("INSERT INTO agent_messages(id,thread_id,user_id,role,content,actions,created_at) VALUES(?,?,?,'user',?,'[]',?)",
                UUID.randomUUID().toString(), threadId, userId, content, ts);

        try {
            List<Map<String,Object>> history = jdbc.queryForList(
                    "SELECT role,content FROM agent_messages WHERE thread_id=? AND role IN ('user','assistant') ORDER BY rowid DESC LIMIT 16", threadId);
            Collections.reverse(history);
            List<Map<String,Object>> contents = new ArrayList<>();
            for (Map<String,Object> message : history) {
                String role = "assistant".equals(message.get("role")) ? "model" : "user";
                contents.add(Map.of("role", role, "parts", List.of(Map.of("text", Objects.toString(message.get("content"), "")))));
            }
            Map<String,Object> generation = Map.of("temperature", 0.7, "maxOutputTokens", 1200);
            Map<String,Object> requestBody = new LinkedHashMap<>();
            requestBody.put("systemInstruction", Map.of("parts", List.of(Map.of("text", systemPrompt(userId)))));
            requestBody.put("contents", contents);
            requestBody.put("generationConfig", generation);
            String url = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key="
                    + URLEncoder.encode(apiKey, StandardCharsets.UTF_8);
            HttpRequest request = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(60))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(requestBody))).build();
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            JsonNode root = mapper.readTree(response.body());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                String detail = root.path("error").path("message").asText("Gemini API request failed.");
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Gemini API error: " + detail);
            }
            StringBuilder answer = new StringBuilder();
            JsonNode parts = root.path("candidates").path(0).path("content").path("parts");
            if (parts.isArray()) for (JsonNode part : parts) if (part.hasNonNull("text")) {
                if (!answer.isEmpty()) answer.append("\n");
                answer.append(part.path("text").asText());
            }
            if (answer.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Gemini returned no text. Try rephrasing your message.");
            String assistantText = answer.toString().trim();
            jdbc.update("INSERT INTO agent_messages(id,thread_id,user_id,role,content,actions,created_at) VALUES(?,?,?,'assistant',?,'[]',?)",
                    UUID.randomUUID().toString(), threadId, userId, assistantText, now());
            jdbc.update("UPDATE agent_threads SET updated_at=?, title=CASE WHEN title='New conversation' THEN ? ELSE title END WHERE id=? AND user_id=?",
                    now(), titleFrom(content), threadId, userId);
            Map<String,Object> thread = jdbc.queryForList("SELECT id,title,created_at AS createdAt,updated_at AS updatedAt FROM agent_threads WHERE id=? AND user_id=?", threadId, userId).get(0);
            List<Map<String,Object>> messages = jdbc.queryForList("SELECT id,role,content,actions,created_at AS createdAt FROM agent_messages WHERE thread_id=? AND role!='tool' ORDER BY rowid", threadId);
            for (Map<String,Object> message : messages) message.put("actions", List.of());
            return Map.of("thread", thread, "messages", messages);
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The Gemini request was interrupted.");
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not contact Gemini. Check your API key, model name, and internet connection.");
        }
    }

    private String systemPrompt(String userId) {
        List<Map<String,Object>> tasks = jdbc.queryForList("SELECT title,status,priority,due_date AS dueDate FROM tasks WHERE user_id=? AND deleted_at IS NULL AND archived_at IS NULL ORDER BY CASE WHEN status='done' THEN 1 ELSE 0 END, due_date LIMIT 40", userId);
        List<Map<String,Object>> projects = jdbc.queryForList("SELECT name,status FROM projects WHERE user_id=? AND status='active' ORDER BY name LIMIT 20", userId);
        return "You are Orbit, the helpful planning assistant inside OrbitSprintPlanner. Reply in the language used by the user (English or French). " +
                "Use the workspace snapshot below to give grounded advice. Be concise, practical, and never claim to have changed, created, completed, or deleted anything: this version can answer questions but does not yet execute workspace actions. " +
                "If information is missing, ask a brief clarifying question.\n\nWORKSPACE TASKS (JSON): " + safeJson(tasks) +
                "\nACTIVE PROJECTS (JSON): " + safeJson(projects);
    }
    private String safeJson(Object value) { try { return mapper.writeValueAsString(value); } catch (Exception ex) { return "[]"; } }
    private String titleFrom(String value) { String title = value.replaceAll("\\s+", " ").trim(); return title.length() > 48 ? title.substring(0, 45) + "..." : title; }
    private String now() { return java.time.Instant.now().toString(); }
}
