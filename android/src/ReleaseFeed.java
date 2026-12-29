package ph.ward6.clerkcalendar;

import java.io.*;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.Locale;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONArray;
import org.json.JSONObject;

/** Only stable releases of this repository can offer an update. No account token is used. */
final class ReleaseFeed {
    private static final String REPO = "Vlad072002/ClerkCalendar";
    private static final String LATEST = "https://api.github.com/repos/" + REPO + "/releases/latest";
    private static final String VERSION = "[0-9]{1,8}\\.[0-9]{1,8}\\.[0-9]{1,8}";
    private static final int MAX_APK = 32 * 1024 * 1024;
    final String version, url, digest;
    final long size;

    private ReleaseFeed(String version, String url, String digest, long size) {
        this.version = version;
        this.url = url;
        this.digest = digest;
        this.size = size;
    }

    static boolean newer(String candidate, String installed) {
        if (installed.matches("[0-9]{1,8}\\.[0-9]{1,8}")) installed += ".0";
        if (!candidate.matches(VERSION) || !installed.matches(VERSION)) return false;
        String[] a = candidate.split("\\."), b = installed.split("\\.");
        for (int i=0; i<3; i++) {
            int diff = Integer.parseInt(a[i]) - Integer.parseInt(b[i]);
            if (diff != 0) return diff > 0;
        }
        return false;
    }

    static ReleaseFeed parse(JSONObject release, String installed) throws Exception {
        if (release.optBoolean("draft") || release.optBoolean("prerelease")) return null;
        String tag = release.getString("tag_name");
        if (!tag.startsWith("v") || !newer(tag.substring(1), installed)) return null;
        String expected = "https://github.com/" + REPO + "/releases/download/" + tag + "/ClerkCalendar.apk";
        JSONArray assets = release.getJSONArray("assets");
        for (int i=0; i<assets.length(); i++) {
            JSONObject item = assets.getJSONObject(i);
            if (!"ClerkCalendar.apk".equals(item.optString("name"))) continue;
            String hash = item.optString("digest");
            long size = item.optLong("size",0);
            if ("uploaded".equals(item.optString("state")) && size>0 && size<=MAX_APK
                    && hash.matches("sha256:[a-fA-F0-9]{64}") && expected.equals(item.optString("browser_download_url"))) {
                return new ReleaseFeed(tag.substring(1),expected,hash.substring(7).toLowerCase(Locale.US),size);
            }
        }
        throw new IOException("Release does not have a valid APK yet");
    }

    static ReleaseFeed latest(String installed) throws Exception {
        ByteArrayOutputStream body = new ByteArrayOutputStream();
        fetch(LATEST,body,1024*1024);
        return parse(new JSONObject(new String(body.toByteArray(), StandardCharsets.UTF_8)),installed);
    }

    static boolean trusted(URL u) {
        String host = u.getHost().toLowerCase(Locale.US);
        return "https".equals(u.getProtocol()) && (u.getPort()==-1 || u.getPort()==443) && u.getUserInfo()==null
            && (host.equals("api.github.com") || host.equals("github.com") ||
                host.equals("release-assets.githubusercontent.com") || host.equals("objects.githubusercontent.com"));
    }

    private static void fetch(String location, OutputStream output, long limit) throws IOException {
        URL u = new URL(location);
        for(int redirects=0; redirects<=4; redirects++) {
            if (!trusted(u)) throw new IOException("Unexpected update host");
            HttpsURLConnection c = (HttpsURLConnection) u.openConnection();
            try {
                c.setConnectTimeout(11000);
                c.setReadTimeout(20000);
                c.setUseCaches(false);
                c.setInstanceFollowRedirects(false);
                c.setRequestProperty("User-Agent","ClerkCalendar-Android");
                c.setRequestProperty("Accept-Encoding","identity");
                int status = c.getResponseCode();
                if(status==301 || status==302 || status==303 || status==307 || status==308) {
                    u = new URL(u,c.getHeaderField("Location"));
                    continue;
                }
                if(status!=200 || c.getContentLengthLong()>limit) throw new IOException("Update unavailable");
                try (InputStream in = c.getInputStream()) {
                    byte[] buffer = new byte[16384];
                    long size=0;
                    int n;
                    while ((n=in.read(buffer))!=-1) {
                        if (Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
                        size+=n;
                        if (size>limit) throw new IOException("Too large");
                        output.write(buffer,0,n);
                    }
                }
                return;
            } finally { c.disconnect(); }
        }
        throw new IOException("Too many redirects");
    }

    void download(File target) throws Exception {
        MessageDigest sha = MessageDigest.getInstance("SHA-256");
        try (DigestOutputStream out = new DigestOutputStream(new FileOutputStream(target), sha)) {
            fetch(url,out,size);
        }
        StringBuilder hex = new StringBuilder();
        for(byte b: sha.digest()) hex.append(String.format(Locale.US,"%02x",b & 255));
        if (target.length()!=size || !hex.toString().equals(digest)) throw new SecurityException("Invalid APK digest");
    }
}
