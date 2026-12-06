package com.orbitplanner;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.format.DateTimeParseException;
import java.util.*;

import static com.orbitplanner.AuthService.map;

@Service
public class WorkspaceService {
    private static final ZoneId ZONE = ZoneId.of("Africa/Tunis");
    private final JdbcTemplate jdbc;
    private final AuthService auth;

    public WorkspaceService(JdbcTemplate jdbc, AuthService auth) {
        this.jdbc = jdbc;
        this.auth = auth;
    }

    public String now() { return Instant.now().toString(); }
    public String today() { return LocalDate.now(ZONE).toString(); }
    public String newId() { return UUID.randomUUID().toString(); }

    private Map<String,Object> one(String sql, Object... args) {
        List<Map<String,Object>> rows = jdbc.queryForList(sql,args);
        return rows.isEmpty() ? null : rows.get(0);
    }
    private int count(String sql,Object... args) {
        Integer value=jdbc.queryForObject(sql,Integer.class,args);
        return value==null?0:value;
    }
    private static String s(Object value) { return value==null?null:String.valueOf(value); }
    private static int n(Object value) { return value instanceof Number v?v.intValue():0; }
    private static boolean b(Object value) { return n(value)!=0; }
    private static String str(Map<String,Object> body,String key,String fallback) {
        Object v=body.get(key); return v==null?fallback:String.valueOf(v);
    }
    private static boolean has(Map<String,Object> body,String key) { return body.containsKey(key); }

    // ---------------------------------------------------------------- tasks
    public Map<String,Object> listTasks(String userId, Map<String,String> query) {
        List<String> where=new ArrayList<>();
        List<Object> args=new ArrayList<>();
        where.add("t.user_id=?"); args.add(userId);
        String lifecycle=query.get("lifecycle");
        if(lifecycle==null) lifecycle=query.get("scope");
        if ("archived".equals(lifecycle)) where.add("t.archived_at IS NOT NULL AND t.deleted_at IS NULL");
        else if ("trash".equals(lifecycle)) where.add("t.deleted_at IS NOT NULL");
        else {
            where.add("t.deleted_at IS NULL");
            if (!"true".equals(query.get("includeArchived"))) where.add("t.archived_at IS NULL");
        }
        String view=query.get("view");
        if ("today".equals(view)) { where.add("t.due_date=?"); args.add(today()); }
        else if ("upcoming".equals(view)) { where.add("t.due_date>? AND t.status!='done'"); args.add(today()); }
        else if ("open".equals(view)) where.add("t.status!='done'");
        filter(query,where,args,"status","t.status");
        filter(query,where,args,"priority","t.priority");
        filter(query,where,args,"projectId","t.project_id");
        filter(query,where,args,"categoryId","t.category_id");
        filter(query,where,args,"sprintId","t.sprint_id");
        filter(query,where,args,"from","t.due_date",">=");
        filter(query,where,args,"to","t.due_date","<=");
        String q=query.get("q");
        if(q!=null && !q.isBlank()){ where.add("(t.title LIKE ? OR t.description LIKE ? OR t.notes LIKE ? OR t.subject LIKE ?)"); String like="%"+q.trim()+"%"; args.add(like);args.add(like);args.add(like);args.add(like);}
        String tagId=query.get("tagId");
        if(tagId!=null&&!tagId.isBlank()){where.add("EXISTS(SELECT 1 FROM task_tags tt WHERE tt.task_id=t.id AND tt.tag_id=?)");args.add(tagId);}
        String order="CASE WHEN t.status='done' THEN 1 ELSE 0 END, CASE WHEN t.due_date IS NULL THEN 1 ELSE 0 END, t.due_date ASC, t.due_time ASC, t.sort_order ASC, t.created_at DESC";
        String limitValue=query.get("limit"); int limit=400;
        try{if(limitValue!=null)limit=Math.max(1,Math.min(600,Integer.parseInt(limitValue)));}catch(Exception ignored){}
        List<Object> all=new ArrayList<>(args); all.add(limit);
        String sql="SELECT t.*,p.name AS project_name,p.color AS project_color,p.icon AS project_icon FROM tasks t LEFT JOIN projects p ON p.id=t.project_id WHERE "+String.join(" AND ",where)+" ORDER BY "+order+" LIMIT ?";
        List<Map<String,Object>> rows=jdbc.queryForList(sql,all.toArray());
        List<Map<String,Object>> tasks=new ArrayList<>();
        for(var row:rows) tasks.add(decorateTask(row,userId,false));
        return map("tasks",tasks,"today",today());
    }

    private void filter(Map<String,String> query,List<String> where,List<Object> args,String key,String column) {
        String value=query.get(key); if(value!=null&&!value.isBlank()){where.add(column+"=?");args.add(value);}
    }
    private void filter(Map<String,String> query,List<String> where,List<Object> args,String key,String column,String op) {
        String value=query.get(key); if(value!=null&&!value.isBlank()){where.add(column+op+"?");args.add(value);}
    }

    public Map<String,Object> getTask(String userId,String id) {
        Map<String,Object> row=one("SELECT t.*,p.name AS project_name,p.color AS project_color,p.icon AS project_icon FROM tasks t LEFT JOIN projects p ON p.id=t.project_id WHERE t.id=? AND t.user_id=?",id,userId);
        if(row==null) throw new ApiException(HttpStatus.NOT_FOUND,"That task is not available.");
        Map<String,Object> task=decorateTask(row,userId,true);
        List<Map<String,Object>> childRows=jdbc.queryForList("SELECT t.*,p.name AS project_name,p.color AS project_color,p.icon AS project_icon FROM tasks t LEFT JOIN projects p ON p.id=t.project_id WHERE t.parent_id=? AND t.user_id=? AND t.deleted_at IS NULL ORDER BY t.sort_order,t.created_at",id,userId);
        List<Map<String,Object>> children=new ArrayList<>();
        for(var child:childRows) children.add(decorateTask(child,userId,false));
        task.put("children",children);
        task.put("subtasks",map("total",children.size(),"done",children.stream().filter(t->"done".equals(t.get("status"))).count()));
        return task;
    }

    private Map<String,Object> decorateTask(Map<String,Object> row,String userId,boolean details) {
        String id=s(row.get("id"));
        List<Map<String,Object>> tags=jdbc.queryForList("SELECT g.id,g.name FROM task_tags tt JOIN tags g ON g.id=tt.tag_id WHERE tt.task_id=? ORDER BY g.name",id);
        int subTotal=count("SELECT COUNT(*) FROM tasks WHERE parent_id=? AND user_id=? AND deleted_at IS NULL",id,userId);
        int subDone=count("SELECT COUNT(*) FROM tasks WHERE parent_id=? AND user_id=? AND deleted_at IS NULL AND status='done'",id,userId);
        Object projectId=row.get("project_id");
        Object project=projectId==null?null:map("id",projectId,"name",row.get("project_name"),"color",row.get("project_color"),"icon",row.get("project_icon"));
        return map("id",id,"projectId",projectId,"categoryId",row.get("category_id"),
            "sprintId",row.get("sprint_id"),"parentId",row.get("parent_id"),"title",row.get("title"),
            "subject",row.get("subject"),"description",row.get("description"),"notes",row.get("notes"),
            "status",row.get("status"),"priority",row.get("priority"),"dueDate",row.get("due_date"),
            "dueTime",row.get("due_time"),"reminderAt",row.get("reminder_at"),"recurrence",row.get("recurrence"),
            "completedAt",row.get("completed_at"),"completedOn",row.get("completed_on"),
            "archivedAt",row.get("archived_at"),"deletedAt",row.get("deleted_at"),
            "sortOrder",row.get("sort_order"),"createdOn",row.get("created_on"),"createdAt",row.get("created_at"),
            "updatedAt",row.get("updated_at"),"tags",tags,"subtasks",map("total",subTotal,"done",subDone),
            "project",project);
    }

    @Transactional
    public Map<String,Object> createTask(String userId,Map<String,Object> input) {
        String title=str(input,"title","").trim();
        if(title.isBlank()||title.length()>200) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"A task title is required (maximum 200 characters).");
        String status=str(input,"status","todo");
        String priority=str(input,"priority","medium");
        validateStatus(status); validatePriority(priority);
        String sprintId=str(input,"sprintId",null), projectId=str(input,"projectId",null), categoryId=str(input,"categoryId",null);
        String parentId=str(input,"parentId",null), dueDate=str(input,"dueDate",null);
        if(sprintId!=null) validateSprintDate(userId,sprintId,dueDate);
        if(projectId!=null) ensureOwned("projects",userId,projectId,"That project is not available.");
        if(categoryId!=null) ensureOwned("categories",userId,categoryId,"That category is not available.");
        if(parentId!=null) ensureOwned("tasks",userId,parentId,"That parent task is not available.");
        if("in_progress".equals(status)) checkWip(userId,null);
        String id=newId(), timestamp=now();
        int sort=count("SELECT COALESCE(MAX(sort_order),0) FROM tasks WHERE user_id=?",userId)+1;
        jdbc.update("""
            INSERT INTO tasks(id,user_id,project_id,category_id,sprint_id,parent_id,title,subject,description,notes,status,priority,due_date,due_time,reminder_at,recurrence,completed_at,completed_on,created_on,sort_order,created_at,updated_at)
            VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            """,id,userId,projectId,categoryId,sprintId,str(input,"parentId",null),title,str(input,"subject",null),
            str(input,"description",null),str(input,"notes",null),status,priority,dueDate,str(input,"dueTime",null),
            str(input,"reminderAt",null),str(input,"recurrence","none"),
            "done".equals(status)?timestamp:null,"done".equals(status)?today():null,today(),sort,timestamp,timestamp);
        attachTags(id,userId,input.get("tagIds"));
        if(projectId!=null) jdbc.update("UPDATE projects SET updated_at=? WHERE id=? AND user_id=?",timestamp,projectId,userId);
        if("done".equals(status)) createNotification(userId,"reminder","Task completed",title,id,projectId,"task-done:"+id+":"+today());
        return getTask(userId,id);
    }

    @Transactional
    public Map<String,Object> updateTask(String userId,String id,Map<String,Object> input) {
        ensureOwned("tasks",userId,id,"That task is not available.");
        Map<String,Object> existing=one("SELECT * FROM tasks WHERE id=? AND user_id=?",id,userId);
        Map<String,String> fields=Map.ofEntries(
            Map.entry("title","title"),Map.entry("subject","subject"),Map.entry("description","description"),
            Map.entry("notes","notes"),Map.entry("status","status"),Map.entry("priority","priority"),
            Map.entry("dueDate","due_date"),Map.entry("dueTime","due_time"),Map.entry("reminderAt","reminder_at"),
            Map.entry("recurrence","recurrence"),Map.entry("projectId","project_id"),Map.entry("categoryId","category_id"),
            Map.entry("sprintId","sprint_id"),Map.entry("parentId","parent_id"));
        List<String> sets=new ArrayList<>(); List<Object> args=new ArrayList<>();
        for(var field:fields.entrySet()){
            if(!input.containsKey(field.getKey())) continue;
            Object value=input.get(field.getKey());
            if("title".equals(field.getKey())&&(value==null||String.valueOf(value).trim().isBlank())) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"A task title is required.");
            if("status".equals(field.getKey())) validateStatus(String.valueOf(value));
            if("priority".equals(field.getKey())) validatePriority(String.valueOf(value));
            if("projectId".equals(field.getKey())&&value!=null) ensureOwned("projects",userId,String.valueOf(value),"That project is not available.");
            if("categoryId".equals(field.getKey())&&value!=null) ensureOwned("categories",userId,String.valueOf(value),"That category is not available.");
            if("sprintId".equals(field.getKey())&&value!=null) validateSprintDate(userId,String.valueOf(value),input.containsKey("dueDate")?s(input.get("dueDate")):s(existing.get("due_date")));
            if("parentId".equals(field.getKey())&&value!=null){
                if(id.equals(String.valueOf(value))) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"A task cannot be its own parent.");
                ensureOwned("tasks",userId,String.valueOf(value),"That parent task is not available.");
            }
            sets.add(field.getValue()+"=?"); args.add(value);
        }
        String nextStatus=input.containsKey("status")?String.valueOf(input.get("status")):s(existing.get("status"));
        if("in_progress".equals(nextStatus)&&!"in_progress".equals(s(existing.get("status")))) checkWip(userId,id);
        if(input.containsKey("dueDate")&&input.get("dueDate")!=null) {
            String currentSprint=input.containsKey("sprintId")?s(input.get("sprintId")):s(existing.get("sprint_id"));
            if(currentSprint!=null) validateSprintDate(userId,currentSprint,s(input.get("dueDate")));
        }
        if(input.containsKey("status")){
            if("done".equals(nextStatus)){sets.add("completed_at=?");args.add(now());sets.add("completed_on=?");args.add(today());}
            else {sets.add("completed_at=NULL");sets.add("completed_on=NULL");}
        }
        if(input.containsKey("dueDate")&&input.get("dueDate")==null){sets.add("reminder_at=NULL");}
        if(!sets.isEmpty()){sets.add("updated_at=?");args.add(now());args.add(id);args.add(userId);jdbc.update("UPDATE tasks SET "+String.join(",",sets)+" WHERE id=? AND user_id=?",args.toArray());}
        if(input.containsKey("tagIds")){jdbc.update("DELETE FROM task_tags WHERE task_id=?",id);attachTags(id,userId,input.get("tagIds"));}
        if(input.containsKey("status")&&!Objects.equals(s(existing.get("status")),nextStatus))
            auth.audit(userId,null,"TASK_STATUS_CHANGED",s(existing.get("title"))+": "+s(existing.get("status"))+" → "+nextStatus);
        return getTask(userId,id);
    }

    @Transactional
    public Map<String,Object> completeTask(String userId,String id,boolean done) {
        Map<String,Object> row=one("SELECT * FROM tasks WHERE id=? AND user_id=?",id,userId);
        if(row==null) throw new ApiException(HttpStatus.NOT_FOUND,"That task is not available.");
        String timestamp=now();
        Map<String,Object> next=null;
        if(done){
            jdbc.update("UPDATE tasks SET status='done',completed_at=?,completed_on=?,updated_at=? WHERE id=? AND user_id=?",timestamp,today(),timestamp,id,userId);
            if(!"none".equals(s(row.get("recurrence")))&&row.get("parent_id")==null){
                String nextDate=nextOccurrence(s(row.get("due_date")),s(row.get("recurrence")));
                List<Map<String,Object>> tagRows=jdbc.queryForList("SELECT tag_id FROM task_tags WHERE task_id=?",id);
                List<String> tagIds=new ArrayList<>();for(var t:tagRows)tagIds.add(s(t.get("tag_id")));
                Map<String,Object> input=map("title",row.get("title"),"subject",row.get("subject"),"description",row.get("description"),
                    "notes",row.get("notes"),"priority",row.get("priority"),"status","todo","dueDate",nextDate,
                    "dueTime",row.get("due_time"),"recurrence",row.get("recurrence"),"projectId",row.get("project_id"),
                    "categoryId",row.get("category_id"),"tagIds",tagIds);
                next=createTask(userId,input);
            }
            createNotification(userId,"reminder","Task completed",s(row.get("title")),id,s(row.get("project_id")),"task-done:"+id+":"+today());
            auth.audit(userId,null,"TASK_COMPLETED",s(row.get("title")));
        }else{
            jdbc.update("UPDATE tasks SET status='todo',completed_at=NULL,completed_on=NULL,updated_at=? WHERE id=? AND user_id=?",timestamp,id,userId);
            auth.audit(userId,null,"TASK_REOPENED",s(row.get("title")));
        }
        return map("task",getTask(userId,id),"nextTask",next);
    }

    public Map<String,Object> taskAction(String userId,String id,String action) {
        ensureOwned("tasks",userId,id,"That task is not available.");
        String timestamp=now();
        switch(action){
            case "archive" -> jdbc.update("UPDATE tasks SET archived_at=?,updated_at=? WHERE id=? AND user_id=?",timestamp,timestamp,id,userId);
            case "unarchive" -> jdbc.update("UPDATE tasks SET archived_at=NULL,updated_at=? WHERE id=? AND user_id=?",timestamp,id,userId);
            case "restore" -> jdbc.update("UPDATE tasks SET deleted_at=NULL,updated_at=? WHERE id=? AND user_id=?",timestamp,id,userId);
            default -> throw new ApiException(HttpStatus.NOT_FOUND,"Unknown task action.");
        }
        return map("task",getTask(userId,id));
    }

    public Map<String,Object> deleteTask(String userId,String id,boolean permanent) {
        ensureOwned("tasks",userId,id,"That task is not available.");
        if(permanent) jdbc.update("DELETE FROM tasks WHERE id=? AND user_id=?",id,userId);
        else jdbc.update("UPDATE tasks SET deleted_at=?,updated_at=? WHERE id=? AND user_id=?",now(),now(),id,userId);
        return map("ok",true);
    }

    public Map<String,Object> duplicateTask(String userId,String id) {
        Map<String,Object> row=one("SELECT * FROM tasks WHERE id=? AND user_id=?",id,userId);
        if(row==null) throw new ApiException(HttpStatus.NOT_FOUND,"That task is not available.");
        List<Map<String,Object>> tagRows=jdbc.queryForList("SELECT tag_id FROM task_tags WHERE task_id=?",id);
        List<String> tags=new ArrayList<>();for(var t:tagRows)tags.add(s(t.get("tag_id")));
        Map<String,Object> input=map("title",s(row.get("title"))+" (copy)","description",row.get("description"),
            "notes",row.get("notes"),"priority",row.get("priority"),"status",row.get("status"),
            "dueDate",row.get("due_date"),"dueTime",row.get("due_time"),"recurrence",row.get("recurrence"),
            "projectId",row.get("project_id"),"categoryId",row.get("category_id"),"sprintId",row.get("sprint_id"),
            "tagIds",tags);
        return map("task",createTask(userId,input));
    }

    private void attachTags(String taskId,String userId,Object rawIds) {
        if(!(rawIds instanceof List<?> ids)) return;
        for(Object value:ids){if(value==null)continue;String id=String.valueOf(value);
            if(count("SELECT COUNT(*) FROM tags WHERE id=? AND user_id=?",id,userId)>0)
                jdbc.update("INSERT OR IGNORE INTO task_tags(task_id,tag_id) VALUES(?,?)",taskId,id);
        }
    }
    private void validateStatus(String value) {
        if(!Set.of("todo","in_progress","done").contains(value)) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"Status must be todo, in_progress or done.");
    }
    private void validatePriority(String value) {
        if(!Set.of("low","medium","high").contains(value)) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"Priority must be low, medium or high.");
    }
    private void checkWip(String userId,String currentTaskId) {
        int max=getMaxWipLimit();
        int current=currentTaskId==null
            ?count("SELECT COUNT(*) FROM tasks WHERE user_id=? AND status='in_progress' AND deleted_at IS NULL",userId)
            :count("SELECT COUNT(*) FROM tasks WHERE user_id=? AND status='in_progress' AND deleted_at IS NULL AND id<>?",userId,currentTaskId);
        if(current>=max) throw new ApiException(HttpStatus.CONFLICT,"You have reached the maximum of "+max+" active tasks. Finish one before starting another.",map("maxWipLimit",max,"currentInProgress",current));
    }
    private void validateSprintDate(String userId,String sprintId,String dueDate) {
        Map<String,Object> sprint=one("SELECT start_date,end_date FROM sprints WHERE id=? AND user_id=?",sprintId,userId);
        if(sprint==null) throw new ApiException(HttpStatus.NOT_FOUND,"That sprint is not available.");
        if(dueDate==null||dueDate.isBlank()) return;
        try { LocalDate.parse(dueDate); }
        catch(DateTimeParseException ex) { throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"Task due dates must use YYYY-MM-DD."); }
        if(dueDate.compareTo(s(sprint.get("start_date")))<0||dueDate.compareTo(s(sprint.get("end_date")))>0)
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"A sprint task due date must fall between "+sprint.get("start_date")+" and "+sprint.get("end_date")+".");
    }
    private void ensureOwned(String table,String userId,String id,String message) {
        Set<String> allowed=Set.of("tasks","projects","categories","tags","sprints");
        if(!allowed.contains(table)) throw new IllegalArgumentException("Unsupported owned table");
        if(count("SELECT COUNT(*) FROM "+table+" WHERE id=? AND user_id=?",id,userId)==0) throw new ApiException(HttpStatus.NOT_FOUND,message);
    }
    private String nextOccurrence(String date,String recurrence) {
        LocalDate base;
        try{base=date==null?LocalDate.now(ZONE):LocalDate.parse(date);}catch(Exception ex){base=LocalDate.now(ZONE);}
        return switch(recurrence){
            case "daily" -> base.plusDays(1).toString();
            case "weekly" -> base.plusWeeks(1).toString();
            case "monthly" -> base.plusMonths(1).toString();
            case "weekdays" -> {LocalDate next=base.plusDays(1);while(next.getDayOfWeek()==DayOfWeek.SATURDAY||next.getDayOfWeek()==DayOfWeek.SUNDAY)next=next.plusDays(1);yield next.toString();}
            default -> base.toString();
        };
    }

    // ---------------------------------------------------------------- projects
    private Map<String,Object> projectDto(Map<String,Object> row) {
        int total=n(row.get("taskCount")),done=n(row.get("doneCount"));
        return map("id",row.get("id"),"name",row.get("name"),"description",row.get("description"),
            "color",row.get("color"),"icon",row.get("icon"),"deadline",row.get("deadline"),"status",row.get("status"),
            "createdAt",row.get("createdAt"),"updatedAt",row.get("updatedAt"),"taskCount",total,"doneCount",done,
            "overdueCount",n(row.get("overdueCount")),"progress",total==0?0:(int)Math.round((done*100.0)/total));
    }
    private static final String PROJECT_SELECT="""
        SELECT p.id,p.name,p.description,p.color,p.icon,p.deadline,p.status,p.created_at AS createdAt,p.updated_at AS updatedAt,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id=p.id AND t.deleted_at IS NULL AND t.parent_id IS NULL) AS taskCount,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id=p.id AND t.deleted_at IS NULL AND t.parent_id IS NULL AND t.status='done') AS doneCount,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id=p.id AND t.deleted_at IS NULL AND t.parent_id IS NULL AND t.status!='done' AND t.due_date IS NOT NULL AND t.due_date<?) AS overdueCount
        FROM projects p
        """;
    public Map<String,Object> listProjects(String userId,boolean includeArchived) {
        String sql=PROJECT_SELECT+" WHERE p.user_id=? "+(includeArchived?"":"AND p.status='active'")+" ORDER BY p.created_at DESC";
        List<Map<String,Object>> rows=jdbc.queryForList(sql,today(),userId);
        return map("projects",rows.stream().map(this::projectDto).toList(),"today",today());
    }
    public Map<String,Object> createProject(String userId,Map<String,Object> input) {
        String name=str(input,"name","").trim();if(name.isBlank())throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"A project name is required.");
        String id=newId(),ts=now();
        jdbc.update("INSERT INTO projects(id,user_id,name,description,color,icon,deadline,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
            id,userId,name,str(input,"description",null),str(input,"color","violet"),str(input,"icon","orbit"),
            str(input,"deadline",null),str(input,"status","active"),ts,ts);
        return map("project",oneProject(userId,id));
    }
    private Map<String,Object> oneProject(String userId,String id) {
        Map<String,Object> row=one(PROJECT_SELECT+" WHERE p.id=? AND p.user_id=?",today(),id,userId);
        if(row==null) throw new ApiException(HttpStatus.NOT_FOUND,"That project is not available.");
        return projectDto(row);
    }
    public Map<String,Object> getProject(String userId,String id) {
        Map<String,Object> project=oneProject(userId,id);
        Map<String,String> filters=Map.of("projectId",id,"limit","300");
        return map("project",project,"tasks",listTasks(userId,filters).get("tasks"));
    }
    public Map<String,Object> updateProject(String userId,String id,Map<String,Object> input) {
        ensureOwned("projects",userId,id,"That project is not available.");
        Map<String,String> fields=Map.of("name","name","description","description","color","color","icon","icon","deadline","deadline","status","status");
        List<String> sets=new ArrayList<>();List<Object> args=new ArrayList<>();
        for(var entry:fields.entrySet())if(input.containsKey(entry.getKey())){sets.add(entry.getValue()+"=?");args.add(input.get(entry.getKey()));}
        if(!sets.isEmpty()){sets.add("updated_at=?");args.add(now());args.add(id);args.add(userId);jdbc.update("UPDATE projects SET "+String.join(",",sets)+" WHERE id=? AND user_id=?",args.toArray());}
        return map("project",oneProject(userId,id));
    }
    public Map<String,Object> deleteProject(String userId,String id) {
        ensureOwned("projects",userId,id,"That project is not available.");
        jdbc.update("DELETE FROM projects WHERE id=? AND user_id=?",id,userId);
        return map("ok",true);
    }

    // ---------------------------------------------------------------- system values
    public int getMaxWipLimit() {
        Map<String,Object> row=one("SELECT config_value FROM system_config WHERE config_key='max_wip_limit'");
        if(row==null)return 3;
        try{return Math.max(1,Math.min(100,Integer.parseInt(s(row.get("config_value")))));}catch(Exception ex){return 3;}
    }
    public void setMaxWipLimit(int value) {
        if(value<1||value>100)throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"The WIP limit must be between 1 and 100.");
        jdbc.update("INSERT INTO system_config(config_key,config_value,updated_at) VALUES('max_wip_limit',?,?) ON CONFLICT(config_key) DO UPDATE SET config_value=excluded.config_value,updated_at=excluded.updated_at",String.valueOf(value),now());
    }

    // ---------------------------------------------------------------- notifications
    public void createNotification(String userId,String type,String title,String body,String taskId,String projectId,String dedupe) {
        jdbc.update("INSERT OR IGNORE INTO notifications(id,user_id,type,title,body,task_id,project_id,dedupe_key,created_at) VALUES(?,?,?,?,?,?,?,?,?)",
            newId(),userId,type,title,body,taskId,projectId,dedupe,now());
    }
    public Map<String,Object> notifications(String userId) {
        List<Map<String,Object>> rows=jdbc.queryForList("SELECT id,type,title,body,task_id AS taskId,project_id AS projectId,read_at AS readAt,created_at AS createdAt FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100",userId);
        return map("notifications",rows,"unread",rows.stream().filter(r->r.get("readAt")==null).count());
    }

    // ---------------------------------------------------------------- sprints
    public Map<String,Object> listSprints(String userId) {
        List<Map<String,Object>> rows=jdbc.queryForList("""
            SELECT s.id,s.template_id AS templateId,s.title,s.start_date AS startDate,s.end_date AS endDate,s.status,
              s.created_at AS createdAt,s.updated_at AS updatedAt,
              COUNT(t.id) AS taskCount,SUM(CASE WHEN t.status='done' THEN 1 ELSE 0 END) AS doneCount,
              SUM(CASE WHEN t.status='in_progress' THEN 1 ELSE 0 END) AS inProgressCount
            FROM sprints s LEFT JOIN tasks t ON t.sprint_id=s.id AND t.deleted_at IS NULL
            WHERE s.user_id=? GROUP BY s.id ORDER BY s.start_date DESC,s.created_at DESC
            """,userId);
        List<Map<String,Object>> sprints=new ArrayList<>();
        for(var r:rows){int total=n(r.get("taskCount")),done=n(r.get("doneCount"));sprints.add(map("id",r.get("id"),"templateId",r.get("templateId"),
            "title",r.get("title"),"startDate",r.get("startDate"),"endDate",r.get("endDate"),"status",r.get("status"),
            "createdAt",r.get("createdAt"),"updatedAt",r.get("updatedAt"),"taskCount",total,"doneCount",done,
            "inProgressCount",n(r.get("inProgressCount")),"completionPercentage",total==0?0:(int)Math.round(done*100.0/total)));}
        return map("sprints",sprints,"maxWipLimit",getMaxWipLimit(),"today",today());
    }

    public Map<String,Object> createSprint(String userId,Map<String,Object> input) {
        String title=str(input,"title","").trim(),start=str(input,"startDate",""),end=str(input,"endDate","");
        if(title.isBlank())throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"A sprint title is required.");
        validateDateRange(start,end);
        String id=newId(),ts=now();
        jdbc.update("INSERT INTO sprints(id,user_id,template_id,title,start_date,end_date,status,created_at,updated_at) VALUES(?,?,?,?,?,?,'active',?,?)",
            id,userId,str(input,"templateId",null),title,start,end,ts,ts);
        auth.audit(userId,null,"SPRINT_CREATED",title+" ("+start+" → "+end+")");
        return getSprint(userId,id);
    }

    public Map<String,Object> getSprint(String userId,String id) {
        Map<String,Object> sprint=one("SELECT s.id,s.template_id AS templateId,s.title,s.start_date AS startDate,s.end_date AS endDate,s.status,s.created_at AS createdAt,s.updated_at AS updatedAt FROM sprints s WHERE s.id=? AND s.user_id=?",id,userId);
        if(sprint==null)throw new ApiException(HttpStatus.NOT_FOUND,"That sprint is not available.");
        List<Map<String,Object>> tasks=(List<Map<String,Object>>)listTasks(userId,Map.of("sprintId",id,"limit","600")).get("tasks");
        int total=tasks.size(),done=(int)tasks.stream().filter(t->"done".equals(t.get("status"))).count();
        return map("sprint",sprint,"tasks",tasks,"maxWipLimit",getMaxWipLimit(),"completionPercentage",total==0?0:(int)Math.round(done*100.0/total));
    }
    public Map<String,Object> deleteSprint(String userId,String id) {
        ensureOwned("sprints",userId,id,"That sprint is not available.");
        String title=s(one("SELECT title FROM sprints WHERE id=?",id).get("title"));
        jdbc.update("DELETE FROM sprints WHERE id=? AND user_id=?",id,userId);
        auth.audit(userId,null,"SPRINT_DELETED",title);
        return map("ok",true);
    }

    private void validateDateRange(String start,String end) {
        try {
            LocalDate a=LocalDate.parse(start),b=LocalDate.parse(end);
            if(b.isBefore(a))throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"The sprint end date must be on or after its start date.");
            if(Duration.between(a.atStartOfDay(),b.atStartOfDay()).toDays()>180)throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"A sprint cannot be longer than 180 days.");
        } catch(DateTimeParseException ex) { throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"Sprint dates must use YYYY-MM-DD.");}
    }

    // ---------------------------------------------------------------- taxonomy
    public Map<String,Object> taxonomy(String userId) {
        List<Map<String,Object>> categories=jdbc.queryForList("""
            SELECT c.id,c.name,c.color,(SELECT COUNT(*) FROM tasks t WHERE t.category_id=c.id AND t.deleted_at IS NULL) AS taskCount
            FROM categories c WHERE c.user_id=? ORDER BY c.created_at
            """,userId);
        List<Map<String,Object>> tags=jdbc.queryForList("""
            SELECT g.id,g.name,(SELECT COUNT(*) FROM task_tags tt JOIN tasks t ON t.id=tt.task_id WHERE tt.tag_id=g.id AND t.deleted_at IS NULL) AS taskCount
            FROM tags g WHERE g.user_id=? ORDER BY g.name COLLATE NOCASE
            """,userId);
        return map("categories",categories,"tags",tags);
    }
    public Map<String,Object> createCategory(String userId,Map<String,Object> input) {
        String name=str(input,"name","").trim();if(name.isBlank())throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"A category name is required.");
        String id=newId();jdbc.update("INSERT INTO categories(id,user_id,name,color,created_at) VALUES(?,?,?,?,?)",id,userId,name,str(input,"color","violet"),now());
        return map("category",map("id",id,"name",name,"color",str(input,"color","violet"),"taskCount",0));
    }
    public Map<String,Object> updateCategory(String userId,String id,Map<String,Object> input) {
        ensureOwned("categories",userId,id,"That category is not available.");
        if(input.containsKey("name"))jdbc.update("UPDATE categories SET name=? WHERE id=? AND user_id=?",str(input,"name",""),id,userId);
        if(input.containsKey("color"))jdbc.update("UPDATE categories SET color=? WHERE id=? AND user_id=?",str(input,"color","violet"),id,userId);
        return map("category",one("SELECT id,name,color FROM categories WHERE id=? AND user_id=?",id,userId));
    }
    public Map<String,Object> deleteCategory(String userId,String id) {
        ensureOwned("categories",userId,id,"That category is not available.");jdbc.update("DELETE FROM categories WHERE id=? AND user_id=?",id,userId);return map("ok",true);
    }
    public Map<String,Object> createTag(String userId,Map<String,Object> input) {
        String name=str(input,"name","").trim();if(name.isBlank())throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,"A tag name is required.");
        Map<String,Object> existing=one("SELECT id,name FROM tags WHERE user_id=? AND lower(name)=lower(?)",userId,name);
        if(existing!=null)return map("tag",map("id",existing.get("id"),"name",existing.get("name"),"taskCount",0));
        String id=newId();jdbc.update("INSERT INTO tags(id,user_id,name,created_at) VALUES(?,?,?,?)",id,userId,name,now());
        return map("tag",map("id",id,"name",name,"taskCount",0));
    }
    public Map<String,Object> deleteTag(String userId,String id) {
        ensureOwned("tags",userId,id,"That tag is not available.");jdbc.update("DELETE FROM tags WHERE id=? AND user_id=?",id,userId);return map("ok",true);
    }
}
