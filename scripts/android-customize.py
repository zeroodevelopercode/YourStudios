from pathlib import Path
import xml.etree.ElementTree as ET
root=Path('android/app/src/main')
ns='http://schemas.android.com/apk/res/android'
ET.register_namespace('android',ns)
manifest=root/'AndroidManifest.xml'
tree=ET.parse(manifest)
activity=tree.getroot().find('application/activity')
activity.set('{'+ns+'}screenOrientation','landscape')
tree.write(manifest,encoding='utf-8',xml_declaration=True)
java=root/'java/id/zello/yourstudios/MainActivity.java'
java.write_text("""package id.zello.yourstudios;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
  @Override public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
    immersive();
  }
  private void immersive() {
    getWindow().getDecorView().setSystemUiVisibility(
      View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN |
      View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN |
      View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
  }
  @Override public void onWindowFocusChanged(boolean focus) {
    super.onWindowFocusChanged(focus);
    if(focus) immersive();
  }
}
""")
# Replace generated launcher icons with a custom studio cube mark.
import subprocess, sys
subprocess.check_call([sys.executable, '-m', 'pip', 'install', '--user', 'Pillow'])
from PIL import Image, ImageDraw
for folder in (root/'res').glob('mipmap-*'):
    for name in ('ic_launcher.png','ic_launcher_round.png','ic_launcher_foreground.png'):
        path=folder/name
        if not path.exists(): continue
        old=Image.open(path); w,h=old.size
        im=Image.new('RGBA',(w,h),(24,26,32,255))
        d=ImageDraw.Draw(im)
        def pts(seq): return [(int(x*w),int(y*h)) for x,y in seq]
        d.polygon(pts([(.5,.22),(.76,.36),(.5,.51),(.24,.36)]),fill=(225,228,235,255))
        d.polygon(pts([(.24,.39),(.48,.53),(.48,.79),(.24,.65)]),fill=(142,149,164,255))
        d.polygon(pts([(.52,.53),(.76,.39),(.76,.65),(.52,.79)]),fill=(190,196,208,255))
        im.save(path)
