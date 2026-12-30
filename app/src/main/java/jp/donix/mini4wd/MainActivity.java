package jp.donix.mini4wd;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
public class MainActivity extends Activity {
 private WebView web; private ValueCallback<Uri[]> chooser; private TextToSpeech tts; private boolean ttsReady; private File pendingBackup; private BufferedWriter backupWriter;
 private static final int PICK=101,SAVE=102;
 @Override public void onCreate(Bundle savedInstanceState){
 super.onCreate(savedInstanceState); web=new WebView(this); setContentView(web);
 WebSettings s=web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(true); s.setMediaPlaybackRequiresUserGesture(true);
 web.addJavascriptInterface(new Bridge(),"AndroidDONIX");
 web.setWebViewClient(new WebViewClient(){
 @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){
 Uri u=req.getUrl(); String p=u.getPath();
 if("https".equals(u.getScheme())&&"appassets.androidplatform.net".equals(u.getHost())&&p!=null&&p.startsWith("/assets/")&&!p.contains("..")){
 String asset=p.substring(8); String mime=asset.endsWith(".js")?"application/javascript":asset.endsWith(".css")?"text/css":asset.endsWith(".png")?"image/png":asset.endsWith(".webp")?"image/webp":"text/html";
 try{return new WebResourceResponse(mime,"UTF-8",getAssets().open(asset));}catch(IOException e){}
 }return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
 }
 @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req){return !"https://appassets.androidplatform.net/assets/index.html".equals(req.getUrl().toString());}
 });
 web.setWebChromeClient(new WebChromeClient(){@Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> cb,FileChooserParams params){if(chooser!=null)chooser.onReceiveValue(null);chooser=cb;try{startActivityForResult(params.createIntent(),PICK);}catch(Exception e){chooser.onReceiveValue(null);chooser=null;}return true;}});
 tts=new TextToSpeech(this,status->{if(status==TextToSpeech.SUCCESS&&tts!=null)ttsReady=tts.setLanguage(Locale.JAPAN)>=TextToSpeech.LANG_AVAILABLE;});
 web.loadUrl("https://appassets.androidplatform.net/assets/index.html");
 }
 private final class Bridge{
 @JavascriptInterface public void speak(String message,int commentary){runOnUiThread(()->{if(ttsReady){if(commentary==1&&tts.isSpeaking())return;tts.setPitch(commentary==1?.85f:1.03f);tts.setSpeechRate(commentary==1?.98f:1.12f);tts.speak(message,TextToSpeech.QUEUE_ADD,null,"donix-"+System.nanoTime());}});}
 @JavascriptInterface public void stopVoice(){runOnUiThread(()->{if(tts!=null)tts.stop();});}
 @JavascriptInterface public synchronized boolean beginBackup(){abortBackup();try{pendingBackup=File.createTempFile("donix-backup-", ".json",getCacheDir());backupWriter=new BufferedWriter(new OutputStreamWriter(new FileOutputStream(pendingBackup),StandardCharsets.UTF_8));return true;}catch(IOException e){abortBackup();return false;}}
 @JavascriptInterface public synchronized boolean appendBackup(String chunk){try{if(backupWriter==null)return false;backupWriter.write(chunk);return true;}catch(IOException e){abortBackup();return false;}}
 @JavascriptInterface public synchronized void abortBackup(){try{if(backupWriter!=null)backupWriter.close();}catch(IOException e){}backupWriter=null;if(pendingBackup!=null)pendingBackup.delete();pendingBackup=null;}
 @JavascriptInterface public synchronized boolean finishBackup(){try{if(backupWriter==null)return false;backupWriter.close();backupWriter=null;runOnUiThread(()->{Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("application/json");i.putExtra(Intent.EXTRA_TITLE,"DONIX-4WD-backup.json");try{startActivityForResult(i,SAVE);}catch(Exception e){abortBackup();Toast.makeText(MainActivity.this,"保存先を開けません",Toast.LENGTH_SHORT).show();web.evaluateJavascript("backupFinished()",null);}});return true;}catch(IOException e){abortBackup();return false;}}

 }
 @Override protected void onActivityResult(int request,int result,Intent intent){super.onActivityResult(request,result,intent);
 if(request==PICK&&chooser!=null){chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,intent));chooser=null;}
 if(request==SAVE){final File file=pendingBackup;pendingBackup=null;if(result==RESULT_OK&&intent!=null&&file!=null){final Uri uri=intent.getData();new Thread(()->{String msg="バックアップを保存しました";try(InputStream in=new FileInputStream(file);OutputStream out=getContentResolver().openOutputStream(uri)){if(out==null)throw new IOException();byte[] buf=new byte[65536];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);}catch(Exception e){msg="保存に失敗しました";}finally{file.delete();}final String message=msg;runOnUiThread(()->{Toast.makeText(this,message,Toast.LENGTH_LONG).show();web.evaluateJavascript("backupFinished()",null);});}).start();}else{if(file!=null)file.delete();web.evaluateJavascript("backupFinished()",null);}}}

 @Override public void onBackPressed(){web.evaluateJavascript("if(!document.getElementById('modal').classList.contains('hidden')){closeEdit();}else if(race && race.running){quitRace();}else{navTo('home');}",null);}
 @Override protected void onDestroy(){if(tts!=null){tts.stop();tts.shutdown();}if(chooser!=null)chooser.onReceiveValue(null);web.destroy();super.onDestroy();}
}