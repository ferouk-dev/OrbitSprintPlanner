package com.orbitplanner;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.*;
import java.time.format.DateTimeParseException;
import java.util.*;

import static com.orbitplanner.AuthService.map;

@RestController
public class WorkspaceController {
    private final AuthService auth;
    private final WorkspaceService workspace;
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;
    private final GeminiAgentService gemini;

    public WorkspaceController(AuthService auth, WorkspaceService workspace,
                               JdbcTemplate jdbc, ObjectMapper mapper, GeminiAgentService gemini) {
        this.auth=auth; this.workspace=workspace; this.jdbc=jdbc; this.mapper=mapper; this.gemini=gemini;
    }

    private String user(HttpServletRequest request){return auth.requireUserId(request);}
    private Map<String,Object> one(String sql,Object...args){List<Map<String,Object>> r=jdbc.queryForList(sql,args);return r.isEmpty()?null:r.get(0);}
    private int count(String sql,Object...args){Integer n=jdbc.queryForObject(sql,Integer.class,args);return n==null?0:n;}
    private String now(){return workspace.now();}
    private static String val(Map<String,Object> body,String key,String fallback){Object v=body.get(key);return v==null?fallback:String.valueOf(v);}
    private static int intVal(Object v,int fallback){try{return v==null?fallback:Integer.parseInt(String.valueOf(v));}catch(Exception ex){return fallback;}}
    private static boolean bool(Object v,boolean fallback){return v==null?fallback:Boolean.parseBoolean(String.valueOf(v));}

    // Public landing-page counters
    @GetMapping("/api/public/stats")
    public Map<String,Object> publicStats(){
        return map("tasksCompleted",count("SELECT COUNT(*) FROM tasks WHERE status='done' AND deleted_at IS NULL"),
            "focusMinutes",Optional.ofNullable(jdbc.queryForObject("SELECT COALESCE(SUM(duration_minutes),0) FROM focus_sessions WHERE mode='focus' AND completed=1",Long.class)).orElse(0L),
            "tasksCreated",count("SELECT COUNT(*) FROM tasks"));
    }

    // Tasks
    @GetMapping("/api/tasks")
    public Map<String,Object> tasks(HttpServletRequest request,@RequestParam Map<String,String> params){
        return workspace.listTasks(user(request),params);
    }
    @PostMapping("/api/tasks")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createTask(HttpServletRequest request,@RequestBody Map<String,Object> body){
        return map("task",workspace.createTask(user(request),body));
    }
    @GetMapping("/api/tasks/{id}")
    public Map<String,Object> task(HttpServletRequest request,@PathVariable String id){
        return map("task",workspace.getTask(user(request),id));
    }
    @PatchMapping("/api/tasks/{id}")
    public Map<String,Object> updateTask(HttpServletRequest request,@PathVariable String id,@RequestBody Map<String,Object> body){
        return map("task",workspace.updateTask(user(request),id,body));
    }
    @PostMapping("/api/tasks/{id}/complete")
    public Map<String,Object> completeTask(HttpServletRequest request,@PathVariable String id,@RequestBody(required=false) Map<String,Object> body){
        boolean completed=body==null||!Boolean.FALSE.equals(body.get("completed"));
        return workspace.completeTask(user(request),id,completed);
    }
    @PostMapping("/api/tasks/{id}/{action:archive|unarchive|restore}")
    public Map<String,Object> taskAction(HttpServletRequest request,@PathVariable String id,@PathVariable String action){
        return workspace.taskAction(user(request),id,action);
    }
    @DeleteMapping("/api/tasks/{id}")
    public Map<String,Object> deleteTask(HttpServletRequest request,@PathVariable String id){
        return workspace.deleteTask(user(request),id,false);
    }
    @DeleteMapping("/api/tasks/{id}/permanent")
    public Map<String,Object> permanentDeleteTask(HttpServletRequest request,@PathVariable String id){
        return workspace.deleteTask(user(request),id,true);
    }
    @PostMapping("/api/tasks/{id}/duplicate")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> duplicateTask(HttpServletRequest request,@PathVariable String id){
        return workspace.duplicateTask(user(request),id);
    }

    // Projects
    @GetMapping("/api/projects")
    public Map<String,Object> projects(HttpServletRequest request,@RequestParam(defaultValue="false") boolean includeArchived){
        return workspace.listProjects(user(request),includeArchived);
    }
    @PostMapping("/api/projects")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createProject(HttpServletRequest request,@RequestBody Map<String,Object> body){
        return workspace.createProject(user(request),body);
    }
    @GetMapping("/api/projects/{id}")
    public Map<String,Object> project(HttpServletRequest request,@PathVariable String id){
        return workspace.getProject(user(request),id);
    }
    @PatchMapping("/api/projects/{id}")
    public Map<String,Object> updateProject(HttpServletRequest request,@PathVariable String id,@RequestBody Map<String,Object> body){
        return workspace.updateProject(user(request),id,body);
    }
    @DeleteMapping("/api/projects/{id}")
    public Map<String,Object> deleteProject(HttpServletRequest request,@PathVariable String id){
        return workspace.deleteProject(user(request),id);
    }

    // Categories & tags
    @GetMapping("/api/taxonomy")
    public Map<String,Object> taxonomy(HttpServletRequest request){return workspace.taxonomy(user(request));}
    @GetMapping("/api/taxonomy/tags")
    public Map<String,Object> tags(HttpServletRequest request){return map("tags",workspace.taxonomy(user(request)).get("tags"));}
    @PostMapping("/api/taxonomy/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createCategory(HttpServletRequest request,@RequestBody Map<String,Object> body){return workspace.createCategory(user(request),body);}
    @PatchMapping("/api/taxonomy/categories/{id}")
    public Map<String,Object> updateCategory(HttpServletRequest request,@PathVariable String id,@RequestBody Map<String,Object> body){return workspace.updateCategory(user(request),id,body);}
    @DeleteMapping("/api/taxonomy/categories/{id}")
    public Map<String,Object> deleteCategory(HttpServletRequest request,@PathVariable String id){return workspace.deleteCategory(user(request),id);}
    @PostMapping("/api/taxonomy/tags")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createTag(HttpServletRequest request,@RequestBody Map<String,Object> body){return workspace.createTag(user(request),body);}
    @DeleteMapping("/api/taxonomy/tags/{id}")
    public Map<String,Object> deleteTag(HttpServletRequest request,@PathVariable String id){return workspace.deleteTag(user(request),id);}

    // Notifications
    @GetMapping("/api/notifications")
    public Map<String,Object> notifications(HttpServletRequest request){return workspace.notifications(user(request));}
    @PatchMapping("/api/notifications/{id}/read")
    public Map<String,Object> readNotification(HttpServletRequest request,@PathVariable String id){
        String uid=user(request);jdbc.update("UPDATE notifications SET read_at=COALESCE(read_at,?) WHERE id=? AND user_id=?",now(),id,uid);return workspace.notifications(uid);
    }
    @PostMapping("/api/notifications/read-all")
    public Map<String,Object> readAll(HttpServletRequest request){
        String uid=user(request);jdbc.update("UPDATE notifications SET read_at=? WHERE user_id=? AND read_at IS NULL",now(),uid);return workspace.notifications(uid);
    }
    @DeleteMapping("/api/notifications/{id}")
    public Map<String,Object> removeNotification(HttpServletRequest request,@PathVariable String id){
        String uid=user(request);jdbc.update("DELETE FROM notifications WHERE id=? AND user_id=?",id,uid);return workspace.notifications(uid);
    }

    // Focus sessions and statistics
    @GetMapping("/api/focus")
    public Map<String,Object> focus(HttpServletRequest request){
        String uid=user(request);
        List<Map<String,Object>> sessions=jdbc.queryForList("""
            SELECT f.id,f.mode,f.duration_minutes AS durationMinutes,f.completed,f.started_at AS startedAt,
                   f.ended_at AS endedAt,f.ended_on AS endedOn,f.task_id AS taskId,t.title AS taskTitle
            FROM focus_sessions f LEFT JOIN tasks t ON t.id=f.task_id
            WHERE f.user_id=? ORDER BY f.ended_at DESC LIMIT 25
            """,uid);
        return map("sessions",sessions,"stats",focusStats(uid));
    }
    @PostMapping("/api/focus")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> saveFocus(HttpServletRequest request,@RequestBody Map<String,Object> body){
        String uid=user(request);
        int minutes=intVal(body.get("durationMinutes"),0);
        if(minutes<1||minutes>600)throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"Session duration must be between 1 and 600 minutes.");
        String mode=val(body,"mode","focus");
        if(!Set.of("focus","short_break","long_break","break").contains(mode))throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"Unknown focus session mode.");
        String taskId=val(body,"taskId",null);
        if(taskId!=null&&count("SELECT COUNT(*) FROM tasks WHERE id=? AND user_id=?",taskId,uid)==0)throw new ApiException(HttpStatus.NOT_FOUND,"That task is not available.");
        Instant ended=Instant.now(),started=ended.minus(Duration.ofMinutes(minutes));
        try{if(body.get("startedAt")!=null)started=Instant.parse(String.valueOf(body.get("startedAt")));}catch(Exception ex){throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"startedAt must be a valid ISO date-time.");}
        boolean completed=bool(body.get("completed"),true);
        jdbc.update("INSERT INTO focus_sessions(id,user_id,task_id,mode,duration_minutes,completed,started_at,ended_at,ended_on) VALUES(?,?,?,?,?,?,?,?,?)",
            UUID.randomUUID().toString(),uid,taskId,mode,minutes,completed?1:0,started.toString(),ended.toString(),LocalDate.now(ZoneId.of("Africa/Tunis")).toString());
        List<Map<String,Object>> sessions=jdbc.queryForList("""
            SELECT f.id,f.mode,f.duration_minutes AS durationMinutes,f.completed,f.started_at AS startedAt,
                   f.ended_at AS endedAt,f.ended_on AS endedOn,f.task_id AS taskId,t.title AS taskTitle
            FROM focus_sessions f LEFT JOIN tasks t ON t.id=f.task_id
            WHERE f.user_id=? ORDER BY f.ended_at DESC LIMIT 25
            """,uid);
        return map("sessions",sessions,"stats",focusStats(uid),"savedAt",now());
    }

    private Map<String,Object> focusStats(String uid){
        String today=LocalDate.now(ZoneId.of("Africa/Tunis")).toString();
        String week=LocalDate.now(ZoneId.of("Africa/Tunis")).minusDays(6).toString();
        Map<String,Object> d=one("SELECT COALESCE(SUM(duration_minutes),0) AS minutes,COUNT(*) AS sessions FROM focus_sessions WHERE user_id=? AND mode='focus' AND completed=1 AND ended_on=?",uid,today);
        Map<String,Object> w=one("SELECT COALESCE(SUM(duration_minutes),0) AS minutes,COUNT(*) AS sessions FROM focus_sessions WHERE user_id=? AND mode='focus' AND completed=1 AND ended_on>=?",uid,week);
        Map<String,Object> t=one("SELECT COALESCE(SUM(duration_minutes),0) AS minutes,COUNT(*) AS sessions FROM focus_sessions WHERE user_id=? AND mode='focus' AND completed=1",uid);
        return map("todayMinutes",d.get("minutes"),"todaySessions",d.get("sessions"),"weekMinutes",w.get("minutes"),
            "weekSessions",w.get("sessions"),"totalMinutes",t.get("minutes"),"totalSessions",t.get("sessions"),
            "streak",streak(uid,today));
    }

    // Analytics
    @GetMapping("/api/analytics")
    public Map<String,Object> analytics(HttpServletRequest request,@RequestParam(defaultValue="7") int days){
        String uid=user(request);
        if(!Set.of(7,30,90).contains(days))days=7;
        LocalDate end=LocalDate.now(ZoneId.of("Africa/Tunis")),start=end.minusDays(days-1);
        Map<String,Integer> completed=new HashMap<>(),created=new HashMap<>(),focus=new HashMap<>();
        for(var r:jdbc.queryForList("SELECT completed_on AS day,COUNT(*) AS total FROM tasks WHERE user_id=? AND completed_on>=? AND deleted_at IS NULL GROUP BY completed_on",uid,start.toString()))completed.put(String.valueOf(r.get("day")),((Number)r.get("total")).intValue());
        for(var r:jdbc.queryForList("SELECT created_on AS day,COUNT(*) AS total FROM tasks WHERE user_id=? AND created_on>=? AND deleted_at IS NULL AND parent_id IS NULL GROUP BY created_on",uid,start.toString()))created.put(String.valueOf(r.get("day")),((Number)r.get("total")).intValue());
        for(var r:jdbc.queryForList("SELECT ended_on AS day,COALESCE(SUM(duration_minutes),0) AS minutes FROM focus_sessions WHERE user_id=? AND mode='focus' AND completed=1 AND ended_on>=? GROUP BY ended_on",uid,start.toString()))focus.put(String.valueOf(r.get("day")),((Number)r.get("minutes")).intValue());
        List<Map<String,Object>> daily=new ArrayList<>();
        for(LocalDate d=start;!d.isAfter(end);d=d.plusDays(1)){String key=d.toString();daily.add(map("date",key,"completed",completed.getOrDefault(key,0),"created",created.getOrDefault(key,0),"focusMinutes",focus.getOrDefault(key,0)));}
        String today=end.toString();
        Map<String,Object> totals=one("""
            SELECT COUNT(*) AS total,SUM(CASE WHEN status='done' THEN 1 ELSE 0 END) AS completed,
            SUM(CASE WHEN status!='done' AND due_date IS NOT NULL AND due_date<? THEN 1 ELSE 0 END) AS overdue,
            SUM(CASE WHEN status!='done' AND due_date=? THEN 1 ELSE 0 END) AS dueToday
            FROM tasks WHERE user_id=? AND deleted_at IS NULL AND archived_at IS NULL AND parent_id IS NULL
            """,today,today,uid);
        List<Map<String,Object>> byPriority=jdbc.queryForList("""
            SELECT priority,COUNT(*) AS total,SUM(CASE WHEN status='done' THEN 1 ELSE 0 END) AS completed
            FROM tasks WHERE user_id=? AND deleted_at IS NULL AND archived_at IS NULL AND parent_id IS NULL GROUP BY priority
            """,uid);
        List<Map<String,Object>> byProject=jdbc.queryForList("""
            SELECT p.id,p.name,p.color,COUNT(t.id) AS total,SUM(CASE WHEN t.status='done' THEN 1 ELSE 0 END) AS completed
            FROM projects p LEFT JOIN tasks t ON t.project_id=p.id AND t.deleted_at IS NULL AND t.archived_at IS NULL AND t.parent_id IS NULL
            WHERE p.user_id=? AND p.status='active' GROUP BY p.id ORDER BY total DESC LIMIT 6
            """,uid);
        int total=intVal(totals.get("total"),0),done=intVal(totals.get("completed"),0);
        int focusTotal=daily.stream().mapToInt(x->intVal(x.get("focusMinutes"),0)).sum();
        return map("range",days,"today",today,"totals",map("total",total,"completed",done,"pending",total-done,
            "overdue",intVal(totals.get("overdue"),0),"dueToday",intVal(totals.get("dueToday"),0),
            "completionRate",total==0?0:done/(double)total,"focusMinutes",focusTotal,"streak",streak(uid,today)),
            "daily",daily,"byPriority",byPriority,"byProject",byProject);
    }

    private int streak(String uid,String today){
        Set<String> days=new HashSet<>();
        for(var row:jdbc.queryForList("""
            SELECT completed_on AS day FROM tasks WHERE user_id=? AND completed_on IS NOT NULL AND deleted_at IS NULL
            UNION SELECT ended_on AS day FROM focus_sessions WHERE user_id=? AND mode='focus' AND completed=1
            """,uid,uid))days.add(String.valueOf(row.get("day")));
        LocalDate d=LocalDate.parse(today);
        if(!days.contains(d.toString()))d=d.minusDays(1);
        int streak=0;
        while(days.contains(d.toString())){streak++;d=d.minusDays(1);}
        return streak;
    }

    // Search
    @GetMapping("/api/search")
    public Map<String,Object> search(HttpServletRequest request,@RequestParam(defaultValue="") String q){
        String uid=user(request),query=q.trim();
        if(query.length()<2)return map("query",query,"tasks",List.of(),"projects",List.of());
        String like="%"+query+"%";
        List<Map<String,Object>> tasks=jdbc.queryForList("""
            SELECT t.id,t.title,t.status,t.priority,t.due_date AS dueDate,t.project_id AS projectId,
            p.name AS projectName,p.color AS projectColor
            FROM tasks t LEFT JOIN projects p ON p.id=t.project_id
            WHERE t.user_id=? AND t.deleted_at IS NULL AND t.archived_at IS NULL
            AND (t.title LIKE ? OR t.description LIKE ? OR t.notes LIKE ? OR t.subject LIKE ?)
            ORDER BY t.updated_at DESC LIMIT 12
            """,uid,like,like,like,like);
        List<Map<String,Object>> projects=jdbc.queryForList("SELECT id,name,color,icon,status FROM projects WHERE user_id=? AND name LIKE ? ORDER BY updated_at DESC LIMIT 8",uid,like);
        return map("query",query,"tasks",tasks,"projects",projects);
    }

    // Sprints and template catalogue
    @GetMapping("/api/sprints")
    public Map<String,Object> sprints(HttpServletRequest request){return workspace.listSprints(user(request));}
    @PostMapping("/api/sprints")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createSprint(HttpServletRequest request,@RequestBody Map<String,Object> body){return workspace.createSprint(user(request),body);}
    @GetMapping("/api/sprints/{id}")
    public Map<String,Object> sprint(HttpServletRequest request,@PathVariable String id){return workspace.getSprint(user(request),id);}
    @DeleteMapping("/api/sprints/{id}")
    public Map<String,Object> deleteSprint(HttpServletRequest request,@PathVariable String id){return workspace.deleteSprint(user(request),id);}

    @GetMapping("/api/sprint-templates")
    public Map<String,Object> sprintTemplates(HttpServletRequest request){
        user(request);
        List<Map<String,Object>> rows=jdbc.queryForList("SELECT id,title,description,duration_days AS durationDays,default_tasks_json AS defaultTasksJson,created_at AS createdAt FROM sprint_templates WHERE published=1 ORDER BY created_at DESC");
        List<Map<String,Object>> templates=new ArrayList<>();
        for(var row:rows){Object tasks;try{tasks=mapper.readValue(String.valueOf(row.get("defaultTasksJson")),new TypeReference<List<Map<String,Object>>>(){});}catch(Exception ex){tasks=List.of();}
            templates.add(map("id",row.get("id"),"title",row.get("title"),"description",row.get("description"),"durationDays",row.get("durationDays"),"defaultTasks",tasks,"createdAt",row.get("createdAt")));}
        return map("templates",templates);
    }
    @PostMapping("/api/sprints/from-template")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Map<String,Object> createSprintFromTemplate(HttpServletRequest request,@RequestBody Map<String,Object> body){
        String uid=user(request),templateId=val(body,"templateId","");
        Map<String,Object> template=one("SELECT * FROM sprint_templates WHERE id=? AND published=1",templateId);
        if(template==null)throw new ApiException(HttpStatus.NOT_FOUND,"That sprint template is not available.");
        String start=val(body,"startDate",LocalDate.now(ZoneId.of("Africa/Tunis")).toString());
        LocalDate startDate;
        try { startDate=LocalDate.parse(start); }
        catch(DateTimeParseException ex) { throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"Sprint dates must use YYYY-MM-DD."); }
        int days=intVal(template.get("duration_days"),7);
        String end=startDate.plusDays(days-1).toString();
        Map<String,Object> created=workspace.createSprint(uid,map("title",val(body,"title",String.valueOf(template.get("title"))),"startDate",start,"endDate",end,"templateId",templateId));
        @SuppressWarnings("unchecked") Map<String,Object> sprint=(Map<String,Object>)created.get("sprint");
        String sprintId=String.valueOf(sprint.get("id"));
        try{
            List<Map<String,Object>> tasks=mapper.readValue(String.valueOf(template.get("default_tasks_json")),new TypeReference<List<Map<String,Object>>>(){});
            for(var task:tasks){
                Map<String,Object> taskInput=new LinkedHashMap<>(task);
                taskInput.put("sprintId",sprintId);
                if(!taskInput.containsKey("dueDate"))taskInput.put("dueDate",start);
                workspace.createTask(uid,taskInput);
            }
        }catch(ApiException ex){throw ex;}catch(Exception ex){throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR,"The selected sprint template could not be read.");}
        return workspace.getSprint(uid,sprintId);
    }

    // Gemini-backed assistant. API keys are read only from the backend environment.
    @GetMapping("/api/agent/status")
    public Map<String,Object> agentStatus(HttpServletRequest request){user(request);return map("configured",gemini.isConfigured(),"provider",gemini.isConfigured()?"gemini":null,"model",gemini.isConfigured()?gemini.model():"");}
    @GetMapping("/api/agent/threads")
    public Map<String,Object> agentThreads(HttpServletRequest request){
        String uid=user(request);
        List<Map<String,Object>> threads=jdbc.queryForList("""
            SELECT a.id,a.title,a.created_at AS createdAt,a.updated_at AS updatedAt,
            (SELECT content FROM agent_messages m WHERE m.thread_id=a.id AND m.role='assistant' ORDER BY m.rowid DESC LIMIT 1) AS preview
            FROM agent_threads a WHERE a.user_id=? ORDER BY a.updated_at DESC LIMIT 40
            """,uid);
        return map("threads",threads);
    }
    @PostMapping("/api/agent/threads")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String,Object> createAgentThread(HttpServletRequest request){
        String uid=user(request),id=UUID.randomUUID().toString(),ts=now();
        jdbc.update("INSERT INTO agent_threads(id,user_id,title,created_at,updated_at) VALUES(?,?, 'New conversation',?,?)",id,uid,ts,ts);
        return map("thread",agentThread(uid,id));
    }
    @GetMapping("/api/agent/threads/{id}")
    public Map<String,Object> readAgentThread(HttpServletRequest request,@PathVariable String id){
        String uid=user(request);Map<String,Object> thread=agentThread(uid,id);
        List<Map<String,Object>> messages=jdbc.queryForList("SELECT id,role,content,actions,created_at AS createdAt FROM agent_messages WHERE thread_id=? AND role!='tool' ORDER BY rowid",id);
        for(var m:messages){try{m.put("actions",mapper.readValue(String.valueOf(m.get("actions")),new TypeReference<List<String>>(){}));}catch(Exception ex){m.put("actions",List.of());}}
        return map("thread",thread,"messages",messages);
    }
    @DeleteMapping("/api/agent/threads/{id}")
    public Map<String,Object> deleteAgentThread(HttpServletRequest request,@PathVariable String id){
        String uid=user(request);agentThread(uid,id);jdbc.update("DELETE FROM agent_threads WHERE id=? AND user_id=?",id,uid);return map("ok",true);
    }
    @PostMapping("/api/agent/messages")
    public Map<String,Object> sendAgentMessage(HttpServletRequest request,@RequestBody Map<String,Object> body){
        return gemini.send(user(request), body);
    }
    private Map<String,Object> agentThread(String uid,String id){
        Map<String,Object> row=one("SELECT id,title,created_at AS createdAt,updated_at AS updatedAt FROM agent_threads WHERE id=? AND user_id=?",id,uid);
        if(row==null)throw new ApiException(HttpStatus.NOT_FOUND,"That conversation is not available.");return row;
    }
}
