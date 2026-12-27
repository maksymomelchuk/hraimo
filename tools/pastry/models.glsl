// Every sweet is a formula (signed distance function). y is up, z looks at the viewer, size about -1..1.
#define PI 3.14159265
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0,1);
#define H(o) fract(sin(dot(i+o,vec3(127.1,311.7,74.7)))*43758.5453)
 return mix(mix(mix(H(e.xxx),H(e.yxx),f.x),mix(H(e.xyx),H(e.yyx),f.x),f.y),mix(mix(H(e.xxy),H(e.yxy),f.x),mix(H(e.xyy),H(e.yyy),f.x),f.y),f.z);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cyl(vec3 p,float R0,float h,float r){vec2 d=vec2(length(p.xz)-R0+r,abs(p.y)-h+r);return min(max(d.x,d.y),0.)+length(max(d,0.))-r;}
float tor(vec3 p,float a,float b){return length(vec2(length(p.xz)-a,p.y))-b;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float seg2(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
// part of a ring; the opening looks up for s=1 (smile), down for s=-1
float arc2(vec2 p,float r,float a,float s){p.y*=-s;p.x=abs(p.x);vec2 e=vec2(sin(a),cos(a));return (e.y*p.x>e.x*p.y)?length(p-e*r):abs(length(p)-r);}

// materials
#define DOUGH 1.
#define CHOC 2.
#define PINK 3.
#define CREAM 4.
#define RED 5.
#define GREEN 6.
#define INK 7.
#define WHITE 8.
#define SPR 9.
#define WAFER 10.
#define WRAP 11.
#define SEED 12.
#define BUTTER 13.
#define STEEL 14.
#define GLOW 15.
#define TOAST 16.
#define ZIG 17.
#define BOXA 18.
#define BOXB 19.
#define PAPER 20.
#define BERRY 21.
#define ROLL 22.
#define MACA 23.
#define ZEFIR 24.
#define CRUST 25.
#define MOUTH 26.
#define VISOR 27.
#define JELLY 28.
#define GING 29.
#define ICING 30.
#define TRAYD 31.
#define PARCH 32.
#define WOOD 33.
#define OVEN 34.
#define FIRE 35.
#define GOLD 36.
#define COOKIE 37.
#define SUGAR 38.
#define SWIRL 39.
#define MINT 40.
#define FOLD 42.
#define SPONGE 43.
#define ORANGE 44.
#define PLUM 45.
#define GLAZE 46.
#define FLAME 47.
#define SQUEEZED 70.
#define TWIST 48.
#define GLASS 66.
#define VIOLET 67.
#define LIME 68.

uniform int uMood;     // 0 awake, 1 glad, 2 bored, 3 shocked, 4 stern (robot only), 5 bit a pepper
vec4 cheek=vec4(0,0,0,-1); // face centre, size
// Faces lie on whatever body is under them, like beads of icing. Every sweet has its own character.
float pad(float d2,float bd,float r,float b){return length(max(vec2(d2-r+b,bd),0.))-b+min(max(d2-r+b,bd),0.);}
#define SMIRK 0
#define DIVA 1
#define SHADES 2
#define CHILL 3
#define DANDY 4
#define GOOFY 5
#define NERD 6
#if MODEL==2||MODEL==22||MODEL==41
#define WHO SMIRK
#elif MODEL==1||MODEL==25
#define WHO DIVA
#elif MODEL==3
#define WHO SHADES
#elif MODEL==4||MODEL==42
#define WHO CHILL
#elif MODEL==5||MODEL==21
#define WHO DANDY
#elif MODEL==23||MODEL==43
#define WHO GOOFY
#else
#define WHO NERD
#endif
float rbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec2 face(vec3 p,float bd,vec2 c,float s,vec2 res){
 cheek=vec4(c,s,1.);
 if(p.z<0.||abs(p.x-c.x)>s*.72||abs(p.y-c.y)>s*.6)return res;
 vec2 q=(p.xy-c)/s;float b=bd/s,sd=q.x>0.?1.:-1.;
 bool glad=uMood==1,bored=uMood==2,oops=uMood==3;
 vec2 e=vec2(abs(q.x)-.245,q.y-.04);
#define ADD(d,th,m) res=U(res,vec2((d)*s,m))
#define INKPAD(d2,r) res=U(res,vec2(pad(d2,b,(r)+.007,.028)*s,INK))
 if(uMood==5){/* A pepper! Eyes and mouth as wide, or as tightly shut, as they go; everybody in their own way. */
  vec2 w=vec2(abs(q.x)-.25,q.y-.07);float shut=min(seg2(w,vec2(.085,.085),vec2(-.07,.0)),seg2(w,vec2(.085,-.085),vec2(-.07,.0)));
  vec2 m=q-vec2(0,-.2);float my=1.;
  if(WHO==SMIRK){INKPAD(shut,.034);INKPAD(seg2(vec2(abs(q.x)-.25,q.y-.27),vec2(-.08,-.04),vec2(.08,.03)),.024);}
  else if(WHO==CHILL){vec2 u=vec2(abs(q.x)-.25,q.y-.09);res=U(res,vec2(pad(length(u),b,.165,.05)*s,WHITE+.6));res=U(res,vec2(pad(length(u-vec2(-.02,.0)),b-.05,.03,.02)*s,INK));INKPAD(seg2(vec2(abs(q.x)-.25,q.y-.36),vec2(-.08,.02),vec2(.08,-.03)),.024);my=1.25;}
  else if(WHO==SHADES){vec2 g=R(-.2)*(q-vec2(.02,.36));vec2 h=vec2(abs(g.x)-.215,g.y);float l=min(rbox(h,vec2(.185-.35*max(-h.y,0.),.125),.075),rbox(g-vec2(0,.075),vec2(.4,.028),.02));res=U(res,vec2(pad(l,b-.05,.0,.045)*s,VISOR));INKPAD(shut,.034);}
  else if(WHO==GOOFY){float r=sd>0.?.175:.115;vec2 u=vec2(abs(q.x)-.25,q.y-.1);res=U(res,vec2(pad(length(u),b,r,.05)*s,WHITE+.6));res=U(res,vec2(pad(length(q-vec2(sd*.25,.1)-(sd>0.?vec2(.05,.06):vec2(.02,-.04))),b-.05,.036,.02)*s,INK));INKPAD(seg2(q-vec2(sd*.25,sd>0.?.35:.28),vec2(-.08,.0),vec2(.08,.02)),.024);}
  else{vec2 u=vec2(abs(q.x)-.25,q.y-.07);res=U(res,vec2(pad(length(u),b-.01,.15,.03)*s,WHITE+.6));float d=min(abs(length(u)-.175),seg2(vec2(abs(q.x),q.y-.09),vec2(0,0),vec2(.08,0.)));res=U(res,vec2(pad(d,b-.03,.028,.022)*s,CHOC));INKPAD(seg2(vec2(abs(q.x)-.25,q.y-.33),vec2(-.08,.04),vec2(.08,-.02)),.024);}
  float d=length((m)*vec2(1.,my<1.1?1.1:.95))-.17;res=U(res,vec2(pad(d,b,.0,.024)*s,INK));
  if(WHO==NERD){float t=max(d+.03,max(m.y-.12,.055-m.y));res=U(res,vec2(pad(max(t,.004-abs(m.x)),b-.018,0.,.012)*s,WHITE+.6));}
  if(WHO==GOOFY||WHO==SMIRK){float g=seg2(m,vec2(.02,-.06),vec2(.05,WHO==GOOFY?-.25:-.17))-.075;res=U(res,vec2(pad(max(g,m.y+.02),b-.02,0.,.035)*s,MOUTH));}
  else{float g=max(d+.03,length(m-vec2(0,-.15))-.105);res=U(res,vec2(pad(g,b-.016,0.,.014)*s,MOUTH));}
  return res;
 }
 if(WHO==SHADES){
  vec2 g=q-vec2(0,.05);if(oops){g.y+=.1;g=R(-.24)*g;}
  vec2 h=vec2(abs(g.x)-.215,g.y);float w=.185-.35*max(-h.y,0.);float l=rbox(h,vec2(w,.125),.075);l=min(l,rbox(g-vec2(0,.075),vec2(.4,.028),.02));
  res=U(res,vec2(pad(l,b-.02,.0,.045)*s,VISOR));
  if(oops){vec2 k=vec2(abs(q.x)-.2,q.y-.17);res=U(res,vec2(pad(length(k),b,.035,.03)*s,INK));}
 }else{
  float r=WHO==GOOFY&&sd>0.?.105:.082;
  if(glad){float d=WHO==GOOFY?min(seg2(e,vec2(.06,.07),vec2(-.06,.0)),seg2(e,vec2(.06,-.07),vec2(-.06,.0))):arc2(e+vec2(0,.06),.1,1.1,-1.);INKPAD(d,.032);}
  else if(oops){res=U(res,vec2(pad(length(e),b,.125,.05)*s,WHITE+.6));res=U(res,vec2(pad(length(e-vec2(-.012*1.,-.01)),b-.05,.042,.02)*s,INK));}
  else{
   float lid=bored?-.0:WHO==CHILL||WHO==DANDY?.028:9.;
   float d=max(length(e*vec2(1.,.88))-r,e.y-lid);res=U(res,vec2(pad(d,b,0.,.045)*s,INK));
   if(lid<1.)INKPAD(seg2(e,vec2(-r-.022,lid),vec2(r+.022,lid)),.02);
   vec2 hl=q-vec2(sd*.245-.028+(bored?.06:0.),bored?.0:lid<1.?.035:.075);if(!bored)res=U(res,vec2(pad(length(hl),b-.034,.024,.014)*s,WHITE));
  }
  if(WHO==DIVA){vec2 k=vec2(abs(q.x)-.245,q.y-.04);float y=glad?-.0:0.;float d=min(seg2(k,vec2(.07,.045+y),vec2(.135,.085+y)),seg2(k,vec2(.045,.075+y),vec2(.09,.135+y)));if(!oops)INKPAD(d,.02);}
  if(WHO==NERD){float d=min(abs(length(e)-.165),seg2(vec2(abs(q.x),q.y-.06),vec2(0,0),vec2(.085,0.)));res=U(res,vec2(pad(d,b-.03,.026,.022)*s,CHOC));}
 }
 // eyebrows say the most
 if(WHO!=NERD&&WHO!=SHADES){float up=oops?.11:glad?.06:0.,til=0.;
  if(WHO==SMIRK&&!oops&&!glad){up=sd>0.?.085:-.015;til=sd>0.?.05:-.03;}
  if(WHO==DANDY&&!oops){up+=.02;til=.035;}if(WHO==CHILL)up-=.02;if(WHO==GOOFY)up+=sd>0.?.07:.02;if(bored){up=sd>0.?.03:-.02;til=0.;}
  if(oops)til=-.04;
  if(WHO!=DIVA||oops)INKPAD(seg2(vec2(abs(q.x)-.245,q.y-.19-up),vec2(-.07,-.012-til*.5),vec2(.075,.0+til*.5)),.021);}
 vec2 m=q-vec2(0,-.13);
 if(WHO==DANDY){vec2 k=vec2(abs(q.x),q.y+.085);float d=smin(length((k-vec2(.07,.0))*vec2(1.,1.5))-.062,seg2(k,vec2(.1,-.005),vec2(.19,.0))-.026,.06);d=smin(d,arc2(k-vec2(.2,.05),.05,.9,1.)-.014,.03);res=U(res,vec2(pad(d,b-.01,0.,.04)*s,CHOC));m.y+=.055;}
 if(glad){float d=max(length(m*vec2(1.,1.05)-vec2(0,.05))-.17,m.y-.05);res=U(res,vec2(pad(d,b,.0,.024)*s,INK));
  float t=max(max(d+.026,-(m.y-.005)),m.y-.05);res=U(res,vec2(pad(t,b-.018,0.,.012)*s,WHITE+.6));float g=max(d+.03,length(m-vec2(0,-.13))-.085);res=U(res,vec2(pad(g,b-.016,0.,.014)*s,MOUTH));}
 else if(oops){INKPAD(length((m+vec2(0,.02))*vec2(1.15,.9)),.062);}
 else if(bored){INKPAD(seg2(m,vec2(-.075,-.012),vec2(.085,.018)),.022);}
 else if(WHO==GOOFY){float d=max(length(m-vec2(0,.045))-.15,m.y-.045);res=U(res,vec2(pad(d,b,0.,.022)*s,INK));float g=smax(length((m-vec2(.045,-.085))*vec2(1.,.8))-.062,m.y-.0,.02);res=U(res,vec2(pad(g,b-.022,0.,.03)*s,MOUTH));}
 else if(WHO==CHILL){INKPAD(arc2(m-vec2(0,.06),.13,.75,1.),.023);}
 else if(WHO==DANDY){INKPAD(arc2(m-vec2(0,.05),.075,.8,1.),.02);}
 else if(WHO==NERD){float d=rbox(m,vec2(.095,.035),.03);res=U(res,vec2(pad(d,b,0.,.022)*s,INK));float t=max(rbox(m,vec2(.082,.022),.02),.004-abs(m.x));res=U(res,vec2(pad(t,b-.016,0.,.012)*s,WHITE+.6));}
 else{vec2 k=R(-.32)*(m-vec2(.025,.075));INKPAD(arc2(k,.14,.72,1.),.024);INKPAD(seg2(m,vec2(.135,.045),vec2(.155,.085)),.02);}
 return res;}




vec2 croissant(vec3 p){
 vec3 q=p-vec3(0,-.28,0);float R0=.5;float a=atan(q.x,q.y);float ac=clamp(a,-2.0,2.0);
 vec3 c=vec3(sin(ac)*R0,cos(ac)*R0,0);float u=abs(ac)/2.0;float tr=mix(.47,.13,pow(u,1.35));
 float s=max(0.,(abs(ac)-.52)*2.9);float seg=fract(s);float step_=abs(ac)<.52?.95-.5*pow(abs(ac)/.52,3.):smoothstep(0.,.2,seg)*(1.-.5*seg);
 float d=length((q-c)*vec3(1,1,1.05))-tr-.075*step_*(1.-.5*u)+.035;
 return face(p,d,vec2(0,.3),1.02,vec2(d*.62,DOUGH));}



vec2 robotEyes(vec3 p,float bd,vec2 c,float s,vec2 r){
 vec2 q=(p.xy-c)/s;vec2 e=vec2(abs(q.x)-.25,q.y-.05);float d;if(p.z<0.)return r;
 if(uMood==1)d=min(arc2(e+vec2(0,.05),.1,1.2,-1.),arc2(q-vec2(0,-.03),.12,1.05,1.));
 else if(uMood==2)d=min(seg2(e,vec2(-.09,0),vec2(.09,0)),seg2(q,vec2(-.05,-.16),vec2(.05,-.16)));
 else if(uMood==3)d=min(min(seg2(e,vec2(-.07,-.07),vec2(.07,.07)),seg2(e,vec2(-.07,.07),vec2(.07,-.07))),arc2(q-vec2(0,-.22),.09,1.05,-1.));
 else if(uMood==5){float a=atan(e.y,e.x),l=length(e);d=min(abs(l-.1),l-.03);vec2 z=vec2(abs(mod(q.x+.075,.15)-.075),q.y+.2);d=min(d,max(seg2(z,vec2(0.,-.045),vec2(.075,.045)),abs(q.x)-.2));}
 else if(uMood==4)d=min(seg2(e,vec2(-.1,-.045),vec2(.1,.055)),seg2(q,vec2(-.11,-.16),vec2(.11,-.16)));
 else d=min(seg2(e,vec2(0,-.05),vec2(0,.05))-.012,arc2(q-vec2(0,-.06),.1,1.05,1.));
 return U(r,vec2(pad(d,bd/s,.036,.03)*s,GLOW));}

vec2 toaster(vec3 p){
 float b=box(p-vec3(0,-.3,0),vec3(.82,.56,.5),.24);vec2 r=vec2(b,STEEL);
 float up=uMood==1?.16:uMood==5?.2:0.;
 for(int i=0;i<2;i++){vec3 q=p-vec3(0,.36+up,i==0?.16:-.2);if(i==1)q.x-=.0;float t=box(q,vec3(.5,.34,.07),.06);t=smin(t,box(q-vec3(0,.24,0),vec3(.57,.16,.07),.065),.06);r=U(r,vec2(t,TOAST));}
 float sl=box(p-vec3(0,.25,0),vec3(.64,.05,.36),.05);r=U(r,vec2(sl,PINK));
 float sc=smax(box(p-vec3(0,-.3,.45),vec3(.64,.34,.1),.09),-9.,.01);r=U(r,vec2(sc,VISOR));
 r=U(r,vec2(box(p-vec3(.9,-.12,.0),vec3(.12,.07,.12),.06),RED));
 r=U(r,vec2(min(cyl(p-vec3(-.5,-.88,0),.14,.07,.04),cyl(p-vec3(.5,-.88,0),.14,.07,.04)),CHOC));
 return robotEyes(p,sc,vec2(0,-.28),.95,r);}

// --- pieces, seen from above ---
// wafer rolls and a wreath of raspberries for the calm patisserie


// --- from the oven ---
float ging2(vec2 p){p.x=abs(p.x);float d=length(p-vec2(0,.4))-.44;d=smin(d,seg2(p,vec2(0,-.1),vec2(0,-.3))-.32,.16);d=smin(d,seg2(p,vec2(.1,-.13),vec2(.56,-.06))-.155,.12);d=smin(d,seg2(p,vec2(.12,-.4),vec2(.32,-.78))-.17,.12);return d;}
float extr(float d2,float z,float h,float r){vec2 d=vec2(d2+r,abs(z)-h+r);return min(max(d.x,d.y),0.)+length(max(d,0.))-r;}
vec2 ginger(vec3 p){float g=ging2(p.xy);vec2 bt=p.xy-vec2(.36,.86);float bite=min(min(length(bt)-.17,length(bt-vec2(-.17,.05))-.13),length(bt-vec2(.07,-.17))-.13);g=smax(g,-bite,.03);float b=extr(g,p.z,.17,.11)-.004*noise(p*22.);vec2 r=vec2(b*.9,GING);
 if(p.y<.06)r=U(r,vec2((length(vec2(max(abs(g+.075)-.004,0.),p.z-.17))-.026)*.8,ICING));
 r=U(r,vec2(min(length(p-vec3(0,-.12,.18))-.055,length(p-vec3(0,-.32,.18))-.055),RED));return face(p,b,vec2(0,.4),.96,r);}
vec2 pampushka(vec3 p){vec3 q=p-vec3(0,-.25,0);float b=ell(q,vec3(.86,.66,.8));b=smin(b,ell(q-vec3(0,.12,0),vec3(.7,.6,.68)),.1);vec2 r=vec2(b*.9,DOUGH);float a=atan(p.x,p.z);
 float g=ell(q-vec3(0,.02,0),vec3(.87,.69,.81));g=smin(g,ell(q-vec3(0,.14,0),vec3(.715,.615,.695)),.1);float len=.1*sin(a*5.+.7)+.05*sin(a*9.);g=smax(g,-(q.y-.33-len),.06);r=U(r,vec2(g*.75,PINK));
 for(int i=0;i<16;i++){float t=float(i)*2.4,e=.72+.05*float(i);vec3 d=vec3(sin(t)*cos(e),sin(e),cos(t)*cos(e));vec3 k=q-vec3(0,.14,0)-d*vec3(.72,.62,.7);vec3 w=.045*normalize(cross(d,vec3(cos(t*3.),.3,sin(t))));r=U(r,vec2(cap(k,-w,w,.022),SPR+.01*float(i%3)));}
 return face(p,b,vec2(0,-.32),1.12,r);}
vec2 cookie(vec3 p){float a=atan(p.x,p.y);vec3 q=p-vec3(0,-.04,0);vec2 bt=q.xy-vec2(.72,.74);float bite=min(min(length(bt)-.3,length(bt-vec2(-.3,.1))-.17),length(bt-vec2(.1,-.3))-.17);float b=extr(smax(length(q.xy)-.86-.018*sin(a*5.)-.012*sin(a*9.+1.),-bite,.04),q.z,.2,.12)-.02*noise(q*7.);vec2 r=vec2(b*.85,COOKIE);
 vec2 c[8]=vec2[8](vec2(-.5,.42),vec2(-.08,.6),vec2(.2,.68),vec2(.66,.02),vec2(-.68,-.02),vec2(-.42,-.5),vec2(.12,-.62),vec2(.5,-.42));for(int i=0;i<8;i++){vec3 k=q-vec3(c[i],.17);k.xy=R(float(i))*k.xy;r=U(r,vec2(box(k,vec3(.11,.09,.09),.05),CHOC));}
 return face(p,b,vec2(0,-.02),1.2,r);}
vec2 waffle(vec3 p){vec3 q=p-vec3(0,-.08,0);float o=box(q,vec3(.8,.8,.2),.14);vec2 g=abs(fract(q.xy/.4)-.5)*.4;float hole=max(g.x,g.y)-.14;float inner=max(abs(q.x)-.78,abs(q.y)-.78);float ctr=box(vec3(q.xy-vec2(0,.02),0),vec3(.5,.34,1.),.12);
 float cut=smax(max(hole,inner),-(ctr-.02),.02);cut=smax(cut,-(q.z-.1),.02);float b=smax(o,-cut,.05);vec2 r=vec2(b*.85,WAFER);
 float len=.14*sin(q.x*8.+.8)+.06*sin(q.x*15.);float s=smax(box(q,vec3(.83,.83,.235),.16),-(q.y-.52-len),.06);r=U(r,vec2(s*.8,PINK));
 return face(p,max(o,-9.),vec2(0,-.07),1.04,r);}
vec2 gingX(vec3 p){vec2 q=p.xy;q=R(.7854)*q;q=abs(q);float g=min(box(vec3(q,0),vec3(.86,.25,1.),.2),box(vec3(q,0),vec3(.25,.86,1.),.2));g=smin(box(vec3(q,0),vec3(.86,.25,1.),.2),box(vec3(q,0),vec3(.25,.86,1.),.2),.1);float b=extr(g,p.z,.2,.12)-.004*noise(p*22.);vec2 r=vec2(b*.9,GING);
 r=U(r,vec2(length(vec2(max(abs(g+.09)-.006,0.),p.z-.2))-.034,ICING));float m=max(q.x,q.y);r=U(r,vec2(length(vec3(min(q.x,q.y),mod(m+.09,.18)-.09,p.z-.2))-(m<.68?.036:-1.),ICING));return r;}
vec2 bublyk(vec3 p){vec3 q=p.xzy;float a=atan(p.y,p.x);float l=length(p.xy);float d=tor(q,.64,.31);vec2 r=vec2(d,DOUGH);float e=l>.64?1.:-1.;float g=tor(q-vec3(0,.04,0),.64,.312);g=smax(g,-(p.z-.02-.04*sin(a*6.+e)-.03*sin(a*5.+2.*e)),.06);r=U(r,vec2(g*.85,PINK));
 float y=(fract(a/(2.*PI)*15.+(l-.64)*1.5*sign(1.))-.5);float w=length(vec2(y*2.*PI/15.*l,length(vec2(l-.64,p.z-.04))-.315))-.026;w=max(w,.12-p.z);r=U(r,vec2(w*.6,ICING));return r;}
vec2 trayDark(vec3 p){float o=box(p-vec3(0,0,-.12),vec3(1.,1.,.14),.1);o=smax(o,-box(p-vec3(0,0,.12),vec3(.945,.945,.17),.07),.03);vec2 r=vec2(o*.9,TRAYD);
 float pitch=.627;vec2 id=clamp(floor(p.xy/pitch+.5),-1.,1.);vec3 q=p-vec3(id*pitch,0);float h=hash(id.x*3.+id.y+7.);q.xy=R((h-.5)*.07)*q.xy;float wv=.01*sin(q.x*7.+h*9.)*sin(q.y*6.+h*4.);r=U(r,vec2(box(q-vec3(0,0,-.03+wv),vec3(.29,.29,.012),.01)*.8,PARCH));return r;}
vec2 pairs(vec3 p){p/=.62;vec2 r=vec2(9.,0.);for(int i=0;i<2;i++){vec3 q=p-vec3(i==0?-.72:.72,i==0?-.35:-.35,i==0?0.:.0);q.xy=R(i==0?.12:-.12)*q.xy;float t=smax(ell(q-vec3(0,.1,0),vec3(.7,.56,.7)),-(q.y-.02),.05),b=smax(ell(q-vec3(0,-.3,0),vec3(.7,.4,.7)),q.y+.26,.05);float a=atan(q.x,q.z);float f=min(tor(q-vec3(0,.08,0),.62,.075),tor(q-vec3(0,-.31,0),.62,.075))+.05*noise(vec3(a*12.,q.y*16.,2.))-.03;r=U(r,vec2(min(t,b)*.8,MACA));r=U(r,vec2(f*.6,MACA+.1));r=U(r,vec2(cyl(q-vec3(0,-.11,0),.63,.2,.1),CREAM));
  vec2 h=(q.xy-vec2(0,.36))/.2;h.x=abs(h.x);float hd=(h.y+h.x>1.?length(h-vec2(.25,.75))-.3536:min(length(h-vec2(0,1.)),length(h-.5*max(h.x+h.y,0.))))*(h.y+h.x>1.?1.:sign(h.x-h.y));if(q.z>0.)r=U(r,vec2(pad(hd*.2,t,.0,.03),RED));}r.x*=.62;return r;}
vec2 boat(vec3 p){vec3 q=p-vec3(0,-.42,0);float t=clamp((q.y+.3)/.6,0.,1.);float sx=mix(.55,.95,t),sz=mix(.26,.44,t);float h=(length(vec2(q.x/sx,q.z/sz))-1.)*.3;h=smax(h,abs(q.y)-.28,.08);float a=atan(q.x/.9,q.z/.4);vec2 r=vec2(h*.8,CRUST);r=U(r,vec2(ell(q-vec3(0,.26,0),vec3(.84,.14,.36)),CREAM));r=U(r,vec2(cap(p,vec3(-.05,-.2,0),vec3(-.05,.9,0),.045),CHOC));
 vec2 s=p.xy-vec2(.02,.0);float bw=.1*sin(clamp((p.y+.05)/.85,0.,1.)*PI);float sl=max(max(-s.x,-(p.y-.0)),(s.x*.82+(p.y-.82)*.62));sl=extr(sl*.9,p.z-bw,.04,.035);r=U(r,vec2(sl*.7,PINK));vec2 s2=vec2(-(p.x+.13),p.y);float s3=max(max(-s2.x,-(p.y-.12)),(s2.x*.8+(p.y-.62)*.6));r=U(r,vec2(extr(s3*.9,p.z-bw*.6,.04,.035)*.7,ICING));for(int i=0;i<3;i++)r=U(r,vec2(length(p-vec3(-.36+.36*float(i),-.42,.38+(i==1?.02:-.03)))-.075,RED));return r;}
vec2 oven(vec3 p){float b=box(p-vec3(0,0,-.3),vec3(1.4,.93,.4),.16);vec2 r=vec2(b,OVEN);float w=box(p-vec3(0,-.16,.1),vec3(1.1,.52,.16),.13);float wi=box(p-vec3(0,-.16,.25),vec3(.95,.38,.3),.1);w=smax(w,-wi,.04);r=U(r,vec2(w,STEEL));r=U(r,vec2(box(p-vec3(0,-.16,.06),vec3(1.,.44,.06),.04),FIRE));
 r=U(r,vec2(cap(p,vec3(-.85,.44,.42),vec3(.85,.44,.42),.055),GOLD));r=U(r,vec2(min(cap(p,vec3(-.75,.44,.1),vec3(-.75,.44,.42),.05),cap(p,vec3(.75,.44,.1),vec3(.75,.44,.42),.05)),GOLD));
 for(int i=0;i<4;i++){vec3 q=p-vec3(-.9+.6*float(i),.7,.14);r=U(r,vec2(cyl(q.xzy,.115,.07,.04),i==3?RED:ICING));r=U(r,vec2(box(q-vec3(0,.04,.07),vec3(.018,.05,.02),.01),CHOC));}
 for(int i=0;i<3;i++){vec3 q=p-vec3(-.55+.55*float(i),-.36,.16);r=U(r,vec2(ell(q,vec3(.2,.13,.06)),DOUGH));}return r;}
vec2 shelf(vec3 p){float b=box(p,vec3(6.,.09,.5),.05);return vec2(b,WOOD);}
/* Repeats after 5.2 to the side (two boards) and 5.2 down (ten rows), so the picture tiles without a seam. */
vec2 table(vec3 p){float w=.52;float i=floor(p.y/w);float y=mod(p.y,w)-w*.5;i=mod(i,10.);float x=p.x+hash(i)*5.2;float j=mod(floor(x/2.6),2.);x=mod(x,2.6)-1.3;return vec2(box(vec3(x,y,p.z),vec3(1.295,w*.5-.004,.1),.018)*.8,WOOD+.01*floor(hash(i*3.+j)*9.));}
vec2 stand(vec3 p){vec2 r=vec2(cyl(p-vec3(0,.3,0),.95,.05,.045),ICING);float a=atan(p.x,p.z);r=U(r,vec2(tor(p-vec3(0,.28,0),.93,.05)+.015*cos(a*24.),ICING));float q=length(p.xz)-.12-.3*pow(clamp((-p.y-.0)/.45,0.,1.),2.5)-.2*pow(clamp((p.y+.05)/.33,0.,1.),2.);q=smax(q,abs(p.y+.08)-.36,.02);r=U(r,vec2(q*.3,ICING));return r;}


// --- find the pair: fifteen sweets that differ in their outline ---
float heart2(vec2 h){h.x=abs(h.x);return (h.y+h.x>1.?length(h-vec2(.25,.75))-.3536:min(length(h-vec2(0,1.)),length(h-.5*max(h.x+h.y,0.))))*(h.y+h.x>1.?1.:sign(h.x-h.y));}
float star2(vec2 p,float r,float k){float an=PI/5.,a=mod(atan(p.x,p.y)+an,2.*an)-an;p=length(p)*vec2(cos(a),abs(sin(a)));vec2 u=vec2(r,0),v=r*k*vec2(cos(an),sin(an));vec2 e=v-u,q=p-u;float d=length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));return d*sign(e.x*q.y-e.y*q.x)*-1.;}
/* A flat cookie with a glaze and a line of icing round it. */
vec2 iced(vec3 p,float g,float base,float glaze){float b=extr(g,p.z,.17,.1)-.004*noise(p*20.);vec2 r=vec2(b*.85,base);r=U(r,vec2(extr(g+.1,p.z-.14,.075,.06)*.85,glaze));return U(r,vec2((length(vec2(g+.09,p.z-.185))-.034)*.85,ICING));}
vec2 cupcake(vec3 p){float a=atan(p.x,p.z),l=length(p.xz);float w=smax(l-mix(.46,.66,clamp((p.y+.92)/.75,0.,1.))-.022*cos(a*24.),abs(p.y+.54)-.38,.04);vec2 r=vec2(w*.7,WRAP);
 float tw=a+p.y*2.2;vec3 q=p;float f=tor(q-vec3(0,-.1,0),.42,.27);f=smin(f,ell(q-vec3(0,-.02,0),vec3(.6,.25,.6)),.05);f=smin(f,tor(q-vec3(0,.2,0),.27,.225),.04);f=smin(f,ell(q-vec3(0,.46,0),vec3(.27,.24,.27)),.05);f+=.022*cos(tw*9.);r=U(r,vec2(f*.75,PINK));return U(r,vec2(length(p-vec3(.0,.76,.04))-.17,RED));}
vec2 icecream(vec3 p){float t=clamp((p.y+1.)/1.,0.,1.);float c=smax((length(p.xz)-.47*t)*.88,abs(p.y+.5)-.5,.03);vec2 r=vec2(c*.8,WAFER);float b=length(p-vec3(0,.14,0))-.45;b=smin(b,tor(p-vec3(0,-.03,0),.38,.12)+.03*sin(atan(p.x,p.z)*7.),.08);r=U(r,vec2(b*.85+.008*noise(p*9.),CREAM));
 float k=length(p-vec3(.03,.6,0))-.37;k=smin(k,tor(p-vec3(.03,.42,0),.29,.1)+.03*sin(atan(p.x,p.z)*6.+1.),.07);return U(r,vec2(k*.85,PINK));}
vec2 lollipop(vec3 p){vec3 q=p-vec3(0,.28,0);vec2 r=vec2(extr(length(q.xy)-.64,q.z,.17,.15),SWIRL);return U(r,vec2(cap(p,vec3(0,-.3,0),vec3(0,-.96,0),.06),ICING));}
const vec3 KNOT[25]=vec3[25](vec3(0.000,-0.740,0.000),vec3(0.146,-0.716,0.000),vec3(0.304,-0.684,0.000),vec3(0.450,-0.620,0.000),vec3(0.586,-0.503,0.000),vec3(0.710,-0.353,0.000),vec3(0.800,-0.200,0.000),vec3(0.849,-0.049,0.000),vec3(0.863,0.105,0.000),vec3(0.840,0.250,0.000),vec3(0.770,0.399,-0.001),vec3(0.663,0.539,-0.001),vec3(0.550,0.620,0.000),vec3(0.432,0.613,0.003),vec3(0.308,0.548,0.008),vec3(0.200,0.460,0.020),vec3(0.122,0.353,0.045),vec3(0.061,0.223,0.077),vec3(0.000,0.100,0.100),vec3(-0.064,-0.004,0.103),vec3(-0.129,-0.101,0.098),vec3(-0.200,-0.200,0.100),vec3(-0.287,-0.310,0.121),vec3(-0.380,-0.423,0.149),vec3(-0.460,-0.520,0.170));
vec2 pretzel(vec3 p){vec2 r=vec2(9.,DOUGH);float d=9.;for(int k=0;k<2;k++){vec3 q=p;if(k==1){q.x=-q.x;q.z+=.06;}float e=9.;for(int i=1;i<25;i++)e=smin(e,cap(q,KNOT[i-1],KNOT[i],.165-.0022*float(i)),.03);d=min(d,e);
 for(int i=1;i<25;i+=3){vec3 w=q-KNOT[i]-vec3(.05*sin(float(i)*5.),.05*cos(float(i)*3.),.15);w.xy=R(float(i))*w.xy;r=U(r,vec2(box(w,vec3(.04,.04,.03),.012),ICING));}}return U(r,vec2(d*.9,DOUGH));}
vec2 starCookie(vec3 p){return iced(p,star2(p.xy+vec2(0,.05),.93,.56)-.07,COOKIE,BUTTER);}
vec2 heartCookie(vec3 p){vec2 r=iced(p,heart2((p.xy+vec2(0,.86))/1.52)*1.52-.04,GING,RED);return r;}
vec2 cakeSlice(vec3 p){vec3 q=p-vec3(0,-.12,0);q.xz=R(-.5)*q.xz;/* a wedge with its tip to the left */
 float w=max(abs(q.z)*.92-(q.x+.95)*.36,q.x-.75);float b=smax(w,abs(q.y+.12)-.5,.05);vec2 r=vec2(b*.9,SPONGE);float g=smax(w-.035,abs(q.y-.4)-.1,.08);r=U(r,vec2(g*.9,PINK));
 r=U(r,vec2(max(w-.015,abs(q.y+.1)-.07)*.9,CREAM));r=U(r,vec2(smax(max(abs(q.z)*.92-(q.x+.95)*.36-.035,q.x-.8),max(.7-q.x,abs(q.y+.08)-.52),.05)*.9,PINK));
 for(int i=0;i<2;i++)r=U(r,vec2(ell(q-vec3(.42-.5*float(i),.62-.03*float(i),.0),vec3(.17,.19,.17)*(1.-.18*float(i))),i==0?RED:CREAM));return r;}
vec2 cherries(vec3 p){vec3 a=vec3(-.42,-.42,.05),b=vec3(.45,-.56,0),t=vec3(.12,.82,0);float d=min(length(p-a)-.4+.05*exp(-14.*length(p.xz-a.xz)),length(p-b)-.37+.05*exp(-14.*length(p.xz-b.xz)));vec2 r=vec2(d*.85,RED);vec3 m=vec3(-.2,.3,0),n=vec3(.4,.2,0);
 float s=smin(cap(p,a+vec3(0,.34,0),m,.032),cap(p,m,t,.032),.05);s=min(s,smin(cap(p,b+vec3(0,.31,0),n,.032),cap(p,n,t,.032),.05));r=U(r,vec2(s,GREEN));vec3 q=p-vec3(.44,.72,.02);q.xy=R(-.35)*q.xy;return U(r,vec2(max(ell(q,vec3(.36,.18,.07)),-(length(vec2(q.y,q.z-.08))-.018))*.8,GREEN));}
vec2 candy(vec3 p){vec3 q=p;q.xy=R(-.45)*q.xy;float b=ell(q,vec3(.5,.42,.42));float s=abs(q.x)-.45,a=atan(q.y,q.z);float w=.06+.42*pow(clamp(s/.48,0.,1.),.8);float e=max(abs(length(q.yz*vec2(1.,1.7))-w*(1.+.1*cos(a*10.)))-.03,abs(s-.24)-.25);e=smin(e,length(vec2(q.x-sign(q.x)*.5,length(q.yz)))-.1,.05);vec2 r=vec2(b*.85,SWIRL);return U(r,vec2(e*.45,SWIRL+.5));}
vec2 popsicle(vec3 p){vec3 q=p-vec3(0,.2,0);float c=length(max(abs(q.xy-vec2(0,.02))-vec2(.0,.3),0.))-.46;float g=min(c,extr(max(abs(q.x)-.46,abs(q.y+.3)-.33),0.,1.,.0));float b=extr(max(g,-(q.y+.6))+.0,q.z,.2,.15);b=smax(b,-(length(vec2(abs(q.x)-.17,q.z-.25))-.075),.05);vec2 r=vec2(b*.85,PINK);
 float ch=smax(b-.03,-(q.y-.12-.07*sin(q.x*13.+1.)-.04*sin(q.x*23.)),.04);r=U(r,vec2(ch*.8,CHOC));return U(r,vec2(extr(seg2(p.xy,vec2(0,-.3),vec2(0,-.88))-.1,p.z,.05,.04),WAFER));}
vec2 moonCookie(vec3 p){vec2 q=R(.35)*p.xy;float g=smax(length(q)-.9,.68-length(q-vec2(.46,0)),.1);vec2 r=iced(p,g,COOKIE,CHOC);for(int i=0;i<3;i++){float a=PI+(float(i)-1.)*.62;r=U(r,vec2(length(vec3(q-vec2(cos(a),sin(a))*(i==1?.55:.62),p.z-.21))-(i==1?.1:.07),ICING));}return r;}
vec2 cup(vec3 p){vec3 q=p-vec3(-.14,-.12,0);float l=length(q.xz);float o=smax(l-.6-.05*q.y,abs(q.y)-.58,.12);o=smax(o,-max(l-.52,-(q.y+.35)),.04);vec2 r=vec2(o*.85,MINT);r=U(r,vec2(cyl(q-vec3(0,.3,0),.55,.06,.03),CHOC));vec3 h=q-vec3(.66,-.02,0);r=U(r,vec2((length(vec2(length(h.xy*vec2(1.15,.9))-.29,h.z))-.085)*.85,MINT));
 r=U(r,vec2(box(q-vec3(-.18,.45,.12),vec3(.17,.14,.16),.06),ICING));vec3 m=q-vec3(.2,.44,-.05);m.xz=R(.6)*m.xz;r=U(r,vec2(box(m,vec3(.16,.14,.16),.06),PAPER));return r;}
vec2 house(vec3 p){vec3 q=p-vec3(0,-.1,0);q.xz=R(-.5)*q.xz;float b=box(q-vec3(0,-.34,0),vec3(.5,.42,.46),.04);float g=max(max(abs(q.x)*.77+(q.y-.62)*.64,-(q.y-.0)),abs(q.z)-.45);vec2 r=vec2(min(b,g),GING);vec2 k=vec2(abs(q.x),q.y);float rf=length(max(vec2(seg2(k,vec2(0,.76),vec2(.72,-.0))-.035,abs(q.z)-.54),0.))-.035;r=U(r,vec2(rf*.85,ICING));
 r=U(r,vec2(box(q-vec3(0,-.5,.46),vec3(.15,.25,.04),.03),CHOC));r=U(r,vec2(length(q-vec3(.0,.18,.45))-.12,RED));for(int i=0;i<2;i++){vec3 w=q-vec3(.5,-.3,-.2+.42*float(i));r=U(r,vec2(box(w,vec3(.03,.13,.12),.02),BUTTER));}r=U(r,vec2(box(q-vec3(.38,.62,-.2),vec3(.1,.24,.1),.03),RED));r=U(r,vec2(ell(q-vec3(0,-.78,0),vec3(.78,.09,.7)),ICING));return r;}
vec2 fish(vec3 p){p*=.92;p.x+=.06;vec2 q=p.xy-vec2(-.14,0);float b=ell(vec3(q,0),vec3(.68,.47,1.));vec2 t=vec2(q.x-.5,abs(q.y));float f=max(abs(t.x-.26)-.26,t.y-.1-.7*max(t.x,0.));f=max(f,-(length(vec2(t.x-.66,t.y))-.2));float g=smin(b,f,.12);g=smin(g,seg2(q,vec2(-.05,.42),vec2(.2,.5))-.08,.12);vec2 r=iced(p,g,COOKIE,ORANGE);
 r=U(r,vec2(length(vec3(q-vec2(-.38,.1),p.z-.2))-.085,ICING));r=U(r,vec2(length(vec3(q-vec2(-.4,.1),p.z-.27))-.045,INK));for(int i=0;i<3;i++){float d=abs(length(q-vec2(-.42+.24*float(i),0))-.3);d=max(d,abs(atan(q.y,q.x+.42-.24*float(i)))*.3-.24);r=U(r,vec2((length(vec2(max(d,0.),p.z-.215))-.022)*.8,ICING));}return r;}
// --- find the pair: a closed card is a parcel ---
/* Four corners folded to the middle. */
vec2 packet(vec3 p){vec2 a=abs(p.xy);float c=abs(a.x-a.y),m=max(a.x,a.y);float z=p.z-.06*(1.-m)-.02*noise(p*4.);z+=.035*exp(-c*34.);return vec2(box(vec3(p.xy,z),vec3(.95,.95,.1),.05)*.75,FOLD);}
vec2 sheet(vec3 p){vec2 a=abs(p.xy);float c=abs(a.x-a.y);return vec2(box(vec3(p.xy,p.z+.02*exp(-c*40.)-.012*noise(p*5.)),vec3(.95,.95,.03),.02)*.8,PARCH);}
vec2 seal(vec3 p){float a=atan(p.y,p.x);float d=extr(length(p.xy)-.86-.035*sin(a*5.+1.)-.025*sin(a*8.),p.z,.2,.17);float h=heart2((p.xy+vec2(0,.5))/.92)*.92;d=smax(d,-extr(h,p.z-.22,.07,.04),.05);return vec2(d*.8,GOLD);}
vec2 bakeTray(vec3 p){float o=box(p-vec3(0,0,-.12),vec3(1.,1.,.14),.1);return vec2(smax(o,-box(p-vec3(0,0,.12),vec3(.93,.93,.17),.07),.03)*.9,TRAYD);}

// --- the shelf: toys of more games ---
vec2 chili(vec3 p){vec3 q=p-vec3(0,-.1,0);q/=.94;float a=atan(q.x,q.z),l=length(q.xz);float w=smax(l-mix(.46,.68,clamp((q.y+.92)/.75,0.,1.))-.022*cos(a*24.),abs(q.y+.54)-.38,.04);vec2 r=vec2(w*.7,WRAP);
 float tw=a+q.y*2.2,f=tor(q-vec3(0,-.1,0),.42,.27);f=smin(f,ell(q-vec3(0,-.02,0),vec3(.6,.25,.6)),.05);f=smin(f,tor(q-vec3(0,.17,0),.24,.22),.05);f=smin(f,ell(q-vec3(0,.2,0),vec3(.3,.22,.3)),.05)+.022*cos(tw*9.);r=U(r,vec2(f*.75,CREAM));
 vec3 A=vec3(.5,.62,.12),B=vec3(.12,.47,.16),C=vec3(-.42,.5,.16),D=vec3(-.76,.86,.12);float d=9.;vec3 o=A;for(int i=1;i<=14;i++){float t=float(i)/14.;vec3 n=mix(mix(mix(A,B,t),mix(B,C,t),t),mix(mix(B,C,t),mix(C,D,t),t),t);d=smin(d,cap(p,o,n,.235*pow(1.-t*.93,.62)),.03);o=n;}r=U(r,vec2(d*.8,RED));
 float g=smin(ell(p-vec3(.63,.71,.12),vec3(.17,.17,.19)),cap(p,vec3(.66,.74,.12),vec3(.82,.93,.1),.055),.08);return U(r,vec2(g*.8,GREEN));}
vec2 squares(vec3 p){vec2 r=vec2(9.,0.);for(int i=0;i<4;i++){vec2 c=vec2(i%2==0?-.47:.47,i<2?-.47:.47);vec3 q=p-vec3(c,0);q.xy=R(i==0?.03:i==1?-.02:i==2?-.05:.06)*q.xy;vec2 e=abs(q.xy)-.32;float g=length(max(e,0.))+min(max(e.x,e.y),0.)-.12;r=U(r,iced(q,g,COOKIE,i==0?BUTTER:i==1?PINK:i==2?PLUM:GREEN));}return r;}
vec2 jar(vec3 p){vec2 r=vec2(cyl(p-vec3(0,-.86,0),.6,.09,.07),ICING);r=U(r,vec2(cyl(p-vec3(0,.52,0),.56,.05,.045),ICING));r=U(r,vec2(cyl(p-vec3(0,.68,0),.6,.13,.06)+.008*cos(atan(p.x,p.z)*40.),RED));r=U(r,vec2(length(p-vec3(0,.89,0))-.12,GOLD));
 for(int k=0;k<4;k++){float y=-.6+.315*float(k),h=float(k)*.5;float a=atan(p.x,p.z)/(2.*PI)*8.+h;float c=floor(a+.5);for(int j=-1;j<2;j++){float n=c+float(j),t=(n-h)/8.*2.*PI;float m=mod(n+8.+float(k)*3.,5.);r=U(r,vec2((length(p-vec3(sin(t)*.44,y,cos(t)*.44))-.18)*.9,m<.5?RED:m<1.5?BUTTER:m<2.5?PLUM:m<3.5?ICING:ORANGE));}}
 return U(r,vec2(cyl(p-vec3(0,-.15,0),.42,.66,.05),PINK));}
vec2 icingBag(vec3 p){vec3 q=p-vec3(-.34,-.62,0);q.xy=R(-.42)*q.xy;/* The tip is at zero, the bag goes up from it. */
 float a=atan(q.x,q.z),l=length(q.xz);vec2 r=vec2(smax(l-.055-.3*max(q.y,0.),abs(q.y-.12)-.14,.02)*.8,GOLD);float w=.1+.44*smoothstep(.1,.95,q.y)-.33*smoothstep(.92,1.12,q.y)+.2*smoothstep(1.12,1.4,q.y);float b=smax(l-w-.012*cos(a*11.)*smoothstep(.75,1.1,q.y),abs(q.y-.78)-.58,.05);r=U(r,vec2(b*.5,WRAP));r=U(r,vec2(tor(q-vec3(0,1.12,0),.2,.055)*.8,RED));
 float d=9.;vec2 o=vec2(-.34,-.68);for(int i=1;i<=22;i++){float t=float(i)/22.;vec2 n=vec2(-.34+1.1*t-.12*sin(t*18.85),-.78+.09*cos(t*18.85));d=smin(d,cap(p,vec3(o,0),vec3(n,.0),.085),.03);o=n;}r=U(r,vec2(d*.8,PINK));return r;}
// --- pepper: a cupcake with a surprise, cherries, their plate and their jar ---
/* A chili with its stem up, the tip swings to the right. */
vec2 pepper(vec3 p){float d=9.;vec3 a=vec3(-.2,.36,0);for(int i=1;i<9;i++){float t=float(i)/8.;vec3 b=vec3(-.2+.12*t+.55*t*t*t,.36-1.22*t+.12*t*t,0);float r=mix(.27,.035,pow(t,1.25));vec3 q=p-a,k=b-a;float h=clamp(dot(q,k)/dot(k,k),0.,1.);d=smin(d,length(q-k*h)-mix(mix(.27,.035,pow(t-.125,1.25)),r,h),.05);a=b;}
 vec2 r=vec2(d*.8,RED);float c=smax(ell(p-vec3(-.2,.47,0),vec3(.26,.17,.26)),-(p.y-.38-.05*cos(atan(p.x+.2,p.z)*5.)),.04);c=smin(c,cap(p,vec3(-.2,.55,0),vec3(-.16,.74,0),.065),.09);c=smin(c,cap(p,vec3(-.16,.74,0),vec3(-.03,.9,0),.055),.05);return U(r,vec2(c*.75,GREEN));}
/* The same cupcake after the bite: cherry gone, and something red looks out. */
vec2 spicy(vec3 p){vec2 r=cupcake(p);vec3 k=p-vec3(.12,.72,.12);float t=min(min(length(k)-.4,length(k-vec3(.36,-.16,.1))-.3),length(k-vec3(-.34,-.02,.12))-.26);float c=smax(r.x,-t,.03);r=vec2(c,-t>r.x-.01?SPONGE:r.y);if(p.y>.6&&r.y==RED)r=vec2(max(c,.02),SPONGE);
 vec3 q=(p-vec3(.2,.4,.25))/.88;q.xy=R(-.3)*q.xy;vec2 h=pepper(q);h.x*=.88;return U(r,h);}
/* What is left of a good one. */
vec2 paperCup(vec3 p){float a=atan(p.x,p.z),l=length(p.xz);float R0=mix(.5,.72,clamp((p.y+.5)/.5,0.,1.))+.022*cos(a*24.);float y=p.y+.24+.03*sin(a*3.);float o=smax(l-R0,abs(y)-.24,.03);o=smax(o,-max(l-R0+.05,-(y+.17)),.02);vec2 r=vec2(o*.6,WRAP);
 r=U(r,vec2((cyl(p-vec3(0,-.42,0),.47,.03,.02)+.02*noise(p*14.))*.8,SPONGE));for(int i=0;i<7;i++){float t=float(i)*2.3;r=U(r,vec2(box(p-vec3(cos(t)*(.12+.045*float(i)),-.35,sin(t)*(.12+.045*float(i))),vec3(.055-.004*float(i)),.03),i==2||i==5?PINK:SPONGE));}return r;}
vec2 cherry(vec3 p){vec3 q=p-vec3(0,-.26,0);vec2 r=vec2((length(q)-.6+.1*exp(-9.*length(q.xz)*length(q.xz)-4.*max(0.,.6-q.y)))*.8,RED);float s=min(cap(p,vec3(0,.2,0),vec3(.1,.55,0),.045),cap(p,vec3(.1,.55,0),vec3(.34,.88,0),.05));return U(r,vec2(smin(s,length(p-vec3(.35,.89,0))-.07,.05),GREEN));}
vec2 cherryJar(vec3 p){float l=length(p.xz);float b=length(max(vec2(l-.44,abs(p.y+.16)-.32),0.))-.36;b=smin(b,cyl(p-vec3(0,.44,0),.62,.12,.05),.07);vec2 r=vec2(b*.9,GLAZE);r=U(r,vec2(tor(p-vec3(0,.5,0),.61,.05),ICING));
 vec2 q=p.xy-vec2(0,-.2);float g=length(max(abs(q)-vec2(.2,.12),0.))-.28;if(p.z>0.)r=U(r,vec2(pad(g,b,.0,.03)*.8,ICING));return r;}
vec2 jarLid(vec3 p){vec2 r=vec2(smin(cyl(p-vec3(0,-.3,0),.78,.1,.06),ell(p-vec3(0,-.24,0),vec3(.68,.36,.68)),.06)*.85,GLAZE);r=U(r,vec2(tor(p-vec3(0,-.33,0),.75,.05),ICING));return U(r,vec2(ell(p-vec3(0,.26,0),vec3(.2,.18,.2)),RED));}
vec2 dish(vec3 p){float l=length(p.xz);float y=p.y-.16*pow(clamp(l,0.,1.),4.);float a=atan(p.x,p.z);return vec2(smax(l-.96-.02*cos(a*20.),abs(y)-.05,.05)*.6,ICING);}
/* Breath of fire, from the mouth on the left to the right. */
vec2 flame(vec3 p){float t=clamp((p.x+.95)/1.9,0.,1.);float w=.05+.42*pow(t,.8)*(1.-pow(t,5.));float d=length(vec3(max(abs(p.x)-.9,0.),p.y-.05*sin(p.x*6.),p.z))-w;
 for(int i=0;i<5;i++){float k=float(i);vec3 a=vec3(-.1+.05*k,(k-2.)*.11,0),b=vec3(.62+.33*(1.-abs(k-2.)*.42),(k-2.)*.34+.05*sin(k*4.),0);vec3 q=p-a,e=b-a;float h=clamp(dot(q,e)/dot(e,e),0.,1.);d=smin(d,length(q-e*h)-mix(.24,.012,h),.1);}
 return vec2(d*.6,FLAME);}
// --- draw with icing: the gingerbread to draw on, a piping bag ---
/* The seven colours of the bags, by uMood; the same ones as in src/games/drawing/icing.ts. */
vec3 squeezed(int i){return i==0?vec3(1.,.95,.9):i==1?vec3(1.,.72,.06):i==2?vec3(1.,.27,.5):i==3?vec3(.78,.015,.05):i==4?vec3(.16,.5,.1):i==5?vec3(.06,.4,.82):vec3(.13,.03,.022);}
/* A square plaque with a soft edge and a row of icing pearls that says: draw in here. */
vec2 plaque(vec3 p){float g=box(vec3(p.xy,0),vec3(.985,.985,1.),.13)+.006*sin(p.x*9.+1.)*sin(p.y*8.);float b=extr(g,p.z,.13,.1)-.006*noise(p*9.)-.003*noise(p*26.);vec2 r=vec2(b*.85,GING);
 vec2 a=abs(p.xy);if(a.x<a.y)a=a.yx;float n=.0918;float y=a.y<.8262?mod(a.y+n*.5,n)-n*.5:a.y-.8262;r=U(r,vec2(ell(vec3(a.x-.918,y,p.z-.135),vec3(.034,.034,.03))*.8,ICING));return U(r,vec2(ell(vec3(a-.889,p.z-.135),vec3(.034,.034,.03))*.8,ICING));}
vec2 bag(vec3 p){float a=atan(p.x,p.z),l=length(p.xz);float t=clamp((p.y+.66)/1.2,0.,1.);
 float b=smax((l-mix(.1,.47,pow(t,.8))-.014*t*cos(a*9.+p.y*2.))*.9,abs(p.y+.06)-.6,.16);vec2 r=vec2(b*.85,SQUEEZED);
 /* Twisted shut above, with a ruffle. */float u=clamp((p.y-.5)/.45,0.,1.);float w=mix(.34,.12,smoothstep(0.,.45,u))+.24*smoothstep(.5,1.,u);float c=smax(l-w-.03*cos(a*8.+p.y*7.),abs(p.y-.7)-.24,.05);r=U(r,vec2(c*.6,PAPER));r=U(r,vec2((tor(p-vec3(0,.67,0),.13,.05))*.9,RED));
 float k=clamp((p.y+.98)/.42,0.,1.);r=U(r,vec2(smax(l-mix(.06,.155,k)-.0,abs(p.y+.77)-.2,.02)*.85,GOLD));return U(r,vec2(length(p-vec3(0,-.97,0))-.055,SQUEEZED));}

// --- sweet squares: two kinds of icing between sugar pearls, on a scored biscuit ---
/* A twist of chocolate and cream. */
vec2 twistLine(vec3 p){float a=atan(p.z,p.y);return vec2(smax(length(p.yz)-.17-.034*cos(2.*a+p.x*11.),abs(p.x)-.9,.08)*.62,TWIST);}
/* Four drops of pink icing with a sugar point. */
vec2 dropLine(vec3 p){float i=clamp(floor(p.x/.45),-2.,1.)+.5;vec3 q=p-vec3(i*.45,0,0);float b=ell(q,vec3(.22,.22,.2));b=smin(b,ell(q-vec3(0,0,.15),vec3(.11,.11,.12)),.07);return U(vec2(b*.9,PINK),vec2(length(q-vec3(0,0,.25))-.062,ICING));}
vec2 pearl(vec3 p){return U(vec2(length(p-vec3(0,0,.1))-.74,ICING),vec2(cyl((p-vec3(0,0,-.3)).xzy,.95,.16,.13),BUTTER));}
vec2 tile(vec3 p){return vec2((box(p,vec3(.86,.86,.13),.12)-.012*noise(p*9.))*.85,PARCH);}
// --- sweet jars: the glass from outside, the same glass cut open, the lid, and two sweets of their own ---
/* Wall of the jar by its distance from the axis; a wide neck, so that every sweet fits through. */
float jarOut(vec3 p){float l=length(p.xz);float b=length(max(vec2(l-.205,abs(p.y+.09)-.75),0.))-.125;b=smin(b,max(l-.293,abs(p.y-.82)-.09),.05);return smin(b,length(vec2(l-.299,p.y-.905))-.032,.03);}
float jarIn(vec3 p){float l=length(p.xz);return min(length(max(vec2(l-.195,abs(p.y+.07)-.72),0.))-.11,max(l-.27,abs(p.y-.9)-.3));}
vec2 jarGlass(vec3 p){return vec2(smax(jarOut(p),-jarIn(p),.012)*.8,GLASS);}
vec2 jarBehind(vec3 p){return vec2(max(smax(jarOut(p),-jarIn(p),.012),p.z)*.8,GLASS);}
/* The same jars for more sweets: longer in the middle, by .4375 for each one. */
vec3 taller(vec3 p,float half_){p.y-=clamp(p.y,-half_,half_);return p;}
vec2 sweetsLid(vec3 p){vec3 q=p-vec3(0,.93,0);float d=cyl(q,.33,.055,.035);d=smin(d,ell(q-vec3(0,.05,0),vec3(.275,.085,.275)),.05);vec2 r=vec2(d*.85,RED);r=U(r,vec2(tor(q-vec3(0,-.03,0),.323,.022),GOLD));r=U(r,vec2(smin(length(q-vec3(0,.215,0))-.075,cyl(q-vec3(0,.13,0),.035,.05,.01),.03),GOLD));return r;}
vec2 bear(vec3 p){p.y+=.06;vec3 q=vec3(abs(p.x),p.yz);float d=ell(p-vec3(0,-.3,0),vec3(.47,.52,.36));d=smin(d,ell(p-vec3(0,.36,.04),vec3(.43,.38,.34)),.1);d=smin(d,length((q-vec3(.35,.7,0))*vec3(1,1,1.3))-.17,.05);d=smin(d,ell(p-vec3(0,.26,.34),vec3(.17,.13,.13)),.05);
 d=smin(d,cap(q,vec3(.36,-.08,.1),vec3(.56,-.2,.26),.145),.06);d=smin(d,cap(q,vec3(.3,-.66,.05),vec3(.46,-.76,.28),.175),.06);d=smax(d,-(length(q-vec3(.35,.72,.17))-.09),.04);vec2 r=vec2(d*.85,LIME);
 r=U(r,vec2(length(q-vec3(.15,.44,.36))-.048,INK));return U(r,vec2(ell(p-vec3(0,.31,.47),vec3(.06,.042,.04)),INK));}
vec2 petit(vec3 p){vec3 q=p-vec3(0,-.12,0);vec2 r=vec2(box(q,vec3(.76,.66,.7),.16),VIOLET);float len=.17*sin(q.x*7.4+.6)+.07*sin(q.x*15.+q.z*9.);float t=smax(box(q,vec3(.795,.7,.735),.18),-(q.y-.3-len*step(.3,q.z)*1.),.07);r=U(r,vec2(t*.7,ICING));
 r=U(r,vec2(length(q-vec3(0,.8,.08))-.15,GOLD));return U(r,vec2(cyl(q-vec3(0,-.67,0),.98,.045,.04)+.018*cos(atan(p.x,p.z)*22.),ICING));}

void mats(float id,vec3 p,out vec3 c,out float ro,out float coat,out vec3 em){
 ro=.55;coat=.0;em=vec3(0);c=vec3(1);float m=floor(id+.001);
 if(m==DOUGH){float n=noise(p*5.)*.5+noise(p*22.)*.25;c=mix(vec3(.93,.52,.17),vec3(.72,.29,.07),smoothstep(.2,.75,n));coat=.28;ro=.38;
#if MODEL==5
  float e=length(p.xz);c=mix(vec3(1.,.78,.42),vec3(.83,.42,.12),smoothstep(.13,.3,abs(p.y+.08)));if(p.y<-.42)c=mix(vec3(1.,.76,.4),vec3(.8,.38,.1),smoothstep(.02,.1,abs(abs(p.y+.665)-.115)<.0?0.:abs(mod(p.y+.665+.23,.23)-.115)));
#endif
#if MODEL==3
  vec3 q=p-vec3(0,-.28,0);float ab=abs(clamp(atan(q.x,q.y),-2.,2.));float s=ab<.52?1.-pow(ab/.52,3.)*.75:fract((ab-.52)*2.9);c=mix(vec3(.62,.22,.04),vec3(.98,.6,.2),smoothstep(0.,.55,s));c=mix(c,vec3(1.,.74,.36),.35*smoothstep(.4,1.,s)*noise(p*8.));
#endif
 }
 if(m==CHOC){c=vec3(.13,.028,.022);coat=.8;ro=.12;}
 if(m==PINK){c=vec3(.96,.2,.42);coat=.9;ro=.14;
#if MODEL==1
  c=vec3(1.,.42,.6);coat=.35;ro=.32;
#endif
#if MODEL==25
  c=vec3(.86,.05,.24);
#endif
#if MODEL==6||MODEL==26
  c=vec3(1.,.45,.6);ro=.3;
#endif
 }
 if(m==CREAM){c=vec3(1.,.9,.78);coat=.25;ro=.35;}
 if(m==RED){c=vec3(.84,.018,.05);coat=.9;ro=.1;
#if MODEL==2
  c=mix(vec3(.88,.022,.05),vec3(1.,.25,.17),smoothstep(.35,.85,p.y));coat=.8;ro=.16;
#endif
 }
 if(m==GREEN){c=vec3(.3,.52,.1);coat=.2;ro=.4;}
 if(m==INK){c=vec3(.055,.012,.035);coat=1.;ro=.08;}
 if(m==WHITE){c=vec3(1.);coat=.3;ro=.3;if(id<WHITE+.5&&MODEL!=25)em=vec3(.5);}
 if(m==SPR){float k=fract(id)*100.;c=k<.5?vec3(1.):k<1.5?vec3(1.,.72,.12):vec3(.42,.06,.3);coat=.6;ro=.2;}
 if(m==WAFER){float a=atan(p.x,p.z);vec2 w=abs(fract(vec2(a*2.2+p.y*4.4,a*2.2-p.y*4.4))-.5);c=mix(vec3(.95,.55,.2),vec3(.74,.33,.08),smoothstep(.3,.46,max(w.x,w.y)));ro=.5;coat=.1;
#if MODEL==44
  c=mix(vec3(.98,.62,.24),vec3(.78,.38,.1),smoothstep(.02,.17,p.z)*.0+.6*noise(p*5.)+.25*noise(p*24.));
#endif
#if MODEL==9
  c=vec3(.93,.55,.22);
#endif
 }
 if(m==WRAP){float a=atan(p.x,p.z);c=mix(vec3(1.,.42,.3),vec3(1.,.3,.22),(.5-.5*cos(a*26.))*smoothstep(.25,.75,abs(a)));ro=.6;}
 if(m==SEED){c=vec3(1.,.76,.3);coat=.5;ro=.2;}
 if(m==BUTTER){c=vec3(1.,.8,.3);coat=.4;ro=.3;}
 if(m==STEEL){c=vec3(1.,.86,.86);coat=.8;ro=.16;}
 if(m==VISOR){c=vec3(.06,.008,.03);coat=.8;ro=.07;}
 if(m==GLOW){c=vec3(1.,.7,.3);em=vec3(1.,.62,.2)*1.1;}
 if(m==TOAST){float e=max(abs(p.x)-.44,p.y-(uMood==1?.76:.6));c=mix(vec3(1.,.77,.45),vec3(.72,.33,.09),smoothstep(-.05,.05,e));ro=.7;}
 if(m==ZIG){c=vec3(1.,.55,.7);coat=.5;ro=.25;}
 if(m==BOXA){c=vec3(.74,.035,.15);coat=.7;ro=.2;}
 if(m==BOXB){c=vec3(.42,.015,.08);ro=.5;}
 if(m==PAPER){c=vec3(1.,.93,.86);ro=.8;}
 if(m==BERRY){c=vec3(.88,.035,.17);coat=.55;ro=.28;}
 if(m==ROLL){float an=0.;vec3 q=p;
  q.xy=R(.42)*(p-vec3(.34,.86,-.08)).xy;q.z=p.z+.08;float tw=fract(q.y*4.+atan(q.x,q.z)/(2.*PI));
  c=mix(vec3(.97,.66,.3),vec3(.66,.27,.07),smoothstep(.62,.72,tw)*(1.-smoothstep(.9,1.,tw)));ro=.45;coat=.15;}
 if(m==MACA){c=vec3(1.,.42,.56);ro=.42;coat=.15;if(fract(id)>.05)c=vec3(.98,.5,.6);c*=.94+.1*noise(p*40.);}
 if(m==ZEFIR){c=vec3(1.,.8,.84);ro=.7;}
 if(m==CRUST){float n=noise(p*6.)*.6+noise(p*30.)*.4;c=mix(vec3(1.,.66,.3),vec3(.82,.43,.14),n);ro=.6;coat=.08;}
 if(m==JELLY){c=mix(vec3(1.,.3,.06),vec3(1.,.5,.16),smoothstep(-.8,.3,p.y));coat=1.;ro=.09;}
 if(m==GING){c=mix(vec3(.6,.21,.055),vec3(.44,.13,.03),noise(p*6.)*.6+noise(p*28.)*.4);ro=.6;coat=.1;}
 if(m==ICING){c=vec3(1.,.95,.92);coat=.5;ro=.2;}
 if(m==TRAYD){c=vec3(.2,.05,.1);coat=.6;ro=.3;}
 if(m==PARCH){c=vec3(1.,.9,.8);ro=.9;}
 if(m==WOOD){/* The grain meets itself at both ends of the picture. */
#if MODEL==56
#define WIDE 5.2
#else
#define WIDE 4.
#endif
  float t=mod(p.x+WIDE*.5,WIDE);vec3 g=vec3(t*1.5+fract(id)*90.,p.y*26.,p.z*20.);float n=mix(noise(g),noise(g-vec3(WIDE*1.5,0,0)),smoothstep(WIDE*.8,WIDE,t));c=mix(vec3(.86,.48,.22),vec3(.72,.34,.13),n);
#if MODEL==56
  c=mix(vec3(.93,.6,.36),vec3(.84,.47,.25),n*.7+.3*fract(id)*9.);coat=.1;
#endif
coat=.25;ro=.35;}
 if(m==OVEN){c=vec3(1.,.42,.45);coat=.6;ro=.2;}
 if(m==FIRE){c=vec3(.2,.03,.01);float f=smoothstep(.35,-.6,p.y+.16*1.);em=mix(vec3(.55,.1,.03),vec3(1.7,.75,.2),f);}
 if(m==GOLD){c=vec3(1.,.7,.36);coat=1.;ro=.12;}
 if(m==COOKIE){c=mix(vec3(.96,.6,.27),vec3(.74,.36,.11),noise(p*5.)*.6+noise(p*24.)*.4);ro=.6;coat=.06;}
 if(m==MOUTH){c=vec3(1.,.3,.35);coat=.6;ro=.2;}
 if(m==SWIRL){float k;
#if MODEL==62
  vec2 q=p.xy-vec2(0,.28);k=fract(atan(q.y,q.x)/(2.*PI)*3.+length(q)*2.6);
#else
  vec2 q=R(-.45)*p.xy;k=fract(q.x*2.6+(id>39.4?.0:.8)*q.y+.25);
#endif
  c=mix(vec3(1.,.93,.88),MODEL==62?vec3(.86,.03,.1):vec3(.52,.07,.33),smoothstep(.46,.5,k)*(1.-smoothstep(.96,1.,k)));coat=.8;ro=.14;}
 if(m==MINT){c=vec3(.42,.72,.56);coat=.7;ro=.16;float y=p.y+.12;vec2 g=vec2(atan(p.x+.14,p.z)*2.2,y*3.2);vec2 f=fract(g)-.5;if(p.x<.42&&y<.4)c=mix(vec3(1.,.95,.9),c,smoothstep(.17,.2,length(f)));}
 if(m==FOLD){vec2 g=R(.7854)*p.xy*2.75+.5;vec2 f=fract(g)-.5;c=mix(vec3(1.,.93,.88),vec3(.9,.16,.36),smoothstep(.2,.225,length(f)));ro=.7;coat=.06;vec2 a=abs(p.xy);/* Two corners lie on top of the other two. */float k=a.y-a.x;c*=1.-(k<0.?.5*exp(k*13.):.12*exp(-k*30.));c*=k<0.?.93:1.;}
 if(m==SPONGE){c=mix(vec3(1.,.8,.46),vec3(.92,.6,.26),noise(p*9.)*.5+noise(p*30.)*.5);ro=.8;}
 if(m==PLUM){c=vec3(.4,.07,.36);coat=.8;ro=.14;}
 if(m==SQUEEZED){c=squeezed(uMood);coat=.8;ro=.16;}
 if(m==TWIST){vec3 q=p;
#if MODEL==141
  q=vec3(p.y,-p.x,p.z);
#endif
  float k=.5+.5*cos(2.*atan(q.z,q.y)+q.x*11.);c=mix(vec3(1.,.86,.7),vec3(.16,.035,.022),smoothstep(.2,.3,k));coat=.8;ro=.14;}
 if(m==GLASS){c=vec3(0);coat=2.2;ro=.05;}
 if(m==VIOLET){c=mix(vec3(.36,.16,.8),vec3(.6,.4,.98),smoothstep(-.8,.8,p.y));coat=.4;ro=.3;}
 if(m==LIME){c=mix(vec3(.12,.5,.06),vec3(.36,.8,.14),smoothstep(-.9,.8,p.y));coat=1.;ro=.1;}
 if(m==ORANGE){c=vec3(1.,.44,.08);coat=.8;ro=.14;}
 if(m==GLAZE){c=vec3(.3,.66,.56);coat=.8;ro=.14;}
 if(m==FLAME){float r=length(vec2(p.y,p.z*.0))/(.12+.42*clamp((p.x+1.)/1.7,0.,1.));float k=r+max(p.x-.1,0.)*.75;c=vec3(.0);em=mix(vec3(1.25,1.02,.5),vec3(1.2,.62,.06),smoothstep(.1,.6,k));em=mix(em,vec3(1.05,.2,.02),smoothstep(.55,1.15,k));}
 if(uMood==5&&(m==DOUGH||m==GING||m==COOKIE||m==WAFER||m==STEEL)){/* The heat climbs up. */c=mix(c,vec3(.96,.075,.03),.72*smoothstep(-.75,.45,p.y));}
 if(uMood==5&&m==TOAST)c*=vec3(.3,.2,.16);
 if(cheek.w>0.&&uMood!=5&&p.z>0.&&(m==DOUGH||m==PINK||m==CREAM||m==RED||m==WRAP||m==MACA||m==JELLY||m==GING||m==COOKIE||m==WAFER||m==CRUST)){vec2 q=(p.xy-cheek.xy)/cheek.z;float d=length(vec2(abs(q.x)-.43,q.y+.1)*vec2(.85,1.15));c=mix(c,(m==RED)?vec3(1.,.42,.38):vec3(1.,.2,.3),.22*smoothstep(.12,.04,d));}
}

vec2 scene(vec3 p){
#if MODEL==3
 return croissant(p);
#elif MODEL==6
 return toaster(p);
#elif MODEL==41
 return ginger(p);
#elif MODEL==42
 return pampushka(p);
#elif MODEL==43
 return cookie(p);
#elif MODEL==44
 return waffle(p);
#elif MODEL==47
 return gingX(p);
#elif MODEL==48
 return bublyk(p);
#elif MODEL==49
 return trayDark(p);
#elif MODEL==50
 return pairs(p);
#elif MODEL==51
 return boat(p);
#elif MODEL==52
 return oven(p);
#elif MODEL==53
 return shelf(p);
#elif MODEL==54
 return stand(p);
#elif MODEL==56
 return table(p);
#elif MODEL==60
 return cupcake(p);
#elif MODEL==61
 return icecream(p);
#elif MODEL==62
 return lollipop(p);
#elif MODEL==63
 return pretzel(p);
#elif MODEL==64
 return starCookie(p);
#elif MODEL==65
 return heartCookie(p);
#elif MODEL==66
 return cakeSlice(p);
#elif MODEL==67
 return cherries(p);
#elif MODEL==68
 return candy(p);
#elif MODEL==69
 return popsicle(p);
#elif MODEL==70
 return moonCookie(p);
#elif MODEL==71
 return cup(p);
#elif MODEL==72
 return house(p);
#elif MODEL==73
 return fish(p);
#elif MODEL==82
 return packet(p);
#elif MODEL==83
 return sheet(p);
#elif MODEL==84
 return seal(p);
#elif MODEL==85
 return bakeTray(p);
#elif MODEL==90
 return chili(p);
#elif MODEL==91
 return squares(p);
#elif MODEL==92
 return jar(p);
#elif MODEL==93
 return icingBag(p);
#elif MODEL==110
 return pepper(p);
#elif MODEL==111
 return spicy(p);
#elif MODEL==112
 return paperCup(p);
#elif MODEL==113
 return cherry(p);
#elif MODEL==114
 return cherryJar(p);
#elif MODEL==115
 return jarLid(p);
#elif MODEL==116
 return dish(p);
#elif MODEL==117
 return flame(p);
#elif MODEL==130
 return plaque(p);
#elif MODEL==131
 return bag(p);
#elif MODEL==140
 return twistLine(p);
#elif MODEL==141
 return twistLine(vec3(p.y,-p.x,p.z));
#elif MODEL==142
 return dropLine(p);
#elif MODEL==143
 return dropLine(vec3(p.y,-p.x,p.z));
#elif MODEL==144
 return pearl(p);
#elif MODEL==145
 return tile(p);
#elif MODEL==120
 return jarGlass(p);
#elif MODEL==121
 return jarBehind(p);
#elif MODEL==125
 return jarGlass(taller(p,.21875));
#elif MODEL==126
 return jarBehind(taller(p,.21875));
#elif MODEL==127
 return jarGlass(taller(p,.4375));
#elif MODEL==128
 return jarBehind(taller(p,.4375));
#elif MODEL==132
 return jarGlass(taller(p,.65625));
#elif MODEL==133
 return jarBehind(taller(p,.65625));
#elif MODEL==122
 return sweetsLid(p);
#elif MODEL==123
 return bear(p);
#elif MODEL==124
 return petit(p);
#endif
}
