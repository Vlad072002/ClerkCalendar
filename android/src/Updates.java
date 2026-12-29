package ph.ward6.clerkcalendar;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.widget.Toast;
import java.io.*;
import java.util.Arrays;
import java.util.concurrent.*;

final class Updates {
    static final int INSTALL_ACCESS = 70;
    private static final long CHECK_INTERVAL = 60*60*1000L;
    private final Main activity;
    private final SharedPreferences prefs;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private boolean foreground, busy, manual, closed;
    private ReleaseFeed pending;
    private AlertDialog dialog;
    private String version;
    private PackageInfo installed;

    Updates(Main context) {
        activity=context;
        prefs=context.getSharedPreferences("app_updates",Context.MODE_PRIVATE);
        try {
            installed=context.getPackageManager().getPackageInfo(context.getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES);
            version=installed.versionName;
        } catch(PackageManager.NameNotFoundException ignored) {}
    }

    String version(){return version==null?"":version;}

    private boolean visible(){
        return !closed && foreground && !activity.isFinishing() && !activity.isDestroyed();
    }

    void resume(){
        foreground=true;
        if(pending==null)check(false);
    }

    void pause(){foreground=false;}

    void close(){
        closed=true;
        worker.shutdownNow();
        dismiss();
    }

    private void dismiss(){
        if(dialog!=null)dialog.dismiss();
        dialog=null;
    }

    private void toast(String message){
        if(visible())Toast.makeText(activity,message,Toast.LENGTH_LONG).show();
    }

    void check(boolean requested){
        if(version==null || !visible())return;
        if(busy){
            if(requested){ manual=true;toast("Checking for updates…"); }
            return;
        }
        if(pending!=null || (dialog!=null && dialog.isShowing()))return;
        long last=prefs.getLong("last_"+version,0);
        long elapsed=System.currentTimeMillis()-last;
        if(!requested && elapsed>=0 && elapsed<CHECK_INTERVAL)return;
        busy=true;manual=requested;
        if(requested)toast("Checking for updates…");
        worker.execute(()->{
            try {
                ReleaseFeed update=ReleaseFeed.latest(version);
                activity.runOnUiThread(()->{
                    busy=false;
                    if(!visible())return;
                    prefs.edit().putLong("last_"+version,System.currentTimeMillis()).apply();
                    if(update==null){
                        if(manual)toast("ClerkCalendar "+version+" is up to date.");
                        return;
                    }
                    dialog=new AlertDialog.Builder(activity)
                        .setTitle("Update available")
                        .setMessage("ClerkCalendar "+update.version+" is ready. Download it here and confirm the update in Android. Your saved calendar stays on this device.")
                        .setPositiveButton("Update now",(d,w)->start(update))
                        .setNegativeButton("Later",null)
                        .show();
                });
            }catch(Exception ex){
                activity.runOnUiThread(()->{
                    busy=false;
                    if(manual)toast("Could not check for updates. Check your internet connection and try again later.");
                });
            }
        });
    }

    private void start(ReleaseFeed offer){
        if(!visible())return;
        if(activity.getPackageManager().canRequestPackageInstalls()){
            download(offer);
            return;
        }
        dialog=new AlertDialog.Builder(activity)
            .setTitle("Allow app updates")
            .setMessage("Android needs permission for ClerkCalendar to open the installer. Allow this source in Settings, then return to continue.")
            .setPositiveButton("Open Settings",(d,w)->{
                pending=offer;
                Intent permission=new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+activity.getPackageName()));
                try{activity.startActivityForResult(permission,INSTALL_ACCESS);}
                catch(ActivityNotFoundException ex){pending=null;toast("Install permission is unavailable on this phone.");}
            }).setNegativeButton("Cancel",null).show();
    }

    void returnedFromSettings(){
        // onActivityResult runs before onResume. Continue only the release the user selected.
        activity.getWindow().getDecorView().post(()->{
            ReleaseFeed offer=pending;
            pending=null;
            if(offer==null || !visible())return;
            if(activity.getPackageManager().canRequestPackageInstalls())download(offer);
            else toast("Update cancelled. You can try again from Check for updates.");
        });
    }

    private void download(ReleaseFeed offer){
        if(busy||!visible())return;
        busy=true;
        dialog=new AlertDialog.Builder(activity).setTitle("Updating ClerkCalendar")
            .setMessage("Downloading and verifying version "+offer.version+"…").setCancelable(false).show();
        worker.execute(()->{
            File apk=null;
            PackageInstaller installer=activity.getPackageManager().getPackageInstaller();
            int sessionId=-1;
            try {
                apk=File.createTempFile("release-", ".apk", activity.getCacheDir());
                offer.download(apk);
                PackageInfo next=activity.getPackageManager().getPackageArchiveInfo(apk.getPath(),PackageManager.GET_SIGNING_CERTIFICATES);
                if(next==null || !activity.getPackageName().equals(next.packageName)
                    || !offer.version.equals(next.versionName) || next.getLongVersionCode()<=installed.getLongVersionCode()
                    || next.signingInfo==null || installed.signingInfo==null
                    || !Arrays.equals(next.signingInfo.getApkContentsSigners(),installed.signingInfo.getApkContentsSigners())){
                    throw new SecurityException("Package or signing identity does not match");
                }
                PackageInstaller.SessionParams params=new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                params.setAppPackageName(activity.getPackageName());
                params.setSize(apk.length());
                if(Build.VERSION.SDK_INT>=31)params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_REQUIRED);
                sessionId=installer.createSession(params);
                try(PackageInstaller.Session session=installer.openSession(sessionId);
                    InputStream in=new FileInputStream(apk);
                    OutputStream out=session.openWrite("base.apk",0,apk.length())){
                    byte[] buf=new byte[32768];
                    int n;
                    while((n=in.read(buf))!=-1)out.write(buf,0,n);
                    session.fsync(out);
                }
                final int id=sessionId;
                activity.runOnUiThread(()->submit(installer,id));
            }catch(Exception ex){
                if(sessionId!=-1)abandon(installer,sessionId);
                activity.runOnUiThread(()->{
                    busy=false;dismiss();
                    toast(ex instanceof SecurityException?"The update could not be verified. Installation stopped.":"Download failed. Try again from Check for updates.");
                });
            }finally{if(apk!=null)apk.delete();}
        });
    }

    private static void abandon(PackageInstaller installer,int id){
        try{installer.abandonSession(id);}catch(Exception ignored){}
    }

    private void submit(PackageInstaller installer,int id){
        busy=false;dismiss();
        if(!visible()){abandon(installer,id);return;}
        try(PackageInstaller.Session session=installer.openSession(id)){
            Intent callback=new Intent(activity,InstallResult.class).setAction(InstallResult.ACTION);
            int flags=PendingIntent.FLAG_UPDATE_CURRENT;
            // PackageInstaller fills in the status and Android confirmation intent.
            if(Build.VERSION.SDK_INT>=31)flags|=PendingIntent.FLAG_MUTABLE;
            PendingIntent result=PendingIntent.getBroadcast(activity,id,callback,flags);
            session.commit(result.getIntentSender());
        }catch(Exception ex){
            abandon(installer,id);
            toast("Unable to open the Android installer.");
        }
    }
}
