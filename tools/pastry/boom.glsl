// --- «Солодкий бум!»: models 210 to 239. Every sweet has its own outline and its own colour, and fills its square ---
#define SHINE(k) (100.+float(k))
#define DULL(k) (100.5+float(k))
#define SLICE 80.
#define STRIPED 81.
#define KRAFT 82.
#define LATTICE 83.
#define COCOA 84.
#define DIAL 85.
#define BUZZ 86.
#define MOUSE 87.
#define PIE 88.
#define EMBER 89.
#define JARGLASS 90.
#define WICKER 91.
#define BISCUIT 92.
#define FLOUR 93.
vec3 tint(int k){return k==0?vec3(1.,.95,.9):k==1?vec3(1.,.63,.015):k==2?vec3(1.,.33,.02):k==3?vec3(.8,.012,.045):k==4?vec3(.96,.2,.42):k==5?vec3(.34,.1,.78):k==6?vec3(.03,.27,.86):k==7?vec3(.16,.56,.05):k==8?vec3(.06,.5,.5):k==9?vec3(.92,.58,.26):k==10?vec3(.66,.3,.1):k==11?vec3(.5,.008,.13):k==12?vec3(1.,.7,.36):vec3(.13,.028,.022);}

vec2 twoCherries(vec3 p){vec3 a=vec3(-.43,-.36,.05),b=vec3(.45,-.44,0),t=vec3(.1,.86,0);float d=min(length(p-a)-.52+.07*exp(-14.*length(p.xz-a.xz))*step(a.y,p.y),length(p-b)-.49+.07*exp(-14.*length(p.xz-b.xz))*step(b.y,p.y));vec2 r=vec2(d*.8,SHINE(3));vec3 m=vec3(-.2,.42,0),n=vec3(.4,.36,0);
 float s=smin(cap(p,a+vec3(0,.42,0),m,.05),cap(p,m,t,.05),.05);s=min(s,smin(cap(p,b+vec3(0,.4,0),n,.05),cap(p,n,t,.05),.05));r=U(r,vec2(s,SHINE(7)));vec3 q=p-vec3(.5,.74,.05);q.xy=R(-.35)*q.xy;return U(r,vec2(max(ell(q,vec3(.44,.23,.09)),-(length(vec2(q.y,q.z-.1))-.02))*.8,SHINE(7)));}
vec2 puffStar(vec3 p){float g=star2(p.xy+vec2(0,.06),.98,.58)-.1;float z=abs(p.z);float d=smax(g,z-.3+.55*smoothstep(-.5,.02,g)*.35,.28);vec2 r=vec2(d*.62,SHINE(1));return r;}
vec2 limeBear(vec3 p){vec2 r=bear(p);if(r.y==LIME)r.y=SHINE(7);return r;}
vec2 orangeSlice(vec3 p){float l=length(p.xy);float a=mod(atan(p.y,p.x)+PI/8.,PI/4.)-PI/8.;float d=extr(l-.94,p.z,.2,.12);float w=min(.69-l,l*cos(a)-.1);w=min(w,sin(PI/8.)*l-abs(sin(a))*l-.026);return vec2((d-.05*smoothstep(0.,.06,w))*.65,SLICE);}
vec2 plumCube(vec3 p){vec3 q=p-vec3(0,-.02,0);vec2 r=vec2(box(q,vec3(.8,.72,.7),.2),SHINE(5));float len=.15*sin(q.x*7.4+.6)+.06*sin(q.x*15.+q.z*9.);float t=smax(box(q,vec3(.84,.765,.74),.22),-(q.y-.36-len*step(.3,q.z)),.07);r=U(r,vec2(t*.7,SHINE(0)));return U(r,vec2(length(q-vec3(0,.86,.1))-.15,SHINE(12)));}
vec2 blueCandy(vec3 p){vec3 q=p;q.xy=R(-.42)*q.xy;float b=ell(q,vec3(.58,.53,.5));float s=abs(q.x)-.5,a=atan(q.y,q.z);float w=.08+.5*pow(clamp(s/.46,0.,1.),.75);float e=max(abs(length(q.yz*vec2(1.,1.7))-w*(1.+.1*cos(a*9.)))-.045,abs(s-.24)-.24);e=smin(e,length(vec2(q.x-sign(q.x)*.56,length(q.yz)))-.13,.05);vec2 r=vec2(b*.85,STRIPED);return U(r,vec2(e*.45,STRIPED+.5));}

/* It lies the way it does not roll; the arrows say where it goes. */
vec2 rollingPin(vec3 p){vec3 q=p;float l=length(q.xz);vec2 r=vec2(cyl(q,.33,.62,.09)*.95,DULL(9));float h=smin(cyl(q,.1,.78,.03),ell(vec3(q.x,abs(q.y)-.86,q.z),vec3(.155,.15,.155)),.04);r=U(r,vec2(h*.9,SHINE(3)));r=U(r,vec2(cyl(vec3(q.x,abs(q.y)-.62,q.z),.335,.035,.02),SHINE(3)));
 vec2 k=vec2(abs(p.x)-.47,abs(p.y));float t=max(k.x*.8+k.y*.72-.33,-k.x)-.04;return U(r,vec2(extr(t,p.z,.13,.08)*.8,SHINE(1)));}
vec2 boilingPot(vec3 p){vec3 q=p-vec3(0,-.3,0);float l=length(q.xz),a=atan(q.x,q.z);vec2 r=vec2(smin(cyl(q,.68,.46,.2),cyl(q-vec3(0,.42,0),.72,.06,.05),.05),SHINE(8));vec3 h=vec3(abs(q.x)-.76,q.y-.16,q.z);r=U(r,vec2((length(vec2(length(h.xy*vec2(1.,1.2))-.16,h.z))-.06)*.8,SHINE(8)));
 float f=ell(q-vec3(0,.5,0),vec3(.68,.27,.66));f=smin(f,length(q-vec3(-.3,.74,.1))-.25,.1);f=smin(f,length(q-vec3(.26,.8,.0))-.29,.1);f=smin(f,length(q-vec3(.0,.7,.34))-.23,.1);f=smin(f,length(q-vec3(.02,1.06,.05))-.16,.05);
 for(int i=0;i<3;i++){float x=i==0?-.42:i==1?.1:.47,y=i==0?.12:i==1?-.06:.2,z=sqrt(max(.0,.5-x*x));f=smin(f,cap(q,vec3(x,.46,z),vec3(x,y,z+.03),.115),.07);}return U(r,vec2(f*.75,SHINE(4)));}
vec2 magicRing(vec3 p){vec3 q=p.xzy;float a=atan(p.y,p.x),l=length(p.xy);float e=l>.62?1.:-1.;vec2 r=vec2(tor(q,.62,.34),DOUGH);float g=smax(tor(q-vec3(0,.05,0),.62,.35),-(p.z-.0-.05*sin(a*6.+e)-.04*sin(a*5.+2.*e)),.06);r=U(r,vec2(g*.8,SHINE(4)));
 if(p.z>0.)for(int k=0;k<2;k++){float n=k==0?9.:13.,rr=k==0?.5:.75;float c=floor(a/(2.*PI)*n+.5);for(int j=-1;j<2;j++){float i=mod(c+float(j)+n,n),t=i/n*2.*PI+(k==0?.2:0.);vec3 s=vec3(cos(t)*rr,sin(t)*rr,.05+sqrt(.1225-(rr-.62)*(rr-.62)));float z=i*2.4+float(k);vec3 w=vec3(cos(z),sin(z),0)*.062;r=U(r,vec2(cap(p,s-w,s+w,.037),SHINE(mod(i*2.+float(k),6.)<.5?3:mod(i*2.+float(k),6.)<1.5?6:mod(i*2.+float(k),6.)<2.5?1:mod(i*2.+float(k),6.)<3.5?7:mod(i*2.+float(k),6.)<4.5?5:2)));}}return r;}

vec2 smallCake(vec3 p){vec3 q=p-vec3(0,-.5,0);float a=atan(q.x,q.z);vec2 r=vec2(cyl(q-vec3(0,-.3,0),.95,.05,.045),SHINE(12));r=U(r,vec2(cyl(q,.76,.27,.1),SHINE(4)));float g=smax(cyl(q,.79,.3,.12),-(q.y-.06-.09*sin(a*7.)),.06);r=U(r,vec2(g*.75,SHINE(0)));vec3 u=q-vec3(0,.5,0);r=U(r,vec2(cyl(u,.48,.24,.09),SHINE(4)));g=smax(cyl(u,.51,.27,.11),-(u.y-.03-.08*sin(a*5.+1.)),.06);r=U(r,vec2(g*.75,SHINE(0)));
 r=U(r,vec2(cyl(u-vec3(0,.42,0),.09,.22,.03),SHINE(6)));return U(r,vec2(ell(u-vec3(0,.8,0),vec3(.09,.16,.09)),GLOW));}
/* 0: only shut. 1: a ribbon round it. 2: with a bow and tied twice. */
vec2 cardBox(vec3 p,int tied){vec3 q=p-vec3(0,-.08,0);vec2 r=vec2(box(q-vec3(0,-.14,0),vec3(.8,.62,.6),.06),KRAFT);r=U(r,vec2(box(q-vec3(0,.52,0),vec3(.87,.2,.66),.06),KRAFT+.5));if(tied>0){float w=tied>1?.13:.15;r=U(r,vec2(max(box(q-vec3(0,-.14,0),vec3(.835,.645,.635),.06),abs(q.x)-w),SHINE(3)));r=U(r,vec2(max(box(q-vec3(0,.52,0),vec3(.9,.225,.69),.06),abs(q.x)-w),SHINE(3)));}
 if(tied>1){r=U(r,vec2(max(box(q-vec3(0,-.14,0),vec3(.835,.645,.635),.06),abs(q.y+.16)-.12),SHINE(3)));vec3 k=vec3(abs(q.x)-.3,q.y-.86,q.z-.12);k.xy=R(.42)*k.xy;float b=(length(vec2(length(k.xy*vec2(.8,1.35))-.19,k.z*.8))-.075)*.7;b=min(b,ell(q-vec3(0,.82,.14),vec3(.15,.14,.15)));r=U(r,vec2(b,SHINE(3)));}
 else if(tied==0)r=U(r,vec2(extr(heart2((q.xy-vec2(0,-.42))/.5)*.5,q.z-.58,.05,.03)*.8,SHINE(4)));return r;}
vec2 jamBlob(vec3 p){float g=box(vec3(p.xy,0),vec3(.86,.86,1.),.42)-.05*sin(p.x*6.+1.)*sin(p.y*5.+.5);float h=.34+.05*sin(p.x*5.)*cos(p.y*4.6);float d=smax(g,abs(p.z)-h,.32);d=smin(d,length(p-vec3(-.36,.34,.2))-.22,.1);d=smin(d,length(p-vec3(.4,-.3,.2))-.26,.1);d=smin(d,length(p-vec3(.42,.42,.2))-.13,.08);d=smin(d,length(p-vec3(-.38,-.42,.22))-.14,.08);return vec2(d*.6,SHINE(11));}
vec2 littleOven(vec3 p){float b=box(p-vec3(0,0,-.3),vec3(.93,.92,.4),.17);vec2 r=vec2(b,OVEN);float w=box(p-vec3(0,-.22,.1),vec3(.74,.54,.16),.15);w=smax(w,-box(p-vec3(0,-.24,.25),vec3(.58,.38,.3),.1),.04);r=U(r,vec2(w,SHINE(0)));r=U(r,vec2(box(p-vec3(0,-.24,.06),vec3(.62,.42,.06),.04),FIRE));r=U(r,vec2(cap(p,vec3(-.55,.42,.3),vec3(.55,.42,.3),.065),GOLD));
 for(int i=0;i<3;i++){vec3 q=p-vec3(-.5+.5*float(i),.7,.12);r=U(r,vec2(cyl(q.xzy,.15,.05,.03),SHINE(13)));}return r;}
/* Threads of burnt sugar over a sweet. */
vec2 caramel(vec3 p){float d=9.;for(int k=0;k<2;k++){vec2 q=R(k==0?.7854:-.7854)*p.xy;float i=clamp(floor(q.x/.52+.5),-1.,1.);float z=p.z-.1*sin(q.y*6.+float(k)*PI+i*PI);d=smin(d,length(vec2(q.x-i*.52-.02*sin(q.y*5.+i),z))-.062,.05);}
 float e=box(vec3(p.xy,0),vec3(.93,.93,1.),.24);d=smax(d,e,.05);d=smin(d,length(vec2(e,p.z))-.075,.05);return vec2(d*.7,LATTICE);}
/* 0: a thin plate with cracks. 1: a thick one with a pattern. */
vec2 chocolatePlate(vec3 p,int thick){float g=box(vec3(p.xy,0),vec3(.975,.975,1.),.16);if(thick==1){float d=extr(g,p.z,.16,.1);float m=abs(box(vec3(p.xy,0),vec3(.72,.72,1.),.12))-.035;d-=.045*smoothstep(.03,-.03,m);return vec2(d*.7,COCOA);}
 float d=extr(g,p.z,.1,.06);float c=min(min(seg2(p.xy,vec2(-.98,.5),vec2(-.35,.2)),seg2(p.xy,vec2(-.35,.2),vec2(-.1,-.35))),min(seg2(p.xy,vec2(-.1,-.35),vec2(-.4,-.98)),min(seg2(p.xy,vec2(-.35,.2),vec2(.3,.45)),min(seg2(p.xy,vec2(.3,.45),vec2(.5,.98)),min(seg2(p.xy,vec2(-.1,-.35),vec2(.5,-.3)),seg2(p.xy,vec2(.5,-.3),vec2(.98,-.55)))))));return vec2(smax(d,-(c-.03),.03)*.7,COCOA+.5);}

vec2 woodSpoon(vec3 p){vec3 q=p;q.xy=R(.66)*q.xy;float b=ell(q-vec3(0,.52,0),vec3(.4,.48,.2));b=smax(b,-ell(q-vec3(0,.54,.2),vec3(.3,.37,.2)),.05);b=smin(b,cap(q,vec3(0,.1,0),vec3(0,-1.02,0),.1),.12);vec2 r=vec2(b*.8,DULL(9));return U(r,vec2(ell(q-vec3(0,.5,.06),vec3(.26,.32,.13)),SHINE(3)));}
vec2 whisk(vec3 p){vec3 q=p;q.xy=R(.66)*q.xy;vec2 r=vec2(cap(q,vec3(0,-.42,0),vec3(0,-1.,0),.135),SHINE(3));r=U(r,vec2(cyl(q-vec3(0,-.28,0),.14,.08,.04),SHINE(12)));float d=9.;for(int i=0;i<4;i++){vec3 k=q-vec3(0,.38,0);k.xz=R(float(i)*PI/4.)*k.xz;float w=.44*sqrt(max(0.,1.-pow(clamp(k.y/.62,-1.,1.),2.)))*(.72+.28*smoothstep(-.6,.3,k.y));d=min(d,length(vec2(length(vec2(abs(k.x)-w,max(abs(k.y)-.61,0.))),k.z))-.052);}return U(r,vec2(d*.42,SHINE(12)));}
vec2 mitt(vec3 p){float g=smin(box(vec3(p.xy-vec2(-.1,.12),0),vec3(.5,.74,1.),.46),seg2(p.xy,vec2(.3,-.2),vec2(.68,.22))-.21,.12);float d=smax(g,abs(p.z)-.26,.22);vec2 r=vec2(d*.75,SHINE(4)-.0);r=U(r,vec2(box(p-vec3(-.1,-.72,0),vec3(.54,.2,.32),.12),DULL(0)));return U(r,vec2(extr(heart2((p.xy-vec2(-.12,-.02))/.46)*.46,p.z-.25,.06,.04)*.8,SHINE(0)));}
vec2 kitchenTimer(vec3 p){vec3 q=p-vec3(0,-.08,0);float b=length(q*vec3(1.,1.04,1.25))-.84;vec2 r=vec2(b*.8,SHINE(3));r=U(r,vec2(extr(length(q.xy)-.6,q.z-.6,.12,.06),DIAL));float a=.0;r=U(r,vec2(extr(seg2(q.xy,vec2(0,0),vec2(.27,.3))-.055,q.z-.74,.04,.03),SHINE(3)));r=U(r,vec2(length(q-vec3(0,0,.74))-.09,SHINE(3)));r=U(r,vec2(cyl(q-vec3(0,.86,0),.17,.1,.05),SHINE(12)));return U(r,vec2(min(length(q-vec3(-.55,-.76,0))-.15,length(q-vec3(.55,-.76,0))-.15),SHINE(12)));}

vec2 roundBee(vec3 p){vec3 q=vec3(abs(p.x),p.yz);vec2 r=vec2(ell(p-vec3(0,-.18,0),vec3(.64,.68,.5)),BUZZ);vec3 w=q-vec3(.66,.4,-.22);w.xy=R(-.5)*w.xy;r=U(r,vec2(ell(w,vec3(.44,.29,.1))*.9,SHINE(0)));
 r=U(r,vec2(length(q-vec3(.22,.12,.43))-.095,SHINE(13)));r=U(r,vec2(length(q-vec3(.255,.155,.505))-.032,GLOW));float d=min(cap(q,vec3(.14,.4,.05),vec3(.27,.8,.08),.042),length(q-vec3(.29,.86,.08))-.095);r=U(r,vec2(d,SHINE(13)));
 return U(r,vec2(ell(q-vec3(.4,-.04,.36),vec3(.1,.075,.06)),SHINE(4)));}
/* 0 to 2: how much it has eaten. */
vec2 littleMouse(vec3 p,int full){vec3 q=vec3(abs(p.x),p.yz);float f=float(full);float d=ell(p-vec3(0,-.42,-.05),vec3(.55+.16*f,.48+.03*f,.42));d=smin(d,ell(p-vec3(0,.12,.05),vec3(.52+.06*f,.44,.42)),.14);d=smin(d,ell(q-vec3(.3+.09*f,-.03,.22),vec3(.2+.05*f,.18+.03*f,.18)),.1);
 vec3 e=q-vec3(.55,.56,-.1);d=smin(d,ell(e,vec3(.36,.36,.12)),.05);vec2 r=vec2(d*.85,MOUSE);r=U(r,vec2(ell(e-vec3(0,0,.09),vec3(.25,.25,.06)),SHINE(4)));r=U(r,vec2(length(q-vec3(.2,.24,.42))-.085,SHINE(13)));r=U(r,vec2(length(q-vec3(.225,.275,.49))-.03,GLOW));
 r=U(r,vec2(ell(p-vec3(0,.06,.52),vec3(.11,.08,.08)),SHINE(4)));r=U(r,vec2(box(q-vec3(.05,-.14,.44),vec3(.047,.09,.03),.02),SHINE(0)));return U(r,vec2(smin(ell(q-vec3(.3,-.82,.2),vec3(.2,.1,.2)),ell(q-vec3(.3,-.42,.36),vec3(.1,.13,.1)),.03),SHINE(4)));}
/* Seen from above. 0: just in the oven. 1: golden. 2: soon too late. 3: burnt. */
vec2 roundPie(vec3 p,int baked){float a=atan(p.y,p.x),l=length(p.xy);float rim=l-.93+.035*cos(a*14.);float d=extr(rim,p.z,.2,.12);d=smin(d,length(vec2(l-.78,p.z-.16))-.13-.02*cos(a*14.),.05);if(baked==3){d+=.05*noise(p*5.)+.03*noise(p*11.);return vec2(d*.6,EMBER);}
 vec2 r=vec2(d*.8,PIE+.2*float(baked));if(l<.75){vec2 q=R(.785)*p.xy;vec2 k=abs(mod(q,.42)-.21);float s=min(k.x,k.y);r=U(r,vec2(max(smax(s-.075,abs(p.z-.2)-.07,.05),l-.74)*.8,PIE+.2*float(baked)));r=U(r,vec2(max(abs(p.z-.17)-.07,l-.74)*.9,SHINE(3)));}return r;}

/* 0: open, the lid leans beside it. 1: shut tight. */
vec2 biscuitJar(vec3 p,int shut){vec3 q=p-vec3(0,-.16,0);vec2 r=vec2(smin(cyl(q-vec3(0,-.1,0),.74,.56,.24),cyl(q-vec3(0,.52,0),.6,.1,.05),.08)*.9,JARGLASS);
 r=U(r,vec2(extr(length((q.xy-vec2(0,-.14))*vec2(1.,1.05))-.4,q.z-.71,.07,.05)*.8,BISCUIT));
 if(shut==1){r=U(r,vec2(cyl(q-vec3(0,.72,0),.74,.15,.09)*.9,SHINE(3)));return U(r,vec2(length(q-vec3(0,1.,0))-.17,SHINE(3)));}
 r=U(r,vec2(extr(length(q.xy-vec2(-.24,.74))-.32,q.z-.16,.08,.06)*.8,BISCUIT));r=U(r,vec2(extr(length(q.xy-vec2(.25,.8))-.34,q.z+.08,.08,.06)*.8,BISCUIT));for(int i=0;i<4;i++){vec2 c=i==0?vec2(-.32,.84):i==1?vec2(-.12,.72):i==2?vec2(.2,.98):vec2(.4,.84);r=U(r,vec2(length(p-vec3(c.x,c.y-.16,i<2?.24:.0))-.06,SHINE(13)));}return r;}
/* The sweet it takes is laid on it by the game. */
vec2 wickerBasket(vec3 p){vec3 q=p-vec3(0,-.3,0);float w=.72+.16*q.y;float d=smax(length(q.xz*vec2(1.,1.25))-w,abs(q.y)-.5,.12);d-=.022*sin(q.y*26.)*sign(sin(atan(q.x,q.z)*13.));vec2 r=vec2(d*.6,WICKER);
 vec3 e=vec3(q.x,q.y-.52,q.z*1.25);r=U(r,vec2((length(vec2(length(e.xz)-.8,e.y))-.105)*.7,WICKER));float h=(length(vec2(length(vec2(p.x,(p.y-.2)*1.02))-.7,p.z))-.085)*.85;return U(r,vec2(max(h,.2-p.y),WICKER));}
/* 0 to 2: how full it is. The last one runs over. */
vec2 cocoaFountain(vec3 p,int full){vec3 q=p-vec3(0,-.42,0);vec2 r=vec2(smin(cyl(q-vec3(0,-.42,0),.5,.07,.05),cyl(q-vec3(0,-.1,0),.17,.34,.04),.12)*.9,GOLD);
 float o=smax(ell(q-vec3(0,.42,0),vec3(.92,.5,.8)),q.y-.4,.05);r=U(r,vec2(o*.8,SHINE(0)));float y=full==0?.36:.44;float l=length(q.xz*vec2(1.,1.15));
 float c=full==0?ell(q-vec3(0,y,0),vec3(.5,.1,.42)):ell(q-vec3(0,y,0),vec3(.84,full==1?.2:.3,.74));
 if(full>0)c=smin(c,ell(q-vec3(0,.72,0),vec3(full==1?.2:.34,full==1?.3:.52,.24)),.16);
 if(full==2){for(int i=0;i<4;i++){float x=i==0?-.68:i==1?-.26:i==2?.22:.64;float z=sqrt(max(0.,.66-x*x))*.94;c=smin(c,cap(q,vec3(x,.44,z),vec3(x*.98,i==1?-.18:i==2?-.02:.08,z+.02),.12),.08);}}
 return U(r,vec2(c*.7,COCOA+.5));}
/* Four squares large. 0: whole, a cut across and one down. 1: the plate below it. */
vec2 giantBiscuit(vec3 p,int eaten){float l=length(p.xy),a=atan(p.y,p.x);if(eaten==1){float d=extr(l-.95,p.z,.07,.05);d=smin(d,length(vec2(l-.9,p.z-.07))-.05,.04);return vec2(d*.8,SHINE(0));}
 float g=l-.93-.018*cos(a*18.);float d=extr(g,p.z,.2,.14);float k=min(abs(p.x),abs(p.y));d=smax(d,-(max(k-.022,.1-p.z)),.03);vec2 r=vec2(d*.7,BISCUIT);
 for(int i=0;i<12;i++){float t=float(i)*2.4,m=.2+.6*sqrt((float(i)+.5)/12.);vec2 c=vec2(cos(t),sin(t))*m;c+=sign(c)*max(vec2(0),.12-abs(c));r=U(r,vec2(ell(p-vec3(c,.2),vec3(.1,.1,.075)),SHINE(i%3==0?3:i%3==1?13:6)));}return r;}
/* A puff that hides what lies below it. */
vec2 flourCloud(vec3 p){float d=ell(p-vec3(0,-.2,0),vec3(.86,.5,.36));d=smin(d,length(p-vec3(-.42,.16,.02))-.44,.1);d=smin(d,length(p-vec3(.26,.3,0))-.52,.1);d=smin(d,length(p-vec3(.62,-.12,.05))-.34,.1);d=smin(d,length(p-vec3(-.64,-.3,.05))-.3,.1);d=smin(d,length(p-vec3(-.1,-.38,.12))-.4,.1);d=smin(d,length(p-vec3(.42,-.46,.08))-.3,.1);return vec2(d*.8,FLOUR);}
vec2 magnet(vec3 p){vec3 q=p;q/=.86;q.xy=R(-.5)*q.xy;q.y+=.05;float l=length(q.xy-vec2(0,.12));float g=q.y>.12?abs(l-.55)-.25:max(abs(abs(q.x)-.55)-.25,-.86-q.y);float d=extr(g,q.z,.22,.1)*.86;return vec2(d*.8,q.y<-.44?SHINE(0):SHINE(3));}

/* A bowl from which sweets jump. */
vec2 small(vec3 p,vec3 c,float s,float turn,int k){vec3 q=(p-c)/s;float far=length(q)-1.5;if(far>.3)return vec2(far*s,SHINE(0));q.xy=R(turn)*q.xy;vec2 r=k==0?puffStar(q):k==1?twoCherries(q):k==2?limeBear(q):k==3?orangeSlice(q):k==4?blueCandy(q):plumCube(q);r.x*=s;return r;}
vec2 boomToy(vec3 p){vec3 q=p-vec3(0,-.6,0);float l=length(q.xz);float o=smax(ell(q-vec3(0,.26,0),vec3(.72,.62,.6)),q.y-.26,.04);o=smin(o,cyl(q-vec3(0,-.33,0),.34,.05,.03),.05);vec2 r=vec2(o*.8,SHINE(4));vec3 e=vec3(q.x/.72,q.y-.26,q.z/.6);r=U(r,vec2((length(vec2((length(e.xz)-1.)*.6,e.y))-.055)*.85,SHINE(0)));
 float a=atan(q.x,q.z);if(q.z>0.){vec2 g=vec2(mod(q.x+.13,.26)-.13,mod(q.y+.05+.13*mod(floor((q.x+.13)/.26),2.),.26)-.13);if(q.y<.14)r=U(r,vec2(pad(length(g)-.05,o,.0,.012),SHINE(0)));}
 // One loop, so that the sweets are compiled once and not six times.
 for(int i=0;i<6;i++){vec3 c=i==0?vec3(-.36,-.2,.06):i==1?vec3(.36,-.2,.06):i==2?vec3(0,-.12,.14):i==3?vec3(-.6,.34,0):i==4?vec3(.58,.36,0):vec3(-.02,.62,0);r=U(r,small(p,c,i==5?.36:i==2?.28:i==3?.25:.27,i==0?.3:i==1?-.3:i==2?0.:i==3?.35:i==4?-.25:.15,i==0?3:i==1?5:i==2?1:i==3?2:i==4?4:0));}
 for(int i=0;i<6;i++){float t=-1.15+.46*float(i);r=U(r,vec2(length(p-vec3(sin(t)*.95*(i%2==0?1.:.7),.2+cos(t)*.55*(i%2==0?1.:.75),0))-.05,SHINE(i==0?3:i==1?1:i==2?6:i==3?4:i==4?7:2)));}return r;}

vec2 scene(vec3 p){
#if MODEL==210
 return twoCherries(p);
#elif MODEL==211
 return puffStar(p);
#elif MODEL==212
 return limeBear(p);
#elif MODEL==213
 return orangeSlice(p);
#elif MODEL==214
 return plumCube(p);
#elif MODEL==215
 return blueCandy(p);
#elif MODEL==216
 return rollingPin(p);
#elif MODEL==217
 return rollingPin(vec3(p.y,-p.x,p.z));
#elif MODEL==218
 return boilingPot(p);
#elif MODEL==219
 return magicRing(p);
#elif MODEL==220
 return smallCake(p);
#elif MODEL==221
 return cardBox(p,uMood);
#elif MODEL==222
 return jamBlob(p);
#elif MODEL==223
 return littleOven(p);
#elif MODEL==224
 return caramel(p);
#elif MODEL==225
 return chocolatePlate(p,uMood);
#elif MODEL==226
 return woodSpoon(p);
#elif MODEL==227
 return whisk(p);
#elif MODEL==228
 return mitt(p);
#elif MODEL==229
 return kitchenTimer(p);
#elif MODEL==231
 return roundBee(p);
#elif MODEL==232
 return littleMouse(p,uMood);
#elif MODEL==233
 return roundPie(p,uMood);
#elif MODEL==234
 return biscuitJar(p,uMood);
#elif MODEL==235
 return wickerBasket(p);
#elif MODEL==236
 return cocoaFountain(p,uMood);
#elif MODEL==237
 return giantBiscuit(p,uMood);
#elif MODEL==238
 return flourCloud(p);
#elif MODEL==239
 return magnet(p);
#else
 return boomToy(p);
#endif
}
void mats(float id,vec3 p,out vec3 c,out float ro,out float coat,out vec3 em){
#if MODEL==230
 if(id==SLICE)p=vec3(R(.3)*(p.xy-vec2(-.36,-.2)),p.z-.06)/.27;else if(id>=STRIPED&&id<=STRIPED+.5)p=vec3(R(-.25)*(p.xy-vec2(.58,.36)),p.z)/.27;
#endif

 kitchenMats(id,p,c,ro,coat,em);
 if(id>=100.){int k=int(floor(id-100.+.001));bool dull=fract(id)>.4;c=tint(k);coat=dull?.12:.9;ro=dull?.5:.12;if(dull&&k==9)c*=.86+.25*noise(vec3(p.x*14.,p.y*3.,p.z*14.));return;}
 float m=floor(id+.001);
 if(m==SLICE){float l=length(p.xy);float a=mod(atan(p.y,p.x)+PI/8.,PI/4.)-PI/8.;float w=min(.69-l,l*cos(a)-.1);w=min(w,sin(PI/8.)*l-abs(sin(a))*l-.026);c=l>.8?vec3(1.,.3,.01):mix(vec3(1.,.9,.66),mix(vec3(1.,.42,.02),vec3(1.,.55,.08),noise(p*9.)),smoothstep(-.01,.015,w));coat=.8;ro=.14;}
 if(m==STRIPED){vec2 q=R(-.42)*p.xy;float k=fract(q.x*2.3+(id>81.4?0.:.75)*q.y+.25);c=mix(vec3(1.,.95,.92),tint(6),smoothstep(.36,.4,k)*(1.-smoothstep(.97,1.,k)));coat=.8;ro=.14;}
 if(m==KRAFT){c=mix(vec3(.9,.6,.34),vec3(.8,.48,.24),noise(p*vec3(5.,24.,5.)));if(fract(id)>.4)c*=1.12;ro=.8;coat=.03;}
 if(m==LATTICE){c=mix(vec3(1.,.5,.06),vec3(.82,.28,.02),noise(p*5.));coat=1.;ro=.08;}
 if(m==COCOA){c=fract(id)>.4?vec3(.42,.17,.08):vec3(.21,.065,.035);coat=.55;ro=.22;}
 if(m==BUZZ){float y=p.y+.05*p.x*p.x;c=mix(vec3(1.,.6,.015),vec3(.09,.025,.02),smoothstep(-.17,-.2,y)*(1.-smoothstep(-.37,-.4,y))+smoothstep(-.55,-.58,y));coat=.8;ro=.16;}
 if(m==MOUSE){c=mix(vec3(.36,.33,.46),vec3(.86,.8,.82),smoothstep(.44,.3,length((p.xy-vec2(0,-.46))*vec2(.9,1.)))*step(.1,p.z));coat=.35;ro=.4;}
 if(m==PIE){float k=fract(id)*5.;c=k<.5?vec3(1.,.8,.46):k<1.5?vec3(.8,.36,.075):vec3(.33,.115,.04);c*=.85+.3*noise(p*vec3(9.));coat=.35;ro=.35;}
 if(m==EMBER){float n=abs(noise(p*4.2)-.5);c=vec3(.035,.028,.03);em=vec3(1.,.22,.02)*1.6*smoothstep(.045,.0,n);ro=.85;coat=.05;}
 if(m==JARGLASS){c=mix(vec3(.5,.86,.9),vec3(.86,.98,1.),smoothstep(-.7,.6,p.y+.4*p.x));coat=1.;ro=.06;}
 if(m==WICKER){float k=step(0.,sin(p.y*26.)*sin(atan(p.x,p.z)*13.));c=mix(vec3(.66,.36,.13),vec3(.88,.58,.26),k);coat=.2;ro=.5;}
 if(m==BISCUIT){c=mix(vec3(.93,.6,.25),vec3(.76,.38,.11),noise(p*7.));coat=.2;ro=.5;}
 if(m==FLOUR){c=vec3(1.,.97,.93);coat=.05;ro=.85;}
 if(m==DIAL){vec2 q=p.xy-vec2(0,-.08);float a=mod(atan(q.x,q.y)+PI/12.,PI/6.)-PI/12.;float l=length(q);c=mix(vec3(.13,.028,.022),vec3(1.,.95,.9),smoothstep(.02,.035,max(abs(a)*l,.40-l)));coat=.5;ro=.2;}
}
