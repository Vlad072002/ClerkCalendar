package ph.ward6.clerkcalendar;
import java.time.*;
import java.util.*;

final class Plan {
 static final long HOUR=3600000L, SNOOZE=300000L;
 static boolean bannerOnly(boolean interactive,boolean locked,boolean preference){
  return interactive && !locked && preference;
 }
 static final class Entry {
  final String key,title,tone;
  final long when;
  Entry(String key,String title,long when){this(key,title,when,"general");}
  Entry(String key,String title,long when,String tone){this.key=key;this.title=title;this.when=when;this.tone=tone;}
 }
 static long start(String date,String time){
  return LocalDateTime.parse(date+"T"+time).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
 }
 static long due(long start,long added){
  return start-HOUR>=added?start-HOUR:start;
 }
 static Entry next(List<Entry> queue,long now){
  Entry chosen=null;
  for(Entry e:queue)if(e.when>=now-120000 && (chosen==null||e.when<chosen.when))chosen=e;
  return chosen;
 }
 static List<Entry> ready(List<Entry> rows,long now){
  ArrayList<Entry> ready=new ArrayList<>();
  for(Entry row:rows)if(row.when>=now-120000 && row.when<=now+1200) ready.add(row);
  return ready;
 }
}
