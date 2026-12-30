package ph.ward6.clerkcalendar;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;

public class Main extends Activity {
 private static final String URL="https://appassets.androidplatform.net/index.html";
 private WebView web;
 private Updates updates;
 private ValueCallback<Uri[]> picker;
 private PermissionRequest camera;
 private String download;
 private boolean openSettings;
 private final Uri appUri=Uri.parse("package:ph.ward6.clerkcalendar");
 private void run(String js){if(web!=null)web.evaluateJavascript(js,null);}
 private void toast(String msg){Toast.makeText(this,msg,Toast.LENGTH_LONG).show();}
 public void onCreate(Bundle saved){
  super.onCreate(saved);
  updates=new Updates(this);
  Clock.init(this);openSettings="clock".equals(getIntent().getAction());
  FrameLayout root=new FrameLayout(this);
  if(Build.VERSION.SDK_INT>=30){
   getWindow().setDecorFitsSystemWindows(false);
   root.setOnApplyWindowInsetsListener((v,in)->{
    Insets i=in.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    v.setPadding(i.left,i.top,i.right,i.bottom);return WindowInsets.CONSUMED;
   });
  }
  web=new WebView(this);root.addView(web);setContentView(root);
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMediaPlaybackRequiresUserGesture(false);
  // The updater alone uses the network. Calendar records stay in the offline WebView.
  s.setBlockNetworkLoads(true);
  s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req){
    if(URL.equals(req.getUrl().toString())&&req.isForMainFrame())try{
      return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));
    }catch(IOException ignored){}
    return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
   }
   public void onPageFinished(WebView v,String url){
    if(openSettings){run("clockSettings()");openSettings=false;}
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   public void onPermissionRequest(PermissionRequest r){
    if(!"https://appassets.androidplatform.net".equals(r.getOrigin().toString().replaceFirst("/$",""))||!Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)){r.deny();return;}
    if(granted(Manifest.permission.CAMERA))r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
    else{camera=r;requestPermissions(new String[]{Manifest.permission.CAMERA},11);}
   }
   public void onPermissionRequestCanceled(PermissionRequest r){if(camera==r)camera=null;}
   public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
    if(picker!=null)picker.onReceiveValue(null);picker=cb;
    Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
    String accepted=Arrays.toString(params.getAcceptTypes());
    intent.setType(accepted.contains("image")?"image/*":accepted.contains("audio")?"audio/*":"*/*");
    try{startActivityForResult(intent,12);}catch(Exception e){cb.onReceiveValue(null);picker=null;}
    return true;
   }
  });
  web.addJavascriptInterface(new Bridge(),"WardAndroid");
  try(InputStream in=getAssets().open("index.html"); ByteArrayOutputStream html=new ByteArrayOutputStream()){
   byte[] buf=new byte[8192]; int len;
   while((len=in.read(buf))!=-1)html.write(buf,0,len);
   web.loadDataWithBaseURL(URL,html.toString("UTF-8"),"text/html","UTF-8",URL);
  }catch(IOException missing){toast("Calendar assets unavailable.");}
  if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,()->goBack());
 }
 boolean granted(String permission){return checkSelfPermission(permission)==PackageManager.PERMISSION_GRANTED;}
 void goBack(){
  web.evaluateJavascript("typeof dialog!=='undefined' && dialog.open?(dialog.close(),true):typeof view!=='undefined' && view!=='calendar'?(navigate('calendar'),true):false",value->{if(!"true".equals(value))moveTaskToBack(true);});
 }
 public void onBackPressed(){goBack();}
 public void onNewIntent(Intent i){super.onNewIntent(i);if("clock".equals(i.getAction()))run("clockSettings()");}
 public void onResume(){super.onResume();if(web!=null){web.onResume();run("window.refreshClock?.()");}updates.resume();}
 public void onPause(){updates.pause();if(web!=null)web.onPause();super.onPause();}
 public void onDestroy(){updates.close();if(web!=null){web.removeJavascriptInterface("WardAndroid");web.destroy();web=null;}super.onDestroy();}
 public void onRequestPermissionsResult(int code,String[] names,int[] grants){
  super.onRequestPermissionsResult(code,names,grants);
  if(code==11&&camera!=null){
   if(granted(Manifest.permission.CAMERA))camera.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else camera.deny();camera=null;
  }
  if(code==10)run("window.refreshClock?.()");
 }
 protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request==Updates.INSTALL_ACCESS){updates.returnedFromSettings();return;}
  Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
  if(request==12&&picker!=null){
   if(uri!=null&&!"content".equals(uri.getScheme()))uri=null;
   picker.onReceiveValue(uri==null?null:new Uri[]{uri});picker=null;
  }else if(request==13&&uri!=null&&download!=null){
   try(OutputStream out=getContentResolver().openOutputStream(uri)){out.write(download.getBytes("UTF-8"));toast("Calendar file saved");}
   catch(Exception e){toast("Could not save this file.");}
   download=null;
  }
 }
 private void permission(String k){
  try{
   if("banner".equals(k)){
    startActivity(new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
     .putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()).putExtra(Settings.EXTRA_CHANNEL_ID,Clock.BANNER));
   }else if("notify".equals(k)){
    if(Build.VERSION.SDK_INT>=33&&!granted(Manifest.permission.POST_NOTIFICATIONS)&&!Clock.db(this).getBoolean("asked",false)){
     Clock.db(this).edit().putBoolean("asked",true).apply();
     requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},10);return;
    }
    startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));
   }else if("exact".equals(k)&&Build.VERSION.SDK_INT>=31)startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,appUri));
   else if("screen".equals(k)&&Build.VERSION.SDK_INT>=34)startActivity(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,appUri));
   else toast("Already available on this phone.");
  }catch(Exception ex){startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,appUri));}
 }
 public class Bridge{
  @JavascriptInterface public String readTone(String id){return ToneFiles.read(Main.this,id);}
  @JavascriptInterface public boolean writeTone(String audio){return ToneFiles.save(Main.this,audio);}
  @JavascriptInterface public void testTone(String id){Clock.db(Main.this).edit().putString("testTone",ToneFiles.valid(id)).apply();}
  @JavascriptInterface public String version(){return updates.version();}
  @JavascriptInterface public void checkUpdate(){runOnUiThread(()->updates.check(true));}
  @JavascriptInterface public void bannerOnly(boolean on){Clock.db(Main.this).edit().putBoolean("bannerOnly",on).apply();}
  @JavascriptInterface public void sync(String payload){Clock.sync(Main.this,payload);}
  @JavascriptInterface public String status(){return Clock.status(Main.this);}
  @JavascriptInterface public boolean test(){return Clock.test(Main.this);}
  @JavascriptInterface public void enable(boolean on){
   Clock.db(Main.this).edit().putBoolean("active",on).remove("test").apply();if(!on)stopService(new Intent(Main.this,Sound.class));Clock.schedule(Main.this);
  }
  @JavascriptInterface public void permission(String key){runOnUiThread(()->Main.this.permission(key));}
  @JavascriptInterface public void share(String body){
   runOnUiThread(()->startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,body),"Share schedule")));
  }
  @JavascriptInterface public void exportFile(String text,String name){
   runOnUiThread(()->{download=text;startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("text/calendar").putExtra(Intent.EXTRA_TITLE,name),13);});
  }
 }
}
