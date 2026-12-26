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
float rcone(vec3 p,float r1,float r2,float h){vec2 q=vec2(length(p.xz),p.y);float b=(r1-r2)/h,a=sqrt(1.-b*b),k=dot(q,vec2(-b,a));if(k<0.)return length(q)-r1;if(k>a*h)return length(q-vec2(0,h))-r2;return dot(q,vec2(a,b))-r1;}
float frus(vec3 p,float r1,float r2,float h,float r){vec2 q=vec2(length(p.xz),p.y);float t=clamp((q.y+h)/(2.*h),0.,1.);float d=(q.x-mix(r1,r2,t))*(2.*h)/length(vec2(2.*h,r2-r1));return smax(d,abs(q.y)-h,r);}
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

uniform int uMood;     // 0 awake, 1 glad, 2 bored, 3 shocked, 4 stern (robot only)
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

vec2 cherry(vec3 p,float r){vec2 a=vec2(length(p*vec3(1,1.06,1))-r+.1*r*exp(-dot(p.xz,p.xz)/(r*r)*9.)*step(0.,p.y),RED);
 vec3 q=p;q.x-=.35*q.y*q.y/r*.5;return U(a,vec2(cap(q,vec3(0,r*.8,0),vec3(0,r*2.3,0),r*.11),GREEN));}

vec2 cupcake(vec3 p){
 float a=atan(p.x,p.z);float fade=smoothstep(.25,.75,abs(a));
 vec3 q=p-vec3(0,-.5,0);float w=frus(q,.5,.68,.42,.08)-.022*cos(a*26.)*fade-.004;
 vec3 f=p-vec3(0,.02,0);f.y+=.055*sin(a+.6);
 float c=ell(f,vec3(.76,.24,.76));c=smin(c,ell(f-vec3(0,.27,0),vec3(.58,.22,.58)),.09);c=smin(c,ell(f-vec3(0,.52,0),vec3(.38,.2,.38)),.09);c=smin(c,ell(f-vec3(.02,.72,0),vec3(.2,.17,.2)),.08);
 c-=.016*sin(a*9.+p.y*9.);
 vec2 r=U(vec2(w*.75,WRAP),vec2(c*.85,PINK));
 r=U(r,cherry(p-vec3(.02,.94,0),.17));
 for(int i=0;i<9;i++){float t=float(i)*2.4+.3,y=.02+.075*float(i),rr=.74-.063*float(i);vec3 k=vec3(sin(t)*rr,y+.12,cos(t)*rr);vec3 d=.045*normalize(vec3(cos(t*3.),.4,sin(t*5.)));r=U(r,vec2(cap(p,k-d,k+d,.02),SPR+.01*float(i%3)));}
 return face(p,w,vec2(0,-.47),.98,r);}

vec2 strawberry(vec3 p){
 float b=rcone(p-vec3(0,-.62,0),.25,.68,.72);b=smax(b,-(length(p-vec3(0,1.02,0))-.32),.25);
 float a=atan(p.x,p.z);
 float row=floor((p.y+1.)/.24),n=11.;float ang=(a/(2.*PI)+.5)*n+.5*mod(row,2.);vec2 g=vec2((fract(ang)-.5)*2.*PI/n*max(length(p.xz),.1),(fract((p.y+1.)/.24)-.5)*.24);
 float hide=max(abs(p.x)-.4,abs(p.y+.02)-.27);if(p.z<0.)hide=1.;
 float sd=length(g*vec2(1.5,1.));float dim=hide>0.&&p.y<.5&&p.y>-.72&&b<.12?smoothstep(.09,.0,sd):0.;
 vec2 r=vec2((b+.028*dim)*.8,RED);if(dim>0.)r=U(r,vec2(max(length(vec3(g.x*1.5,g.y,b+.012))-.034,-.5),SEED));
 vec3 q=p-vec3(0,.74,0);float t=atan(q.x,q.z),m=2.*PI/7.;t=mod(t+m*.5,m)-m*.5;float l=length(q.xz);vec3 k=vec3(l*sin(t),q.y+.42*l*l-.1*l,l*cos(t));
 float lf=ell(k-vec3(0,.03,.3),vec3(.15*(1.-.5*k.z),.045,.36));r=U(r,vec2(lf*.7,GREEN));
 r=U(r,vec2(cap(p,vec3(0,.75,0),vec3(.07,1.02,0),.05),GREEN));
 r.x=max(r.x,length(p.xz)-.79);return face(p,b,vec2(0,.0),1.04,r);}

vec2 croissant(vec3 p){
 vec3 q=p-vec3(0,-.28,0);float R0=.5;float a=atan(q.x,q.y);float ac=clamp(a,-2.0,2.0);
 vec3 c=vec3(sin(ac)*R0,cos(ac)*R0,0);float u=abs(ac)/2.0;float tr=mix(.47,.13,pow(u,1.35));
 float s=max(0.,(abs(ac)-.52)*2.9);float seg=fract(s);float step_=abs(ac)<.52?.95-.5*pow(abs(ac)/.52,3.):smoothstep(0.,.2,seg)*(1.-.5*seg);
 float d=length((q-c)*vec3(1,1,1.05))-tr-.075*step_*(1.-.5*u)+.035;
 return face(p,d,vec2(0,.3),1.02,vec2(d*.62,DOUGH));}

vec2 icecream(vec3 p){
 vec3 q=p-vec3(0,-.52,0);float co=frus(q,.09,.47,.44,.05);float a=atan(p.x,p.z);
 vec2 w=vec2(a*2.2+p.y*4.4,a*2.2-p.y*4.4);w=abs(fract(w)-.5);float gr=smoothstep(.36,.5,max(w.x,w.y));
 vec2 r=vec2((co-.02*gr)*.85,WAFER);
 float s=length(p-vec3(0,.3,0))-.6;s+=.012*noise(p*9.);
 float sk=tor(p-vec3(0,-.07+.03*sin(a*7.+1.),0),.5,.12+.025*sin(a*11.));s=smin(s,sk,.09);
 r=U(r,vec2(s*.85,CREAM));
 vec3 k=p-vec3(0,.3,0);float ch=max(length(k)-.635,-(k.y-.3-.09*sin(a*5.+.6)-.05*sin(a*3.)));ch=smax(length(k)-.64,-(k.y-.3-.08*sin(a*5.+.6)-.05*sin(a*3.)),.05);r=U(r,vec2(ch*.8,CHOC));
 vec3 st=p-vec3(.34,.86,-.08);st.xy=R(.42)*st.xy;r=U(r,vec2(cyl(st,.075,.34,.03),ROLL));
 for(int i=0;i<10;i++){float t=float(i)*2.4,e=.35+.075*float(i);vec3 dd=vec3(sin(t)*cos(e),sin(e),cos(t)*cos(e));if(dd.y<.6)continue;vec3 kk=vec3(0,.3,0)+dd*.65;vec3 l=.045*normalize(cross(dd,vec3(cos(t*3.),.3,sin(t))));r=U(r,vec2(cap(p,kk-l,kk+l,.02),SPR+.01*float(i%3)));}
 return face(p,s,vec2(0,.2),1.02,r);}

vec2 pancakes(vec3 p){
 vec2 r=vec2(cyl(p-vec3(.03,-.78,0),.8,.115,.11),DOUGH);r=U(r,vec2(cyl(p-vec3(-.04,-.55,0),.77,.115,.11),DOUGH));
 float b=cyl(p-vec3(0,-.08,0),.76,.37,.24);r=U(r,vec2(b,DOUGH));
 float a=atan(p.x,p.z),l=length(p.xz);
 float len=.1+.2*pow(.5+.5*sin(a*6.+1.2),2.)*(.55+.45*sin(a*2.3+.4))*smoothstep(.1,.75,abs(a));
 float sy=cyl(p-vec3(0,-.06,0),.8,.41,.25);sy=smax(sy,-(p.y-.27+len),.06);r=U(r,vec2(sy*.7,CHOC));
 vec3 q=p-vec3(-.03,.43,.02);q.xz=R(.5)*q.xz;r=U(r,vec2(box(q,vec3(.24,.1,.2),.05),BUTTER));
 r=U(r,cherry(p-vec3(-.02,.66,0),.15));
 return face(p,b,vec2(0,-.12),1.06,r);}

vec2 robotEyes(vec3 p,float bd,vec2 c,float s,vec2 r){
 vec2 q=(p.xy-c)/s;vec2 e=vec2(abs(q.x)-.25,q.y-.05);float d;if(p.z<0.)return r;
 if(uMood==1)d=min(arc2(e+vec2(0,.05),.1,1.2,-1.),arc2(q-vec2(0,-.03),.12,1.05,1.));
 else if(uMood==2)d=min(seg2(e,vec2(-.09,0),vec2(.09,0)),seg2(q,vec2(-.05,-.16),vec2(.05,-.16)));
 else if(uMood==3)d=min(min(seg2(e,vec2(-.07,-.07),vec2(.07,.07)),seg2(e,vec2(-.07,.07),vec2(.07,-.07))),arc2(q-vec2(0,-.22),.09,1.05,-1.));
 else if(uMood==4)d=min(seg2(e,vec2(-.1,-.045),vec2(.1,.055)),seg2(q,vec2(-.11,-.16),vec2(.11,-.16)));
 else d=min(seg2(e,vec2(0,-.05),vec2(0,.05))-.012,arc2(q-vec2(0,-.06),.1,1.05,1.));
 return U(r,vec2(pad(d,bd/s,.036,.03)*s,GLOW));}

vec2 toaster(vec3 p){
 float b=box(p-vec3(0,-.3,0),vec3(.82,.56,.5),.24);vec2 r=vec2(b,STEEL);
 float up=uMood==1?.16:0.;
 for(int i=0;i<2;i++){vec3 q=p-vec3(0,.36+up,i==0?.16:-.2);if(i==1)q.x-=.0;float t=box(q,vec3(.5,.34,.07),.06);t=smin(t,box(q-vec3(0,.24,0),vec3(.57,.16,.07),.065),.06);r=U(r,vec2(t,TOAST));}
 float sl=box(p-vec3(0,.25,0),vec3(.64,.05,.36),.05);r=U(r,vec2(sl,PINK));
 float sc=smax(box(p-vec3(0,-.3,.45),vec3(.64,.34,.1),.09),-9.,.01);r=U(r,vec2(sc,VISOR));
 r=U(r,vec2(box(p-vec3(.9,-.12,.0),vec3(.12,.07,.12),.06),RED));
 r=U(r,vec2(min(cyl(p-vec3(-.5,-.88,0),.14,.07,.04),cyl(p-vec3(.5,-.88,0),.14,.07,.04)),CHOC));
 return robotEyes(p,sc,vec2(0,-.28),.95,r);}

// --- pieces, seen from above ---
vec2 eclairX(vec3 p){vec2 r=vec2(9.,0.);
 for(int i=0;i<2;i++){vec3 q=p;q.xy=R(i==0?.7854:-.7854)*q.xy;q.z-=i==0?.0:.06;
  float d=cap(q,vec3(-.78,0,0),vec3(.78,0,0),.235);d-=.006*noise(q*14.);r=U(r,vec2(d*.9,DOUGH));
  float gl=cap(q-vec3(0,0,.045),vec3(-.76,0,0),vec3(.76,0,0),.225);gl=smax(gl,-(q.z-.07-.03*sin(q.x*9.+float(i)*2.)),.05);r=U(r,vec2(gl*.85,CHOC));
  float y=.105*(abs(fract(q.x*2.6)*2.-1.)*2.-1.);float z=length(vec2((q.y-y)*.55,q.z-sqrt(max(.27*.27-q.y*q.y,0.))+.01))-.024;z=max(z,abs(q.x)-.8);if(i==1||max(abs(p.x),abs(p.y))>.27)r=U(r,vec2(z*.5,ZIG));}
 return r;}
vec2 donutO(vec3 p){vec3 q=p.xzy;float a=atan(p.y,p.x);float l=length(p.xy);
 float d=tor(q,.62,.33);vec2 r=vec2(d,DOUGH);
 float e=l>.62?1.:-1.;float g=tor(q-vec3(0,.045,0),.62,.325);g=smax(g,-(p.z-.03-.045*sin(a*7.+e)-.03*sin(a*4.+2.*e)),.06);r=U(r,vec2(g*.85,PINK));
 for(int i=0;i<16;i++){float t=(float(i)+.5*hash(float(i)+9.))*2.*PI/16.,o=(mod(float(i),3.)-1.)*.15+.05*(hash(float(i)+3.)-.5);vec3 k=vec3(cos(t)*(.62+o),sin(t)*(.62+o),.045+sqrt(.325*.325-o*o)+.008);float w=hash(float(i))*PI;vec3 dd=.055*vec3(cos(w),sin(w),0);r=U(r,vec2(cap(p,k-dd,k+dd,.026),SPR+.01*float(i%3)));}
 return r;}
// wafer rolls and a wreath of raspberries for the calm patisserie
vec2 waferX(vec3 p){vec2 r=vec2(9.,0.);for(int i=0;i<2;i++){vec3 q=p;q.xy=R(i==0?.7854:-.7854)*q.xy;q.z-=i==0?-.03:.12;
  float an=atan(q.y,q.z);float rad=.2+.006*sin(q.x*26.+an);float d=smax(length(q.yz)-rad,abs(q.x)-.86,.06);r=U(r,vec2(d*.85,CHOC));
  float w=smax(length(q.yz)-.165,abs(q.x)-1.02,.03);float tw=fract(length(q.yz)*9.+an/(2.*PI));w=max(w,-max(abs(q.x)*-1.+.99,.06-abs(tw-.5)));r=U(r,vec2(w*.6,WAFER));
  float t=(fract(q.x*2.4+an/(2.*PI)*.9)-.5)/2.4;float z=length(vec2(t*.93,length(q.yz)-rad))-.03;z=max(z,abs(q.x)-.8);r=U(r,vec2(z*.6,ZIG));}return r;}
float berry(vec3 p,float s,float t){p/=s;p.xy=R(t)*p.xy;float d=ell(p,vec3(.9,1.,.85));vec3 n=normalize(p);float la=asin(clamp(n.y,-1.,1.));float row=floor(la/.42+.5);float m=max(3.,floor(13.*cos(row*.42)));float lo=atan(n.x,n.z)+row*.35;float sl=2.*PI/m;lo=mod(lo+sl*.5,sl)-sl*.5;la-=row*.42;float g=length(vec2(lo*cos(row*.42),la));return (d-.16*sqrt(max(0.,1.-g*g/(.27*.27))))*.55*s;}
vec2 wreathO(vec3 p){vec3 q=p.xzy;vec2 r=vec2(tor(q*vec3(1,1.5,1)+vec3(0,.12,0),.64,.31)*.7,CRUST);r=U(r,vec2(tor(q*vec3(1,1.4,1),.64,.24)*.7,CREAM));
 float a=atan(p.y,p.x),m=2.*PI/9.;float id=floor(a/m+.5);float t=id*m;vec3 k=p-vec3(cos(t)*.64,sin(t)*.64,.24);if(length(k)<.42)r=U(r,vec2(berry(k,.225,t+1.3+id*.4),BERRY));else r=U(r,vec2(length(k)-.33,BERRY));
 return r;}

// --- calm patisserie guests ---
vec2 macaron(vec3 p){p.y+=.02;float a=atan(p.x,p.z);vec3 u=p-vec3(0,.1,0),v=p-vec3(0,-.36,0);
 float t=smax(ell(u,vec3(.86,.62,.86)),-(u.y-.02),.05);float b=smax(ell(v,vec3(.86,.45,.86)),v.y+.02,.05);
 vec2 r=vec2(min(t,b)*.8,MACA);float f=min(tor(p-vec3(0,.1,0),.76,.085),tor(p-vec3(0,-.38,0),.76,.085))+.05*noise(vec3(a*13.,p.y*16.,2.))-.03;r=U(r,vec2(f*.6,MACA+.1));
 r=U(r,vec2(cyl(p-vec3(0,-.14,0),.77,.26,.1),CREAM));return face(p,t,vec2(0,.37),.94,r);}
vec2 cherryHero(vec3 p){float b=length((p-vec3(0,-.22,0))*vec3(1,1.05,1))-.68;b=smax(b,-(length(p-vec3(0,.66,0))-.22),.3);vec2 r=vec2(b,RED);
 vec3 q=p-vec3(0,.36,0);q.x-=.28*q.y*q.y;r=U(r,vec2(cap(q,vec3(0,0,0),vec3(0,.66,0),.04),GREEN));vec3 l=p-vec3(.46,.86,0);l.xy=R(.35)*l.xy;l.y+=.3*l.x*l.x;r=U(r,vec2(smax(length(l.xy-vec2(0,-.28))-.42,length(l.xy-vec2(0,.28))-.42,.02)>9.?9.:max(smax(length(l.xy-vec2(0,-.28))-.42,length(l.xy-vec2(0,.28))-.42,.03),abs(l.z)-.03)*.8,GREEN));return face(p,b,vec2(0,-.2),1.1,r);}
vec2 jelly(vec3 p){float a=atan(p.x,p.z);float w=smoothstep(.35,.8,abs(a));vec3 q=p-vec3(0,-.3,0);float d=frus(q,.8,.56,.52,.3)-.05*cos(a*14.)*w;vec2 r=vec2(d*.75,JELLY);
 float c=9.;for(int i=0;i<3;i++){float f=float(i);vec3 k=p-vec3(0,.28+.14*f,0);float an=atan(k.x,k.z);c=smin(c,ell(k,vec3(.36-.11*f,.12,.36-.11*f))-.02*sin(an*6.+f+k.y*8.),.06);}r=U(r,vec2(c*.8,CREAM));r=U(r,vec2(berry(p-vec3(0,.72,0),.2,.4),BERRY));
 r=U(r,vec2(cyl(p-vec3(0,-.86,0),.9,.04,.035),WHITE+.6));return face(p,d,vec2(0,-.3),1.1,r);}
vec2 tartlet(vec3 p){float a=atan(p.x,p.z);float w=smoothstep(.3,.8,abs(a));vec3 q=p-vec3(0,-.5,0);float d=frus(q,.56,.84,.38,.07)-.03*cos(a*22.)*w;vec2 r=vec2(d*.85,CRUST);r=U(r,vec2(ell(p-vec3(0,-.1,0),vec3(.74,.22,.74)),CREAM));
 vec3 k[6]=vec3[6](vec3(-.42,.16,.28),vec3(.42,.16,.28),vec3(0,.18,.44),vec3(-.24,.2,-.3),vec3(.26,.2,-.3),vec3(0,.46,.04));for(int i=0;i<6;i++){vec3 b=p-k[i];float bd=length(b)-.34;if(bd<.1)bd=berry(b,.25,float(i)*1.3);r=U(r,vec2(bd,BERRY));}
 vec3 l=p-vec3(.3,.62,.1);l.xy=R(-.5)*l.xy;r=U(r,vec2(ell(l,vec3(.2,.09,.04)),GREEN));return face(p,d,vec2(0,-.49),1.02,r);}
vec2 cake(vec3 p){float b=cyl(p-vec3(0,-.35,0),.72,.5,.09);vec2 r=vec2(b,CREAM);float a=atan(p.x,p.z);float len=.08+.13*pow(.5+.5*sin(a*7.+.9),1.5)*(.7+.3*sin(a*3.));float g=cyl(p-vec3(0,-.32,0),.75,.52,.1);g=smax(g,-(p.y-.14+len),.05);r=U(r,vec2(g*.75,PINK));
 float m=2.*PI/8.;float t=mod(a+m*.5,m)-m*.5;float l=length(p.xz);vec3 q=vec3(l*sin(t),p.y-.27,l*cos(t)-.54);float dl=ell(q,vec3(.15,.11,.15));dl=smin(dl,ell(q-vec3(0,.11,0),vec3(.07,.1,.07)),.05);r=U(r,vec2(dl*.8,WHITE));
 r=U(r,cherry(p-vec3(0,.42,0),.2));r=U(r,vec2(tor(p-vec3(0,-.8,0),.72,.06),PINK));return face(p,b,vec2(0,-.36),1.08,r);}
vec2 potbot(vec3 p){float b=box(p-vec3(0,-.25,0),vec3(.74,.6,.6),.42);vec2 r=vec2(b,STEEL);float v=box(p-vec3(0,-.2,.42),vec3(.56,.36,.22),.2);r=U(r,vec2(v,VISOR));
 r=U(r,vec2(cyl(p-vec3(0,.38,0),.36,.05,.04),PINK));r=U(r,vec2(cap(p,vec3(0,.4,0),vec3(0,.68,0),.035),STEEL));r=U(r,vec2(length(p-vec3(0,.76+(uMood==1?.04:0.),0))-.13,RED));
 r=U(r,vec2(min(cyl((p-vec3(-.76,-.25,0)).yxz,.17,.07,.05),cyl((p-vec3(.76,-.25,0)).yxz,.17,.07,.05)),PINK));r=U(r,vec2(min(box(p-vec3(-.32,-.88,0),vec3(.16,.07,.2),.05),box(p-vec3(.32,-.88,0),vec3(.16,.07,.2),.05)),CHOC));return robotEyes(p,v,vec2(0,-.18),.9,r);}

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
vec2 table(vec3 p){float w=.5;float i=floor(p.y/w);float y=mod(p.y,w)-w*.5;float x=p.x+hash(i)*3.;float j=floor(x/2.6);x=mod(x,2.6)-1.3;return vec2(box(vec3(x,y,p.z),vec3(1.295,w*.5-.004,.1),.018)*.8,WOOD+.01*floor(hash(i*3.+j)*9.));}
vec2 stand(vec3 p){vec2 r=vec2(cyl(p-vec3(0,.3,0),.95,.05,.045),ICING);float a=atan(p.x,p.z);r=U(r,vec2(tor(p-vec3(0,.28,0),.93,.05)+.015*cos(a*24.),ICING));float q=length(p.xz)-.12-.3*pow(clamp((-p.y-.0)/.45,0.,1.),2.5)-.2*pow(clamp((p.y+.05)/.33,0.,1.),2.);q=smax(q,abs(p.y+.08)-.36,.02);r=U(r,vec2(q*.3,ICING));return r;}
vec2 tongs(vec3 p){p.x=abs(p.x);float x=.1+.26*smoothstep(1.,-.55,p.y)-.1*smoothstep(-.6,-.95,p.y);float d=box(vec3(p.x-x,p.y-.05,p.z),vec3(.04,.98,.085),.035);vec2 r=vec2(d*.8,GOLD);r=U(r,vec2(cap(p,vec3(0,1.02,0),vec3(.1,1.02,0),.08),RED));return r;}

// --- the box, seen from above ---
vec2 tray(vec3 p){
 float o=box(p-vec3(0,0,-.16),vec3(1.,1.,.18),.09);float pitch=.633;vec2 id=clamp(floor(p.xy/pitch+.5),-1.,1.);vec3 q=p-vec3(id*pitch,0);
 float h=box(q-vec3(0,0,.1),vec3(.291,.291,.3),.085);h=max(h,-.5);o=smax(o,-h,.035);vec2 r=vec2(o*.9,BOXA);
 float fl=box(p-vec3(0,0,-.3),vec3(.94,.94,.13),.02);r=U(r,vec2(fl,BOXB));
 float a=atan(q.x,q.y);float l=length(q.xy);float w=.226+.05*(q.z+.17)/.12+.007*cos(a*30.);float cup=max(abs(l-w)-.004,abs(q.z+.11)-.055);r=U(r,vec2(cup*.6,PAPER));r=U(r,vec2(cyl((q-vec3(0,0,-.165)).xzy,.225,.008,.004),PAPER));
 return r;}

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
 if(m==WOOD){float n=noise(vec3(p.x*1.5+fract(id)*90.,p.y*26.,p.z*20.));c=mix(vec3(.86,.48,.22),vec3(.72,.34,.13),n);
#if MODEL==56
  c=mix(vec3(.93,.6,.36),vec3(.84,.47,.25),n*.7+.3*fract(id)*9.);coat=.1;
#endif
coat=.25;ro=.35;}
 if(m==OVEN){c=vec3(1.,.42,.45);coat=.6;ro=.2;}
 if(m==FIRE){c=vec3(.2,.03,.01);float f=smoothstep(.35,-.6,p.y+.16*1.);em=mix(vec3(.55,.1,.03),vec3(1.7,.75,.2),f);}
 if(m==GOLD){c=vec3(1.,.7,.36);coat=1.;ro=.12;}
 if(m==COOKIE){c=mix(vec3(.96,.6,.27),vec3(.74,.36,.11),noise(p*5.)*.6+noise(p*24.)*.4);ro=.6;coat=.06;}
 if(m==MOUTH){c=vec3(1.,.3,.35);coat=.6;ro=.2;}
 if(cheek.w>0.&&p.z>0.&&(m==DOUGH||m==PINK||m==CREAM||m==RED||m==WRAP||m==MACA||m==JELLY||m==GING||m==COOKIE||m==WAFER||m==CRUST)){vec2 q=(p.xy-cheek.xy)/cheek.z;float d=length(vec2(abs(q.x)-.43,q.y+.1)*vec2(.85,1.15));c=mix(c,(m==RED)?vec3(1.,.42,.38):vec3(1.,.2,.3),.22*smoothstep(.12,.04,d));}
}

vec2 scene(vec3 p){
#if MODEL==1
 return cupcake(p);
#elif MODEL==2
 return strawberry(p);
#elif MODEL==3
 return croissant(p);
#elif MODEL==4
 return icecream(p);
#elif MODEL==5
 return pancakes(p);
#elif MODEL==6
 return toaster(p);
#elif MODEL==7
 return eclairX(p);
#elif MODEL==8
 return donutO(p);
#elif MODEL==9
 return waferX(p);
#elif MODEL==10
 return wreathO(p);
#elif MODEL==20
 return tray(p);
#elif MODEL==21
 return macaron(p);
#elif MODEL==22
 return cherryHero(p);
#elif MODEL==23
 return jelly(p);
#elif MODEL==24
 return tartlet(p);
#elif MODEL==25
 return cake(p);
#elif MODEL==26
 return potbot(p);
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
#elif MODEL==55
 return tongs(p);
#elif MODEL==56
 return table(p);
#endif
}
