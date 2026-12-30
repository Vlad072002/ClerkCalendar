package ph.ward6.clerkcalendar;
import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.media.MediaMetadataRetriever;
import android.media.MediaPlayer;
import android.util.Base64;
import java.io.*;
import java.nio.file.*;

final class ToneFiles {
    static String valid(String id){
        if(id==null)return "general";
        switch(id){
            case "general":case "sacrament":case "calling":case "baptism":
            case "relief":case "youth":case "eq":case "fhe":case "chime":case "custom":return id;
            default:return "general";
        }
    }
    private static File custom(Context c){return new File(c.getFilesDir(),"personal-tone");}
    private static String asset(String id){return "tone_"+valid(id)+".mp3";}

    static synchronized String read(Context c,String id){
        boolean local="custom".equals(id);
        try(InputStream in=local?new FileInputStream(custom(c)):c.getAssets().open(asset(id));
            ByteArrayOutputStream bytes=new ByteArrayOutputStream()){
            byte[] buf=new byte[16384];int n;
            while((n=in.read(buf))!=-1)bytes.write(buf,0,n);
            String type=local?Clock.db(c).getString("mime","audio/mpeg"):"audio/mpeg";
            return "data:"+type+";base64,"+Base64.encodeToString(bytes.toByteArray(),Base64.NO_WRAP);
        }catch(Exception e){return "";}
    }
    static synchronized boolean save(Context c,String uri){
        File pending=new File(c.getFilesDir(),"personal-temp");
        try{
            if(uri==null)return false;
            if(uri.isEmpty()){
                Files.deleteIfExists(custom(c).toPath());
                Clock.db(c).edit().remove("mime").apply();return true;
            }
            int index=uri.indexOf(',');
            if(index<0||index>90||uri.length()>4194400||!uri.substring(0,index).matches("data:audio/[a-zA-Z0-9.+_-]+;base64"))return false;
            byte[] data=Base64.decode(uri.substring(index+1),Base64.NO_WRAP);
            if(data.length<1||data.length>3145728)return false;
            try(FileOutputStream out=new FileOutputStream(pending)){out.write(data);}
            MediaMetadataRetriever meta=new MediaMetadataRetriever();
            try{
                meta.setDataSource(pending.getPath());
                long ms=Long.parseLong(meta.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION));
                if(ms<=0||ms>60150||!"yes".equals(meta.extractMetadata(MediaMetadataRetriever.METADATA_KEY_HAS_AUDIO)))return false;
            }finally{meta.release();}
            MediaPlayer check=new MediaPlayer();
            try{check.setDataSource(pending.getPath());check.prepare();}finally{check.release();}
            Files.move(pending.toPath(),custom(c).toPath(),StandardCopyOption.REPLACE_EXISTING);
            Clock.db(c).edit().putString("mime",uri.substring(5,uri.indexOf(';'))).apply();
            return true;
        }catch(Exception ex){return false;}
        finally{pending.delete();}
    }
    static synchronized void source(Context c,MediaPlayer player,String id)throws IOException{
        if("custom".equals(id)&&custom(c).isFile()){
            try(FileInputStream f=new FileInputStream(custom(c))){player.setDataSource(f.getFD());}
        }else{
            try(AssetFileDescriptor fd=c.getAssets().openFd(asset("custom".equals(id)?"general":id))){
                player.setDataSource(fd.getFileDescriptor(),fd.getStartOffset(),fd.getLength());
            }
        }
    }
}
