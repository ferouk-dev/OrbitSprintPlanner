package com.orbitplanner;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.*;

import static com.orbitplanner.AuthService.map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final AuthService auth;
    private final WorkspaceService workspace;
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;
    private final SecureRandom random=new SecureRandom();

    public AdminController(AuthService auth,WorkspaceService workspace,JdbcTemplate jdbc,ObjectMapper mapper){
        this.auth=auth;this.workspace=workspace;this.jdbc=jdbc;this.mapper=mapper;
    }

    private String adminId(HttpServletRequest request){
        String id=auth.requireUserId(request);auth.requireAdmin(id);return id;
    }
    private Map<String,Object> one(String sql,Object...args){List<Map<String,Object>> r=jdbc.queryForList(sql,args);return r.isEmpty()?null:r.get(0);}
    private int count(String sql,Object...args){Integer n=jdbc.queryForObject(sql,Integer.class,args);return n==null?0:n;}
    private static String value(Map<String,Object> body,String key,String fallback){Object v=body.get(key);return v==null?fallback:String.valueOf(v);}

    @GetMapping("/config")
    public Map<String,Object> config(HttpServletRequest request){
        adminId(request);return map("maxWipLimit",workspace.getMaxWipLimit());
    }

    @PatchMapping("/config")
    public Map<String,Object> updateConfig(HttpServletRequest request,@RequestBody Map<String,Object> body){
        String admin=adminId(request);
        int limit;
        try{limit=Integer.parseInt(String.valueOf(body.get("maxWipLimit")));}catch(Exception ex){throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"maxWipLimit must be a number.");}
        workspace.setMaxWipLimit(limit);
        auth.audit(admin,null,"CONFIG_WIP_UPDATED","Maximum WIP limit set to "+limit);
        return map("maxWipLimit",workspace.getMaxWipLimit());
    }

    @GetMapping("/overview")
    public Map<String,Object> overview(HttpServletRequest request){
        adminId(request);
        Map<String,Object> users=one("SELECT COUNT(*) AS total,SUM(CASE WHEN is_active=1 THEN 1 ELSE 0 END) AS active,SUM(CASE WHEN is_active=0 THEN 1 ELSE 0 END) AS suspended FROM users");
        Map<String,Object> tasks=one("SELECT COUNT(*) AS total,SUM(CASE WHEN status='done' THEN 1 ELSE 0 END) AS completed,SUM(CASE WHEN status='in_progress' THEN 1 ELSE 0 END) AS inProgress FROM tasks WHERE deleted_at IS NULL");
        List<Map<String,Object>> audit=jdbc.queryForList("""
            SELECT a.id,a.event_type AS eventType,a.details,a.created_at AS createdAt,
            u.name AS actorName,t.name AS targetName
            FROM audit_events a LEFT JOIN users u ON u.id=a.actor_user_id LEFT JOIN users t ON t.id=a.target_user_id
            ORDER BY a.created_at DESC LIMIT 30
            """);
        return map("users",users,"tasks",tasks,"sprintCount",count("SELECT COUNT(*) FROM sprints"),
            "templateCount",count("SELECT COUNT(*) FROM sprint_templates WHERE published=1"),
            "maxWipLimit",workspace.getMaxWipLimit(),"audit",audit);
    }

    @GetMapping("/users")
    public Map<String,Object> users(HttpServletRequest request){
        adminId(request);
        return map("users",jdbc.queryForList("""
            SELECT id,username,email,name,role,is_active AS active,email_verified AS emailVerified,
            created_at AS createdAt,onboarded_at AS onboardedAt
            FROM users ORDER BY created_at DESC
            """));
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createUser(HttpServletRequest request,@RequestBody Map<String,Object> body){
        String admin=adminId(request);
        String name=value(body,"name","").trim(),email=value(body,"email","").trim().toLowerCase(Locale.ROOT);
        String password=value(body,"password","");
        String role=value(body,"role","USER").toUpperCase(Locale.ROOT);
        if(name.length()<2||!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"))throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"Enter a valid name and email address.");
        if(password.length()<8)throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"The initial password must contain at least 8 characters.");
        if(!Set.of("USER","ADMIN").contains(role))throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"Role must be USER or ADMIN.");
        if(!jdbc.queryForList("SELECT id FROM users WHERE lower(email)=lower(?)",email).isEmpty())throw new ApiException(HttpStatus.CONFLICT,"An account with that email already exists.");
        String username=email.substring(0,email.indexOf('@')).replaceAll("[^a-zA-Z0-9._-]","");
        if(username.isBlank())username="user";
        String base=username;int index=1;
        while(!jdbc.queryForList("SELECT id FROM users WHERE lower(username)=lower(?)",username).isEmpty())username=base+(index++);
        String id=auth.newId(),ts=auth.now();
        // Re-use the standard password encoder through the AuthService reset operation after account insert.
        jdbc.update("INSERT INTO users(id,username,email,password_hash,name,role,is_active,email_verified,created_at) VALUES(?,?,?,?,?,?,1,1,?)",
            id,username,email,"!",name,role,ts);
        jdbc.update("INSERT INTO user_preferences(user_id) VALUES(?)",id);
        auth.setPassword(id,password);
        auth.audit(admin,id,"USER_CREATED","Created "+email+" ("+role+")");
        return map("user",auth.publicUser(id));
    }

    @PatchMapping("/users/{id}/status")
    public Map<String,Object> updateUserStatus(HttpServletRequest request,@PathVariable String id,@RequestBody Map<String,Object> body){
        String admin=adminId(request);
        if(admin.equals(id))throw new ApiException(HttpStatus.CONFLICT,"You cannot suspend your own administrator account.");
        Map<String,Object> target=one("SELECT id,email FROM users WHERE id=?",id);
        if(target==null)throw new ApiException(HttpStatus.NOT_FOUND,"That account is not available.");
        boolean active=Boolean.parseBoolean(String.valueOf(body.getOrDefault("active",true)));
        jdbc.update("UPDATE users SET is_active=? WHERE id=?",active?1:0,id);
        if(!active)jdbc.update("DELETE FROM sessions WHERE user_id=?",id);
        auth.audit(admin,id,active?"USER_REACTIVATED":"USER_SUSPENDED",String.valueOf(target.get("email")));
        return map("user",auth.publicUser(id));
    }

    @PostMapping("/users/{id}/reset-password")
    public Map<String,Object> resetUserPassword(HttpServletRequest request,@PathVariable String id,@RequestBody(required=false) Map<String,Object> body){
        String admin=adminId(request);
        if(one("SELECT id FROM users WHERE id=?",id)==null)throw new ApiException(HttpStatus.NOT_FOUND,"That account is not available.");
        String password=value(body==null?Map.of():body,"password","");
        if(password.isBlank()){
            String alphabet="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#";
            StringBuilder generated=new StringBuilder();
            for(int i=0;i<14;i++)generated.append(alphabet.charAt(random.nextInt(alphabet.length())));
            password=generated.toString();
        }
        if(password.length()<8)throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"Use at least 8 characters for the new password.");
        auth.setPassword(id,password);
        auth.clearSessions(id);
        auth.audit(admin,id,"USER_PASSWORD_RESET","Administrator reset the account password");
        return map("ok",true,"temporaryPassword",password);
    }

    @GetMapping("/templates")
    public Map<String,Object> templates(HttpServletRequest request){
        adminId(request);
        List<Map<String,Object>> rows=jdbc.queryForList("""
            SELECT id,title,description,duration_days AS durationDays,default_tasks_json AS defaultTasksJson,
            published,created_at AS createdAt,updated_at AS updatedAt
            FROM sprint_templates ORDER BY created_at DESC
            """);
        List<Map<String,Object>> result=new ArrayList<>();
        for(var r:rows){
            Object tasks;try{tasks=mapper.readValue(String.valueOf(r.get("defaultTasksJson")),new TypeReference<List<Map<String,Object>>>(){});}catch(Exception ex){tasks=List.of();}
            result.add(map("id",r.get("id"),"title",r.get("title"),"description",r.get("description"),"durationDays",r.get("durationDays"),
                "defaultTasks",tasks,"published",r.get("published"),"createdAt",r.get("createdAt"),"updatedAt",r.get("updatedAt")));
        }
        return map("templates",result);
    }

    @PostMapping("/templates")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> publishTemplate(HttpServletRequest request,@RequestBody Map<String,Object> body){
        String admin=adminId(request);
        String title=value(body,"title","").trim();
        int duration;
        try{duration=Integer.parseInt(String.valueOf(body.getOrDefault("durationDays",7)));}
        catch(Exception ex){throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"durationDays must be a number.");}
        if(title.isBlank())throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"A template title is required.");
        if(duration<1||duration>180)throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"Template duration must be between 1 and 180 days.");
        Object rawTasks=body.getOrDefault("defaultTasks",List.of());
        if(!(rawTasks instanceof List<?>))throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"defaultTasks must be a list.");
        String tasksJson;try{tasksJson=mapper.writeValueAsString(rawTasks);}catch(Exception ex){throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"The default task list is invalid.");}
        String id=auth.newId(),ts=auth.now();
        jdbc.update("INSERT INTO sprint_templates(id,created_by_admin_id,title,description,duration_days,default_tasks_json,published,created_at,updated_at) VALUES(?,?,?,?,?,?,1,?,?)",
            id,admin,title,value(body,"description",null),duration,tasksJson,ts,ts);
        auth.audit(admin,null,"SPRINT_TEMPLATE_PUBLISHED",title);
        return map("template",map("id",id,"title",title,"description",value(body,"description",null),"durationDays",duration,"defaultTasks",rawTasks,"published",true));
    }

    @DeleteMapping("/templates/{id}")
    public Map<String,Object> deleteTemplate(HttpServletRequest request,@PathVariable String id){
        String admin=adminId(request);
        Map<String,Object> row=one("SELECT title FROM sprint_templates WHERE id=?",id);
        if(row==null)throw new ApiException(HttpStatus.NOT_FOUND,"That template is not available.");
        jdbc.update("DELETE FROM sprint_templates WHERE id=?",id);
        auth.audit(admin,null,"SPRINT_TEMPLATE_DELETED",String.valueOf(row.get("title")));
        return map("ok",true);
    }
}
