package ph.ward6.clerkcalendar;
import android.app.*;
import android.content.*;
import android.media.*;
import android.net.Uri;
import android.os.*;
import java.util.*;

public class Sound extends Service {
 private final Handler handler=new Handler(Looper.getMainLooper());
 private MediaPlayer player;
 private Vibrator vibrator;
 private final Runnable timeout=()->stop(false);
 static final int NOTIFICATION=635;
 static final String CHANGED="ph.ward6.clerkcalendar.ALARM_CHANGED";
 public IBinder onBind(Intent i){return null;}
 private PendingIntent button(String action,int code){
  return PendingIntent.getService(this,code,new Intent(this,Sound.class).setAction(action),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
 }
 private Notification build(String title){
  PendingIntent tap=PendingIntent.getActivity(this,3,new Intent(this,Ring.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  Notification.Builder b=new Notification.Builder(this,Clock.CHANNEL).setSmallIcon(R.drawable.bell).setContentTitle("ClerkCalendar alarm").setContentText(title)
   .setStyle(new Notification.BigTextStyle().bigText(title)).setCategory(Notification.CATEGORY_ALARM).setColor(0xff694be1).setOngoing(true)
   .setContentIntent(tap).setVisibility(Notification.VISIBILITY_PUBLIC)
   .addAction(new Notification.Action.Builder((android.graphics.drawable.Icon)null,"Snooze 5 min",button("snooze",4)).build())
   .addAction(new Notification.Action.Builder((android.graphics.drawable.Icon)null,"Dismiss",button("dismiss",5)).build());
  if(!Clock.unlocked(this)&&Clock.full(this))b.setFullScreenIntent(tap,true);
  return b.build();
 }
 public int onStartCommand(Intent i,int flags,int startId){
  if(i==null){stopSelf();return START_NOT_STICKY;}
  String action=i.getAction();
  if(!"ring".equals(action)){stop("snooze".equals(action));return START_NOT_STICKY;}
  Clock.init(this);
  String text=Clock.consume(this);
  if(text.isEmpty()){if(player==null)stopSelf();return START_NOT_STICKY;}
  startForeground(NOTIFICATION,build(text));
  sendBroadcast(new Intent(CHANGED).setPackage(getPackageName()));
  if(player==null){
   AudioAttributes attrs=new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
   try{
    Uri tone=RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
    if(RingtoneManager.getActualDefaultRingtoneUri(this,RingtoneManager.TYPE_ALARM)==null)tone=RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
    player=new MediaPlayer();
    player.setAudioAttributes(attrs);player.setDataSource(this,tone);
    player.setWakeMode(this,PowerManager.PARTIAL_WAKE_LOCK);
    player.setLooping(true);player.setOnPreparedListener(mp->mp.start());player.prepareAsync();
   }catch(Exception ex){if(player!=null){player.release();player=null;}}
   try{
    vibrator=getSystemService(Vibrator.class);
    if(vibrator!=null)vibrator.vibrate(VibrationEffect.createWaveform(new long[]{0,520,350,380,1500},0),attrs);
   }catch(Exception ignored){}
  }
  handler.removeCallbacks(timeout);handler.postDelayed(timeout,600000);
  return START_NOT_STICKY;
 }
 private void stop(boolean snooze){
  Clock.finish(this,snooze);stopForeground(STOP_FOREGROUND_REMOVE);stopSelf();
 }
 public void onDestroy(){
  handler.removeCallbacksAndMessages(null);
  if(player!=null){player.release();player=null;}
  if(vibrator!=null)vibrator.cancel();
  Clock.db(this).edit().remove("ringing").remove("title").apply();
  sendBroadcast(new Intent(CHANGED).setPackage(getPackageName()));super.onDestroy();
 }
}
