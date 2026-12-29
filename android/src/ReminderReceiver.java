package ph.ward6.clerkcalendar;

import android.app.*;
import android.content.*;
import android.graphics.drawable.Icon;
import java.util.*;

/** Decide at delivery time. No media service or activity is launched for a banner. */
public final class ReminderReceiver extends BroadcastReceiver {
    private static final String SNOOZE="ph.ward6.clerkcalendar.SNOOZE";
    private static final String DISMISS="ph.ward6.clerkcalendar.DISMISS";

    @Override public void onReceive(Context context, Intent intent){
        String action=intent.getAction();
        if(SNOOZE.equals(action)||DISMISS.equals(action)){
            int notification=intent.getIntExtra("notification",-1);
            if(notification<1000)return;
            Clock.nm(context).cancel(notification);
            ArrayList<String> keys=intent.getStringArrayListExtra("keys");
            if(SNOOZE.equals(action)&&keys!=null)Clock.snoozeBanner(context,keys);
            return;
        }
        if(!"ring".equals(action)||!Clock.ready(context))return;
        if(Clock.bannerOnly(context)&&Clock.unlocked(context)){
            banner(context);
            return;
        }
        try{
            context.startForegroundService(new Intent(context,Sound.class).setAction("ring"));
        }catch(IllegalStateException | SecurityException blocked){
            banner(context);
        }
    }

    private static PendingIntent control(Context c,String action,int id,ArrayList<String> keys){
        Intent i=new Intent(c,ReminderReceiver.class).setAction(action)
            .putExtra("notification",id).putStringArrayListExtra("keys",keys);
        return PendingIntent.getBroadcast(c,id,i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static void banner(Context c){
        List<Plan.Entry> matches=Clock.takeBanner(c);
        if(matches.isEmpty())return;
        int id=Clock.db(c).getInt("nextBanner",1000);
        Clock.db(c).edit().putInt("nextBanner",id>=Integer.MAX_VALUE?1000:id+1).apply();
        ArrayList<String> keys=new ArrayList<>();
        StringJoiner lines=new StringJoiner("\n");
        for(Plan.Entry row:matches){keys.add(row.key);lines.add(row.title);}
        PendingIntent open=PendingIntent.getActivity(c,6,new Intent(c,Main.class).setAction("calendar"),
            PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        Notification notification=new Notification.Builder(c,Clock.BANNER)
            .setSmallIcon(R.drawable.bell).setColor(0xff694be1)
            .setContentTitle("ClerkCalendar reminder").setContentText(matches.get(0).title)
            .setStyle(new Notification.BigTextStyle().bigText(lines.toString()))
            .setCategory(Notification.CATEGORY_REMINDER).setAutoCancel(true)
            .setContentIntent(open).setTimeoutAfter(Plan.HOUR)
            .addAction(new Notification.Action.Builder((Icon)null,"Snooze 5 min",control(c,SNOOZE,id,keys)).build())
            .addAction(new Notification.Action.Builder((Icon)null,"Dismiss",control(c,DISMISS,id,keys)).build())
            .build();
        Clock.nm(c).notify(id,notification);
    }
}
