from PIL import Image,ImageDraw,ImageFilter
import math,random
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'public'/'demo'
root.mkdir(exist_ok=True)
# Original stylized automotive artwork; not a photograph or evidence of work.
def artwork(w,h,mode):
    im=Image.new('RGB',(w,h)); px=im.load(); random.seed(21+mode)
    for y in range(h):
      for x in range(w):
        k=max(0,1-math.hypot((x-w*.45)/w,(y-h*.35)/h)*1.6); g=random.randrange(0,5); px[x,y]=(int(19+38*k)+g,int(24+42*k)+g,int(26+45*k)+g)
    d=ImageDraw.Draw(im)
    if mode==2:
      cx,cy=w//2,h//2; r=int(w*.43)
      for j in range(r,0,-1):
        t=j/r; col=(int(19+60*(1-t)),int(23+64*(1-t)),int(25+68*(1-t)));d.ellipse((cx-j,cy-j,cx+j,cy+j),fill=col)
      for rr,col in [(int(r*.74),'#9caaa7'),(int(r*.69),'#293331'),(int(r*.58),'#657571')]:d.ellipse((cx-rr,cy-rr,cx+rr,cy+rr),fill=col)
      for a in range(0,360,45):
        a=math.radians(a); z=[(cx+math.cos(a+da)*rr,cy+math.sin(a+da)*rr) for da,rr in [(-.07,r*.12),(-.10,r*.65),(.10,r*.65),(.07,r*.12)]];d.polygon(z,fill='#c4ceca')
      d.ellipse((cx-r*.17,cy-r*.17,cx+r*.17,cy+r*.17),fill='#202827',outline='#c1c8c4',width=5)
    else:
      for x in range(-w,w*2,w//5):d.line((x,h*.78,w*.5+(x-w*.5)*.4,h*.26),fill='#414c4d',width=3)
      for i in range(5):d.rectangle((w*.08+i*w*.21,h*.09,w*.13+i*w*.21,h*.12),fill='#d0d9cd')
      d.ellipse((w*.10,h*.65,w*.92,h*.88),fill='#111617');
      def poly(points,fill):d.polygon([(int(x*w),int(y*h)) for x,y in points],fill=fill)
      poly([(.11,.61),(.17,.51),(.32,.48),(.44,.33),(.64,.34),(.77,.47),(.88,.51),(.94,.63),(.91,.72),(.12,.72)],'#697b7b' if mode==1 else '#b2aaa0')
      poly([(.35,.48),(.46,.36),(.63,.36),(.73,.47)],'#16242b');poly([(.48,.37),(.50,.47),(.35,.47)],'#30474c');poly([(.15,.56),(.36,.50),(.74,.50),(.90,.55),(.88,.59),(.17,.62)],'#aab8b2' if mode==1 else '#d7cdc1');poly([(.13,.65),(.92,.62),(.90,.73),(.15,.73)],'#334243')
      for x in [.29,.76]:
        cy=h*.71;r=h*.105;cx=w*x;d.ellipse((cx-r,cy-r,cx+r,cy+r),fill='#101719');r*=.64;d.ellipse((cx-r,cy-r,cx+r,cy+r),fill='#9ca7a6');r*=.73;d.ellipse((cx-r,cy-r,cx+r,cy+r),fill='#293737');
      poly([(.84,.53),(.91,.56),(.92,.60),(.83,.58)],'#e4f5d2');poly([(.14,.55),(.20,.54),(.20,.57),(.14,.59)],'#d56b53')
      d.line((w*.37,h*.51,w*.69,h*.51),fill='#d8dfd7',width=3)
    return im
for i,(w,h) in enumerate([(1200,760),(760,1000),(1200,760)],1):artwork(w,h,i).save(root/f'car{i}.jpg',quality=88,optimize=True)
