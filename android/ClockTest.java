package ph.ward6.clerkcalendar;
import java.util.*;
import java.time.*;
public class ClockTest{
 public static void main(String[] args){
  assert Plan.bannerOnly(true,false,true);
  assert !Plan.bannerOnly(false,false,true);
  assert !Plan.bannerOnly(true,true,true);
  assert !Plan.bannerOnly(true,false,false);
  TimeZone.setDefault(TimeZone.getTimeZone("Asia/Manila"));
  long start=Plan.start("2027-01-10","09:00");
  assert start==Instant.parse("2027-01-10T01:00:00Z").toEpochMilli();
  long before=Plan.due(start,start-120*60000L);assert before==Plan.start("2027-01-10","08:00");
  assert Plan.due(start,start-1800000L)==start;
  long early=Plan.start("2027-01-10","00:20");
  assert Plan.due(early,early-7200000)==Plan.start("2027-01-09","23:20");
  Plan.Entry next=new Plan.Entry("b","First",before,"fhe"),alt=new Plan.Entry("c","Second",before),later=new Plan.Entry("d","Third",start);
  assert alt.tone.equals("general");
  List<Plan.Entry> q=Arrays.asList(later,next,alt);
  assert Plan.next(q,before-10000)==next;
  assert Plan.ready(q,before-5000).isEmpty();
  assert Plan.ready(q,before+1500).size()==2;
  assert Plan.ready(q,before+1500).get(0).tone.equals("fhe");
  assert Plan.next(q,before+180000)==later;
  assert Plan.ready(q,start+750000).isEmpty();
  assert before+Plan.SNOOZE==Plan.start("2027-01-10","08:05");
  System.out.println("Alarm plan passed 1 hour / late start / midnight / queue / overlaps / snooze / stale events");
 }
}
