package ph.ward6.clerkcalendar;
import android.app.*;
import android.content.*;
import android.os.Build;
import java.util.*;
import java.text.SimpleDateFormat;
import org.json.*;
final class Clock {
 static final String CHANNEL="activity-alarm-v1";
 static final String BANNER="unlocked-reminders-v1";
 static SharedPreferences db(Context c){return c.getSharedPreferences("alarm",0);}
 static AlarmManager am(Context c){return c.getSystemService(AlarmManager.class);}
 static NotificationManager nm(Context c){return c.getSystemService(NotificationManager.class);}
 static void init(Context c){
  NotificationChannel channel=new NotificationChannel(CHANNEL,"Schedule alarms",NotificationManager.IMPORTANCE_HIGH);
  channel.setDescription("Alarms for ClerkCalendar activities and clerk appointments");
  channel.setSound(null,null);
  channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
  nm(c).createNotificationChannel(channel);
  NotificationChannel banner=new NotificationChannel(BANNER,"Reminder banners",NotificationManager.IMPORTANCE_HIGH);
  banner.setDescription("Quiet pop-ups while the screen is unlocked");
  banner.setSound(null,null);
  banner.enableVibration(false);
  nm(c).createNotificationChannel(banner);
 }
 static boolean alerts(Context c){
  NotificationChannel channel=nm(c).getNotificationChannel(CHANNEL);
  return nm(c).areNotificationsEnabled()&&channel!=null&&channel.getImportance()>0;
 }
 static boolean exact(Context c){return Build.VERSION.SDK_INT<31||am(c).canScheduleExactAlarms();}
 static boolean full(Context c){return Build.VERSION.SDK_INT<34||nm(c).canUseFullScreenIntent();}
 static boolean enabled(Context c){return db(c).getBoolean("active",true);}
 static boolean ready(Context c){return enabled(c)&&alerts(c)&&exact(c);}
 static String id(JSONObject r){return r.optString("id")+"@"+r.optString("date")+"T"+r.optString("time");}
 static JSONArray rows(Context c){
  try{return new JSONArray(db(c).getString("events","[]"));}catch(Exception ex){return new JSONArray();}
 }
 static synchronized void sync(Context c,String json){
  try{
   JSONArray next=new JSONArray(json);
   Map<String,JSONObject> old=new HashMap<>();
   JSONArray before=rows(c);
   for(int i=0;i<before.length();i++){JSONObject r=before.getJSONObject(i);old.put(id(r),r);}
   long now=System.currentTimeMillis();
   for(int i=0;i<next.length();i++){
    JSONObject r=next.getJSONObject(i),previous=old.get(id(r));
    r.put("added",previous==null?now:previous.optLong("added",now));
    if(previous!=null){
     r.put("fired",previous.optBoolean("fired"));
     r.put("snooze",previous.optLong("snooze",0));
    }
   }
   db(c).edit().putString("events",next.toString()).apply();
   schedule(c);
  }catch(Exception ignored){}
 }
 static List<Plan.Entry> candidates(Context c){
  List<Plan.Entry> entries=new ArrayList<>();
  JSONArray arr=rows(c);
  for(int i=0;i<arr.length();i++)try{
   JSONObject r=arr.getJSONObject(i);
   long snooze=r.optLong("snooze");
   if(r.optBoolean("fired")&&snooze==0)continue;
   long start=Plan.start(r.getString("date"),r.getString("time"));
   long when=snooze!=0?snooze:Plan.due(start,r.getLong("added"));
   entries.add(new Plan.Entry(id(r),r.getString("title")+" · "+format(start,"h:mm a"),when,ToneFiles.valid(r.optString("tone","general"))));
  }catch(Exception ignored){}
  long test=db(c).getLong("test",0);
  if(test>0)entries.add(new Plan.Entry("TEST","ClerkCalendar · Test alarm",test,db(c).getString("testTone","general")));
  return entries;
 }
 static String format(long instant,String pattern){return new SimpleDateFormat(pattern,Locale.US).format(new Date(instant));}
 static PendingIntent ring(Context c){
  return PendingIntent.getBroadcast(c,1,new Intent(c,ReminderReceiver.class).setAction("ring"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
 }
 static synchronized void schedule(Context c){
  PendingIntent legacy=PendingIntent.getForegroundService(c,1,new Intent(c,Sound.class).setAction("ring"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_NO_CREATE);
  if(legacy!=null){am(c).cancel(legacy);legacy.cancel();}
  PendingIntent next=ring(c);
  am(c).cancel(next);
  if(!ready(c))return;
  long now=System.currentTimeMillis();
  Plan.Entry row=Plan.next(candidates(c),now);
  if(row==null)return;
  PendingIntent show=PendingIntent.getActivity(c,2,new Intent(c,Main.class).setAction("clock"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  try{am(c).setAlarmClock(new AlarmManager.AlarmClockInfo(Math.max(row.when,now+200),show),next);}catch(SecurityException ignored){}
 }
 static boolean unlocked(Context c){
  return Plan.bannerOnly(c.getSystemService(android.os.PowerManager.class).isInteractive(),
   c.getSystemService(KeyguardManager.class).isKeyguardLocked(),true);
 }
 static boolean bannerOnly(Context c){return db(c).getBoolean("bannerOnly",true);}
 static synchronized List<Plan.Entry> takeBanner(Context c){
  List<Plan.Entry> matches=Plan.ready(candidates(c),System.currentTimeMillis());
  Set<String> keys=new HashSet<>();
  for(Plan.Entry e:matches)keys.add(e.key);
  if(!keys.isEmpty())update(c,keys,0);
  schedule(c);
  return matches;
 }
 static synchronized void snoozeBanner(Context c,List<String> keys){
  if(!enabled(c))return;
  update(c,new HashSet<>(keys),System.currentTimeMillis()+Plan.SNOOZE);
  schedule(c);
 }
 static synchronized String consume(Context c){
  if(!ready(c))return "";
  List<Plan.Entry> matches=Plan.ready(candidates(c),System.currentTimeMillis());
  if(matches.isEmpty()){schedule(c);return "";}
  Set<String> active=new HashSet<>(db(c).getStringSet("ringing",Collections.emptySet()));
  StringJoiner title=new StringJoiner("\n");
  String old=db(c).getString("title","");
  if(!active.isEmpty()&&!old.isEmpty())title.add(old);
  for(Plan.Entry row:matches){active.add(row.key);title.add(row.title);}
  update(c,active,0);
  String display=title.toString();
  db(c).edit().putStringSet("ringing",active).putString("title",display).putString("ringTone",matches.get(0).tone).apply();
  schedule(c);return display;
 }
 static void update(Context c,Set<String> keys,long later){
  JSONArray arr=rows(c);
  for(int i=0;i<arr.length();i++)try{
   JSONObject r=arr.getJSONObject(i);
   if(keys.contains(id(r))){r.put("fired",true);r.put("snooze",later);}
  }catch(JSONException ignored){}
  SharedPreferences.Editor edit=db(c).edit().putString("events",arr.toString());
  if(keys.contains("TEST"))edit.putLong("test",later);
  edit.apply();
 }
 static synchronized void finish(Context c,boolean snooze){
  if(snooze)update(c,db(c).getStringSet("ringing",Collections.emptySet()),System.currentTimeMillis()+Plan.SNOOZE);
  db(c).edit().remove("ringing").remove("title").apply();
  schedule(c);
 }
 static synchronized boolean test(Context c){
  if(!ready(c))return false;
  db(c).edit().putLong("test",System.currentTimeMillis()+10000).apply();schedule(c);return true;
 }
 static synchronized String status(Context c){
  try{
   Plan.Entry e=Plan.next(candidates(c),System.currentTimeMillis());
   NotificationChannel banner=nm(c).getNotificationChannel(BANNER);
   return new JSONObject().put("bannerOnly",bannerOnly(c)).put("banners",banner!=null&&banner.getImportance()>=NotificationManager.IMPORTANCE_HIGH)
    .put("enabled",enabled(c)).put("notify",alerts(c)).put("exact",exact(c)).put("screen",full(c)).put("next",e==null?"":format(e.when,"MMM d, h:mm a")).toString();
  }catch(Exception ex){return "{}";}
 }
}
