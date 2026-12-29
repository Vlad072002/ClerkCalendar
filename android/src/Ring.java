package ph.ward6.clerkcalendar;
import android.app.Activity;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
import android.view.*;
import android.widget.*;
public class Ring extends Activity {
 TextView description;
 private final BroadcastReceiver events=new BroadcastReceiver(){public void onReceive(Context c,Intent i){refresh();}};
 int dp(int v){return Math.round(getResources().getDisplayMetrics().density*v);}
 LinearLayout.LayoutParams lp(int h,int margin){
  LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,h);p.topMargin=dp(margin);return p;
 }
 TextView label(String line,int size,int color,boolean bold){
  TextView t=new TextView(this);t.setText(line);t.setTextSize(size);t.setGravity(Gravity.CENTER);t.setTextColor(color);
  if(bold)t.setTypeface(Typeface.DEFAULT_BOLD);return t;
 }
 TextView button(String name,String action,int bg,int fg){
  TextView btn=label(name,18,fg,true);GradientDrawable shape=new GradientDrawable();shape.setCornerRadius(dp(20));shape.setColor(bg);btn.setBackground(shape);
  btn.setOnClickListener(v->{startService(new Intent(this,Sound.class).setAction(action));finish();});
  return btn;
 }
 public void onCreate(Bundle b){
  super.onCreate(b);setShowWhenLocked(true);setTurnScreenOn(true);getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setBackgroundColor(0xfff5f2ff);
  LinearLayout col=new LinearLayout(this);col.setOrientation(LinearLayout.VERTICAL);col.setGravity(Gravity.CENTER);col.setPadding(dp(30),dp(42),dp(30),dp(45));
  ImageView logo=new ImageView(this);logo.setImageResource(R.mipmap.app);col.addView(logo,lp(dp(70),0));
  col.addView(label("ClerkCalendar",21,0xff5d40cc,true),lp(-2,14));
  TextClock time=new TextClock(this);time.setTextSize(47);time.setTextColor(0xff24203e);time.setGravity(Gravity.CENTER);col.addView(time,lp(-2,24));
  description=label("",22,0xff393354,true);col.addView(description,lp(-2,12));
  col.addView(button("Snooze 5 min","snooze",0xff694be1,Color.WHITE),lp(dp(62),40));
  col.addView(button("Dismiss","dismiss",Color.WHITE,0xff5d40cc),lp(dp(62),14));
  scroll.addView(col);setContentView(scroll);
  if(Build.VERSION.SDK_INT>=33)registerReceiver(events,new IntentFilter(Sound.CHANGED),Context.RECEIVER_NOT_EXPORTED);else registerReceiver(events,new IntentFilter(Sound.CHANGED));
 }
 void refresh(){
  String title=Clock.db(this).getString("title","");
  if(title.isEmpty())finish();else description.setText(title);
 }
 public void onResume(){super.onResume();refresh();}
 public void onDestroy(){unregisterReceiver(events);super.onDestroy();}
}
