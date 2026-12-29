package ph.ward6.clerkcalendar;

import android.content.*;
import android.content.pm.PackageInstaller;
import android.widget.Toast;

public final class InstallResult extends BroadcastReceiver {
    static final String ACTION="ph.ward6.clerkcalendar.INSTALL_RESULT";

    @Override public void onReceive(Context context,Intent result){
        if(!ACTION.equals(result.getAction()))return;
        int status=result.getIntExtra(PackageInstaller.EXTRA_STATUS,PackageInstaller.STATUS_FAILURE);
        if(status==PackageInstaller.STATUS_PENDING_USER_ACTION){
            Intent confirm=result.getParcelableExtra(Intent.EXTRA_INTENT);
            if(confirm!=null){
                try{
                    context.startActivity(confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                    return;
                }catch(ActivityNotFoundException | SecurityException ignored){}
            }
        }
        if(status==PackageInstaller.STATUS_SUCCESS)return;
        String message=status==PackageInstaller.STATUS_FAILURE_ABORTED?"Update cancelled.":"Update not installed. Open Check for updates to try again.";
        Toast.makeText(context,message,Toast.LENGTH_LONG).show();
    }
}
