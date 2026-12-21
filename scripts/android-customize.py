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
# Generate launcher PNGs using only the Python standard library.
import struct, zlib
def chunk(tag, data):
    return struct.pack('!I', len(data)) + tag + data + struct.pack('!I', zlib.crc32(tag + data) & 0xffffffff)
def inside(x,y,poly):
    hit=False
    j=len(poly)-1
    for i in range(len(poly)):
        xi,yi=poly[i]; xj,yj=poly[j]
        if (yi>y)!=(yj>y) and x < (xj-xi)*(y-yi)/(yj-yi)+xi:
            hit=not hit
        j=i
    return hit
faces=[
    ([(.5,.22),(.76,.36),(.5,.51),(.24,.36)],(225,228,235)),
    ([(.24,.39),(.48,.53),(.48,.79),(.24,.65)],(142,149,164)),
    ([(.52,.53),(.76,.39),(.76,.65),(.52,.79)],(190,196,208))]
for folder in (root/'res').glob('mipmap-*'):
    for name in ('ic_launcher.png','ic_launcher_round.png','ic_launcher_foreground.png'):
        path=folder/name
        if not path.exists(): continue
        w,h=struct.unpack('!II',path.read_bytes()[16:24])
        raw=bytearray()
        for y in range(h):
            raw.append(0)
            for x in range(w):
                color=(24,26,32)
                for poly,fill in faces:
                    if inside((x+.5)/w,(y+.5)/h,poly): color=fill
                raw.extend(color)
        png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!2I5B',w,h,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(bytes(raw)))+chunk(b'IEND',b'')
        path.write_bytes(png)
