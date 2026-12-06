package com.orbitplanner;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

import static com.orbitplanner.AuthService.map;

@RestController
@RequestMapping("/api/me")
public class MeController {
    private final AuthService auth;
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;
    private static final Map<String,String> FIELD_MAP=Map.ofEntries(
        Map.entry("theme","theme"),Map.entry("language","language"),Map.entry("timezone","timezone"),
        Map.entry("weekStart","week_start"),Map.entry("dateFormat","date_format"),Map.entry("workStyle","work_style"),
        Map.entry("workStart","work_start"),Map.entry("workEnd","work_end"),Map.entry("role","role"),
        Map.entry("teamSize","team_size"),Map.entry("bio","bio"),Map.entry("emailNotifications","email_notifications"),
        Map.entry("inAppNotifications","in_app_notifications"),Map.entry("reminderLeadMinutes","reminder_lead_minutes"),
        Map.entry("density","density"),Map.entry("reduceMotion","reduce_motion"),Map.entry("accent","accent")
    );

    public MeController(AuthService auth,JdbcTemplate jdbc,ObjectMapper mapper){this.auth=auth;this.jdbc=jdbc;this.mapper=mapper;}

    private String uid(HttpServletRequest request){return auth.requireUserId(request);}
    private void savePreferences(String userId,Map<String,Object> input){
        List<String> sets=new ArrayList<>();List<Object> values=new ArrayList<>();
        for(var entry:FIELD_MAP.entrySet()){
            if(!input.containsKey(entry.getKey()))continue;
            Object value=input.get(entry.getKey());
            if(value instanceof Boolean flag)value=flag?1:0;
            if(entry.getKey().equals("weekStart")||entry.getKey().equals("reminderLeadMinutes")) {
                try{value=Integer.parseInt(String.valueOf(value));}catch(Exception ex){throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"A numeric preference has an invalid value.");}
            }
            sets.add(entry.getValue()+"=?");values.add(value);
        }
        if(input.containsKey("goals")){
            try{sets.add("goals=?");values.add(mapper.writeValueAsString(input.get("goals")==null?List.of():input.get("goals")));}
            catch(Exception ex){throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"Goals must be a list.");}
        }
        if(!sets.isEmpty()){values.add(userId);jdbc.update("UPDATE user_preferences SET "+String.join(",",sets)+" WHERE user_id=?",values.toArray());}
    }

    @PatchMapping("/profile")
    public Map<String,Object> profile(HttpServletRequest request,@RequestBody Map<String,Object> body){
        String userId=uid(request),name=String.valueOf(body.getOrDefault("name","")).trim();
        if(name.length()<2||name.length()>80)throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"Enter a name between 2 and 80 characters.");
        jdbc.update("UPDATE users SET name=? WHERE id=?",name,userId);
        return map("user",auth.publicUser(userId));
    }

    @PatchMapping("/preferences")
    public Map<String,Object> preferences(HttpServletRequest request,@RequestBody Map<String,Object> body){
        String userId=uid(request);savePreferences(userId,body);return map("user",auth.publicUser(userId));
    }

    @PostMapping("/onboarding")
    public Map<String,Object> onboarding(HttpServletRequest request,@RequestBody(required=false) Map<String,Object> body){
        String userId=uid(request);
        if(body!=null&&body.get("preferences") instanceof Map<?,?> raw){
            Map<String,Object> preferences=new LinkedHashMap<>();
            raw.forEach((k,v)->preferences.put(String.valueOf(k),v));
            savePreferences(userId,preferences);
        }
        jdbc.update("UPDATE users SET onboarded_at=COALESCE(onboarded_at,?) WHERE id=?",java.time.Instant.now().toString(),userId);
        return map("user",auth.publicUser(userId));
    }

    @GetMapping("/export")
    public Map<String,Object> export(HttpServletRequest request){
        String userId=uid(request);
        return map("exportedAt",java.time.Instant.now().toString(),"profile",auth.publicUser(userId),
            "projects",jdbc.queryForList("SELECT id,name,description,color,icon,deadline,status,created_at AS createdAt FROM projects WHERE user_id=?",userId),
            "tasks",jdbc.queryForList("SELECT id,project_id AS projectId,category_id AS categoryId,sprint_id AS sprintId,parent_id AS parentId,title,subject,description,notes,status,priority,due_date AS dueDate,due_time AS dueTime,reminder_at AS reminderAt,recurrence,completed_at AS completedAt,archived_at AS archivedAt,deleted_at AS deletedAt,created_at AS createdAt FROM tasks WHERE user_id=?",userId),
            "categories",jdbc.queryForList("SELECT id,name,color FROM categories WHERE user_id=?",userId),
            "tags",jdbc.queryForList("SELECT id,name FROM tags WHERE user_id=?",userId),
            "sprints",jdbc.queryForList("SELECT id,title,start_date AS startDate,end_date AS endDate,status FROM sprints WHERE user_id=?",userId),
            "focusSessions",jdbc.queryForList("SELECT mode,duration_minutes AS durationMinutes,completed,started_at AS startedAt,ended_at AS endedAt FROM focus_sessions WHERE user_id=?",userId));
    }
}
