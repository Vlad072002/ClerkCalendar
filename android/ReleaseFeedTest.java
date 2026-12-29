package ph.ward6.clerkcalendar;

import java.io.File;
import java.net.URL;
import org.json.JSONObject;
import org.json.JSONArray;

public final class ReleaseFeedTest {
    public static void main(String[] args) throws Exception {
        assert ReleaseFeed.newer("1.10.0","1.9.9");
        assert ReleaseFeed.newer("1.1.0","1.0");
        assert !ReleaseFeed.newer("1.1.0","1.1.0");
        assert !ReleaseFeed.newer("1.0.0","1.1.0");
        assert !ReleaseFeed.newer("1.1.0-beta","1.0");
        assert !ReleaseFeed.trusted(new URL("https://github.com.example.org/test"));
        assert !ReleaseFeed.trusted(new URL("http://github.com/test"));
        String official="https://github.com/Vlad072002/ClerkCalendar/releases/download/v1.2.0/ClerkCalendar.apk";
        JSONObject apk=new JSONObject().put("name","ClerkCalendar.apk").put("state","uploaded")
            .put("browser_download_url",official).put("size",1234)
            .put("digest","sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef");
        JSONObject feed=new JSONObject().put("tag_name","v1.2.0").put("assets",new JSONArray().put(apk));
        assert ReleaseFeed.parse(feed,"1.1.0").version.equals("1.2.0");
        assert ReleaseFeed.parse(feed,"1.2.0")==null;
        assert ReleaseFeed.parse(feed.put("prerelease",true),"1.1.0")==null;
        feed.put("prerelease",false);
        apk.put("browser_download_url","https://example.org/ClerkCalendar.apk");
        try{ReleaseFeed.parse(feed,"1.1.0"); throw new AssertionError();}catch(java.io.IOException expected){}
        System.out.println("Version selection, stable releases and GitHub URL checks passed.");
        if(args.length==1){
            ReleaseFeed live=ReleaseFeed.latest("0.0.0");
            if(live==null)throw new AssertionError("No public stable release");
            live.download(new File(args[0]));
            System.out.println("Public release downloaded and verified: "+live.version+" ("+live.size+" bytes)");
        }
    }
}
