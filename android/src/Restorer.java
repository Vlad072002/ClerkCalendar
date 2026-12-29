package ph.ward6.clerkcalendar;
import android.content.*;
public class Restorer extends BroadcastReceiver{
 public void onReceive(Context c,Intent i){
  Clock.init(c);
  if(Intent.ACTION_BOOT_COMPLETED.equals(i.getAction()))Clock.db(c).edit().remove("ringing").remove("title").remove("test").apply();
  Clock.schedule(c);
 }
}
