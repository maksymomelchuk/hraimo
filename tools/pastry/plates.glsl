// --- «Лови однакове!»: the plates, what covers them, and the sweets only this game has. Models 150 to 209 ---
/* Paint by number, see `paint`. With .5 more it is matte like dough, without it it shines like glaze. */
#define COL(k) (100.+float(k))
#define MATT(k) (100.5+float(k))
#define PLATE 80.
#define LIDS 81.
#define BERRYS 82.
#define PINEA 83.
#define MELON 84.
#define CITRUS 85.
#define PEARS 86.
#define DOTTY 87.
#define SNAIL 88.
#define EGG 89.
#define CLOUD 90.
#define CANE 91.
#define WORM 92.
#define BUCKET 93.
#define STRAW 94.
#define TUBE 95.
#define PANC 96.
vec3 paint(int k){return k==0?vec3(1.,.95,.9):k==1?vec3(1.,.7,.06):k==2?vec3(1.,.84,.36):k==3?vec3(1.,.36,.03):k==4?vec3(.84,.018,.05):k==5?vec3(1.,.28,.46):k==6?vec3(1.,.68,.74):k==7?vec3(.34,.12,.72):k==8?vec3(.17,.025,.2):k==9?vec3(.05,.24,.82):k==10?vec3(.3,.64,1.):k==11?vec3(.34,.76,.58):k==12?vec3(.12,.46,.06):k==13?vec3(.48,.78,.1):k==14?vec3(.04,.22,.06):k==15?vec3(.13,.028,.022):k==16?vec3(.36,.12,.045):k==17?vec3(.72,.27,.04):k==18?vec3(1.,.5,.03):k==19?vec3(.95,.56,.2):vec3(.36,.17,.06);}
/* A leaf in the plane of the picture. */
float leaf(vec3 p,vec2 c,float turn,vec2 r){vec3 q=p-vec3(c,0);q.xy=R(turn)*q.xy;return max(ell(q,vec3(r,.07)),-(length(vec2(q.y,q.z-.08))-.018))*.8;}

// --- the plate, the lid and the cream, seen from above ---
vec2 plate(vec3 p){float l=length(p.xy);float z=p.z-.13*smoothstep(.76,.94,l);return vec2(extr(l-.975,z,.07,.065)*.7,PLATE);}
vec2 cloche(vec3 p){float l=length(p.xy),a=atan(p.y,p.x);float d=ell(p-vec3(0,0,-.05),vec3(.9,.9,.62));d=smax(d,-(p.z+.05),.04);d=smin(d,extr(l-.95,p.z+.02,.055,.05),.09);vec2 r=vec2(d*.8,LIDS);
 r=U(r,vec2(length(vec2(l-.95,p.z-.02))-.045,GOLD));r=U(r,vec2(smin(length(p-vec3(0,0,.78))-.15,length(p.xy)-.07+max(0.,abs(p.z-.6)-.15),.06)*.9,GOLD));return U(r,vec2(length(vec2(l-.13,p.z-.57))-.04,GOLD));}
vec2 splat(vec3 p){float l=length(p.xy),a=atan(p.y,p.x);float e=.84+.05*sin(a*5.+.6)+.045*sin(a*8.+2.)+.03*sin(a*13.);float g=l-e-.03;
 for(int i=0;i<7;i++){float t=float(i)*.9+.35;float o=.9+.045*sin(float(i)*2.7);g=smin(g,length(p.xy-o*vec2(cos(t),sin(t)))-.085,.09);}
 float h=.17+.05*sin(l*17.-a*2.)*smoothstep(.95,.6,l)+.13*smoothstep(.45,.0,l)+.02*sin(p.x*9.)*sin(p.y*7.);float d=extr(g,p.z,h,.14);vec2 r=vec2(d*.55,COL(0));return U(r,vec2(length(p-vec3(.0,.02,.4))-.16,RED));}
vec2 smallPlate(vec3 p,float s){p/=s;float l=length(p.xy);float z=p.z-.13*smoothstep(.76,.94,l);return vec2(extr(l-.975,z,.09,.085)*.7*s,PLATE);}
/* Two plates on the shelf with the same cookie on both, large and small. */
vec2 near(vec3 q,float r,float size){return vec2(length(vec3(max(length(q.xy)-r,0.),max(abs(q.z)-.3*size,0.),0.)),size);}
/* Only the cookie next to the ray is asked, the others only say how far away they are. */
vec2 toyPlates(vec3 p){vec3 a=p-vec3(-.36,.22,-.2),b=p-vec3(.32,-.22,.12);a.xy=R(.1)*a.xy;b.xy=R(-.08)*b.xy;float far=max(min(length(a.xy)-.63,length(b.xy)-.65),abs(p.z)-.45);if(far>.1)return vec2(far,PLATE);vec2 r=smallPlate(a,.62),k=smallPlate(b,.64);r=U(r,k);
 for(int i=0;i<6;i++){bool up=i<3;float size=i==0?.3:i==1?.17:i==2?.16:i==3?.33:i==4?.17:.16;vec2 c=i==0?vec2(-.2,.16):i==1?vec2(-.3,-.24):i==2?vec2(.22,.3):i==3?vec2(-.16,.08):i==4?vec2(.3,-.26):vec2(.32,.22);
  vec3 q=(up?a:b)-vec3(c,up?.09:.1);q.xy=R(i==0?.35:i==3?-.35:.2)*q.xy;float d=near(q,size*1.02,size).x;if(d>.06){r.x=min(r.x,d);continue;}q/=size;vec2 h=(i==0||i==3)?heartCookie(q):i==1?iced(q,length(q.xy)-.85,COOKIE,PLUM):i==4?starCookie(q):iced(q,length(q.xy)-.85,COOKIE,i==2?BUTTER:GREEN);h.x*=size;r=U(r,h);}return r;}

// --- fruit ---
vec2 strawberry(vec3 p){vec3 q=p-vec3(0,-.02,0);float b=smin(ell(q-vec3(0,.12,0),vec3(.72,.54,.6)),ell(q-vec3(0,-.34,0),vec3(.4,.6,.36)),.4);vec2 r=vec2(b*.8,BERRYS);
 float l=length(p.xz),a=atan(p.x,p.z);float c=extr((l-.4-.2*cos(a*6.))*.6,p.y-.6+.55*l*l,.05,.04);r=U(r,vec2(c*.55,COL(12)));return U(r,vec2(cap(p,vec3(0,.55,0),vec3(.12,.94,0),.06),COL(12)));}
vec2 pineapple(vec3 p){vec3 q=p-vec3(0,-.36,0);float a=atan(q.x,q.z);float g=max(abs(fract(a*1.6+q.y*2.4)-.5),abs(fract(a*1.6-q.y*2.4)-.5));float b=ell(q,vec3(.56,.62,.56))+.09*smoothstep(.2,.5,g)-.02;vec2 r=vec2(b*.6,PINEA);
 for(int i=0;i<11;i++){float t=float(i)*2.4,o=i<5?.16+.05*float(i%2):.36;float h=i<5?.98:.68-.03*float(i%3);vec3 e=vec3(sin(t)*o,h,cos(t)*o);vec3 s=vec3(sin(t)*.1,.16,cos(t)*.1),k=e-s,w=p-s;float u=clamp(dot(w,k)/dot(k,k),0.,1.);r=U(r,vec2((length(w-k*u)-mix(.12,.012,u*u))*.8,i%2==0?COL(12):COL(14)));}return r;}
vec2 toffeeApple(vec3 p){vec3 q=p-vec3(0,-.26,0);float l=length(q.xz);float b=length(q*vec3(1.,1.06,1.))-.66+.2*exp(-l*l*14.)*step(0.,q.y)-.03*q.y;vec2 r=vec2(b*.8,COL(4));float a=atan(q.x,q.z);
 float t=smax(b-.045,q.y-.18-.13*sin(a*4.+.8)-.05*sin(a*9.),.05);r=U(r,vec2(t*.7,COL(17)));r=U(r,vec2(cyl(p-vec3(0,-.88,0),.52,.06,.05),COL(17)));return U(r,vec2(cap(p,vec3(0,.1,0),vec3(.1,.94,0),.075),MATT(19)));}
vec2 melon(vec3 p){vec2 q=p.xy-vec2(0,.86);float l=length(q);float g=max(l-1.68,(abs(q.x)*.86+q.y*.5));float b=extr(g+.05,p.z,.2,.09)-.05;vec2 r=vec2(b*.8,MELON);
 for(int i=0;i<6;i++){vec2 c=i==0?vec2(0,.1):i==1?vec2(-.24,-.22):i==2?vec2(.24,-.2):i==3?vec2(0,-.4):i==4?vec2(-.46,-.46):vec2(.46,-.44);r=U(r,vec2(ell(p-vec3(c,.24),vec3(.05,.085,.04)),INK));}return r;}
vec2 citrus(vec3 p){float l=length(p.xy);float a=mod(atan(p.y,p.x)+PI/8.,PI/4.)-PI/8.;float d=extr(l-.92,p.z,.17,.08);float w=min((.7-l),l*cos(a)*1.-.1);w=min(w,(sin(PI/8.)*l-abs(sin(a))*l*1.)*1.-.022);return vec2((d-.035*smoothstep(0.,.05,w))*.7,CITRUS);}
vec2 grapes(vec3 p){vec2 r=vec2(9.,0.);p.y-=.04;for(int k=0;k<4;k++){int n=4-k;for(int i=0;i<n;i++){vec3 c=vec3((float(i)-float(n-1)*.5)*.44,.24-.33*float(k),(i+k)%2==0?.1:-.08);r=U(r,vec2(length(p-c)-.26,COL(7)));}}
 for(int i=0;i<3;i++)r=U(r,vec2(length(p-vec3((float(i)-1.)*.42,.05,.3))-.24,COL(7)));r=U(r,vec2(cap(p,vec3(0,.4,0),vec3(.1,.84,0),.065),COL(20)));return U(r,vec2(leaf(p,vec2(-.32,.64),.4,vec2(.38,.23)),COL(12)));}
vec2 pear(vec3 p){float b=smin(ell(p-vec3(0,-.34,0),vec3(.66,.6,.6)),ell(p-vec3(.03,.3,0),vec3(.33,.4,.32)),.36);vec2 r=vec2(b*.85,PEARS);r=U(r,vec2(cap(p,vec3(.04,.62,0),vec3(.14,.96,0),.05),COL(20)));return U(r,vec2(leaf(p,vec2(.42,.78),-.3,vec2(.3,.15)),COL(12)));}
vec2 pumpkin(vec3 p){vec3 q=p-vec3(0,-.14,0);float a=atan(q.x,q.z),l=length(q.xz);float b=ell(q,vec3(.88,.68,.8))+.13*(1.-abs(cos(a*4.)))*smoothstep(.05,.5,l)+.16*exp(-l*l*12.)*step(0.,q.y);vec2 r=vec2(b*.6,MATT(3));float s=smin(cap(p,vec3(0,.4,0),vec3(.03,.7,0),.11),cap(p,vec3(.03,.7,0),vec3(.24,.86,0),.085),.06);r=U(r,vec2(s,COL(12)));return U(r,vec2(leaf(p-vec3(0,0,.1),vec2(-.34,.62),.25,vec2(.32,.18)),COL(12)));}

// --- jars, pots and glasses ---
vec2 honey(vec3 p){vec3 q=p-vec3(-.08,-.36,0);float a=atan(q.x,q.z),l=length(q.xz);float b=smax(ell(q,vec3(.74,.66,.7)),abs(q.y)-.52,.08);vec2 r=vec2(b*.85,COL(10));r=U(r,vec2(cyl(q-vec3(0,.54,0),.56,.1,.06),COL(10)));
 float g=cyl(q-vec3(0,.64,0),.5,.05,.04);g=smin(g,smax(max(b-.05,-(q.y-.16-.22*sin(a*3.+2.6)-.1*sin(a*7.)))*.9,q.y-.5,.05),.1);g=min(g,cyl(q-vec3(0,.56,0),.6,.09,.07)+max(0.,.1-.16*sin(a*3.+2.6)));r=U(r,vec2(g*.6,COL(18)));
 vec3 d=q-vec3(.1,.6,.1);d.xy=R(.55)*d.xy;vec2 k=vec2(cap(d,vec3(0),vec3(0,.36,0),.06),MATT(19));for(int i=0;i<4;i++)k=U(k,vec2(ell(d-vec3(0,.36+.11*float(i),0),vec3(.2-.035*abs(float(i)-1.5),.07,.19)),MATT(20)));return U(r,k);}
vec2 teapot(vec3 p){vec3 q=p-vec3(-.04,-.16,0);float b=ell(q,vec3(.58,.5,.54));b=smin(b,cyl(q-vec3(0,-.46,0),.34,.06,.03),.06);vec3 s=q-vec3(0);float t=smin(cap(s,vec3(.4,-.14,0),vec3(.72,.08,0),.13),cap(s,vec3(.72,.08,0),vec3(.9,.42,0),.085),.12);b=smin(b,t,.08);vec2 r=vec2(b*.85,DOTTY);
 vec3 h=q-vec3(-.56,.04,0);r=U(r,vec2((length(vec2(length(h.xy*vec2(1.1,.95))-.3,h.z))-.08)*.85,COL(0)));r=U(r,vec2(ell(q-vec3(0,.42,0),vec3(.36,.16,.34)),COL(0)));return U(r,vec2(length(q-vec3(0,.64,0))-.11,COL(1)));}
vec2 milk(vec3 p){vec3 q=p-vec3(0,-.24,0);q.xz=R(-.5)*q.xz;float b=box(q,vec3(.44,.6,.44),.05);float roof=max(abs(q.z)*.75+(q.y-.94)*.66,abs(q.x)-.43);roof=max(roof,-(q.y-.5));vec2 r=vec2(b,COL(0));r=U(r,vec2(smax(roof,-9.,.02)*.9,COL(9)));r=U(r,vec2(box(q-vec3(0,1.,0),vec3(.43,.14,.045),.03),COL(9)));
 float w=max(box(q,vec3(.455,.615,.455),.06),q.y+.22-.07*sin((q.x+q.z)*9.));r=U(r,vec2(w*.8,COL(9)));vec3 h=vec3(q.x,q.y-.16,q.z-.45);r=U(r,vec2(extr(length(h.xy)-.19,h.z,.03,.02),COL(5)));return r;}
vec2 shake(vec3 p){float t=clamp((p.y+.8)/1.1,0.,1.);float g=smax(length(p.xz)-mix(.3,.5,t),abs(p.y+.24)-.56,.05);vec2 r=vec2(g*.85,COL(16));r=U(r,vec2(tor(p-vec3(0,.3,0),.5,.045),COL(0)));r=U(r,vec2(cyl(p-vec3(0,-.88,0),.4,.07,.05),COL(0)));
 float a=atan(p.x,p.z);float f=ell(p-vec3(0,.36,0),vec3(.48,.24,.48));f=smin(f,ell(p-vec3(0,.56,0),vec3(.3,.2,.3)),.06)+.025*cos(a*7.+p.y*9.);r=U(r,vec2(f*.7,COL(0)));r=U(r,vec2(cap(p,vec3(.1,.3,.05),vec3(.46,.98,.05),.075),STRAW));return U(r,vec2(length(p-vec3(-.1,.78,.1))-.14,RED));}
vec2 popcorn(vec3 p){float t=clamp((p.y+.95)/1.15,0.,1.);float a=atan(p.x,p.z);float g=smax(length(p.xz)-mix(.42,.66,t),abs(p.y+.38)-.56,.03);vec2 r=vec2(g*.85,BUCKET);
 for(int i=0;i<15;i++){float f=float(i),o=i<8?.48:i<13?.27:.06,u=f*2.4;vec3 c=vec3(sin(u)*o,(i<8?.26:i<13?.5:.7)+.05*sin(f*5.),cos(u)*o);vec3 q=p-c;q.xy=R(f)*q.xy;float d=length(q)-.14;d=smin(d,min(length(q-vec3(.13,.05,.05))-.1,min(length(q-vec3(-.1,.09,-.04))-.1,length(q-vec3(0,-.09,.1))-.1)),.05);r=U(r,vec2(d*.85,i%3==0?MATT(2):MATT(0)));}return r;}

// --- cakes and pastry ---
vec2 macaron(vec3 p){float t=smax(ell(p-vec3(0,.14,0),vec3(.9,.62,.86)),-(p.y-.17),.06),b=smax(ell(p-vec3(0,-.14,0),vec3(.9,.62,.86)),p.y+.17,.06);float a=atan(p.x,p.z);vec2 r=vec2(min(t,b)*.8,MATT(11));float f=min(tor(p-vec3(0,.18,0),.78,.09),tor(p-vec3(0,-.18,0),.78,.09))+.05*noise(vec3(a*14.,p.y*16.,2.))-.03;r=U(r,vec2(f*.6,MATT(11)));return U(r,vec2(cyl(p,.8,.12,.1),COL(6)));}
vec2 birthday(vec3 p){float a=atan(p.x,p.z);vec2 r=vec2(cyl(p-vec3(0,-.6,0),.84,.28,.06),COL(5));r=U(r,vec2(cyl(p-vec3(0,-.92,0),.98,.045,.04),COL(0)));float l=length(p.xz);
 float d=smax(cyl(p-vec3(0,-.56,0),.885,.29,.08),-(p.y+.42-.12*sin(a*8.)),.05);r=U(r,vec2(d*.7,COL(0)));r=U(r,vec2(cyl(p-vec3(0,-.1,0),.54,.24,.06),COL(10)));d=smax(cyl(p-vec3(0,-.06,0),.585,.25,.08),-(p.y-.06-.09*sin(a*6.+1.)),.05);r=U(r,vec2(d*.7,COL(0)));
 for(int i=0;i<3;i++){float x=(float(i)-1.)*.3;vec3 b=vec3(x,.2,i==1?.1:.0);r=U(r,vec2(cap(p,b,b+vec3(0,.36,0),.055),i==1?COL(1):COL(4)));r=U(r,vec2(ell(p-b-vec3(0,.55,0),vec3(.06,.13,.06)),GLOW));}return r;}
vec2 pie(vec3 p){float l=length(p.xz),a=atan(p.x,p.z);vec2 r=vec2(smax(l-mix(.68,.9,clamp((p.y+.3)/.36,0.,1.)),abs(p.y+.12)-.2,.04)*.8,COL(10));r=U(r,vec2((length(vec2(l-.86,p.y-.1))-.12-.03*cos(a*22.))*.7,DOUGH));r=U(r,vec2(cyl(p-vec3(0,.02,0),.82,.08,.04)-.015*noise(p*12.),COL(4)));
 vec2 q=R(.7854)*p.xz;float s=9.;for(int k=0;k<2;k++){vec2 w=k==0?q:q.yx;float m=clamp(floor(w.x/.36+.5),-2.,2.)*.36;s=min(s,box(vec3(w.x-m,p.y-.13-.03*float(k),0.),vec3(.085,.045,1.),.04));}s=max(s,l-.84);return U(r,vec2(s*.8,DOUGH));}
vec2 pancakes(vec3 p){vec2 r=vec2(cyl(p-vec3(0,-.72,0),.98,.045,.04),COL(0));for(int i=0;i<4;i++){float f=float(i);vec3 q=p-vec3(.05*sin(f*2.3),-.56+.22*f,.04*cos(f*3.));r=U(r,vec2(cyl(q,.8-.02*f,.105,.1),PANC));}
 float a=atan(p.x,p.z);float l=length(p.xz);float s=smax(cyl(p-vec3(0,-.05,0),.845,.28,.1),-(p.y+.05-.24*sin(a*3.+.9)-.1*sin(a*7.)),.06);s=min(s,cyl(p-vec3(0,.23,0),.62,.04,.035));r=U(r,vec2(s*.65,COL(17)));vec3 b=p-vec3(0,.33,.05);b.xz=R(.5)*b.xz;return U(r,vec2(box(b,vec3(.2,.1,.2),.05),COL(2)));}
vec2 tubes(vec3 p){vec2 r=vec2(9.,0.);p.xy=R(-.5)*p.xy;for(int i=0;i<2;i++){vec3 q=p-vec3(i==0?-.1:.1,i==0?.25:-.25,0);float l=length(q.yz);float d=smax(max(l-.26,abs(q.x)-.8),-(l-.18),.02);r=U(r,vec2(d*.8,TUBE+(i==0?.0:.1)));r=U(r,vec2(max(tor(q.yxz-vec3(0,sign(q.x)*.78,0),.22,.05),-9.)*.8,COL(15)));vec3 e=vec3(abs(q.x)-.8,q.yz);r=U(r,vec2(max(ell(e,vec3(.12,.2,.2)),-e.x-.3)*.9+.012*cos(atan(q.y,q.z)*7.),COL(0)));}return r;}
vec2 eclair(vec3 p){vec3 q=p;float b=length(vec3(max(abs(q.x)-.56,0.),q.y*1.05,q.z))-.4-.015*noise(q*8.);vec2 r=vec2(b*.85,DOUGH);float g=smax(b-.04,-(q.y-.02-.05*sin(q.x*9.)),.05);r=U(r,vec2(g*.8,CHOC));float z=abs(b-.05);float w=q.x*3.2;float s=abs(fract(w)-.5)*2.;float ln=length(vec2(max(abs((s-.5)*.55-(q.z-.22)*1.4)-.0,0.)*.32,b-.045))-.032;ln=max(ln,abs(q.x)-.68);ln=max(ln,-q.y+.12);return U(r,vec2(ln*.6,COL(0)));}
vec2 snail(vec3 p){float l=length(p.xy),a=atan(p.y,p.x)/(2.*PI);float s=fract(l/.27-a);float e=l-.9;float h=.3-.16*l*l;float d=smax(e,abs(p.z)-h,.2)+.07*smoothstep(.36,.5,abs(s-.5))*smoothstep(.86,.7,l);vec2 r=vec2(d*.5,SNAIL);
 for(int i=0;i<4;i++){float y=-.51+.34*float(i);float w=.07*sin(p.x*5.+float(i)*2.);float lim=sqrt(max(.0,.5-y*y));float k=length(vec2(p.y-y-w-p.x*.25,(p.z-h-.0)*.8));float ex=max(abs(p.x)-lim,0.);k=length(vec2(k,ex))-.05;r=U(r,vec2(k*.6,COL(0)));}return r;}
vec2 chocBar(vec3 p){vec3 q=p;q.xy=R(-.12)*q.xy;q.y+=.02;vec2 g=vec2(.42,.36);vec2 c=clamp(floor((q.xy-vec2(0,.0))/g+.5),vec2(-1.,0.),vec2(1.,2.));vec3 t=q-vec3(c*g,.14);float b=box(q-vec3(0,.05,0),vec3(.63,.87,.12),.04);b=min(b,box(t,vec3(.18,.15,.1),.06));vec2 r=vec2(b*.9,COL(16));
 float z=.07*(abs(fract(q.x*4.)-.5)*2.-.5);r=U(r,vec2(max(box(q-vec3(0,-.45,.02),vec3(.7,.46,.22),.08),q.y+.12-z)*.7,GOLD));r=U(r,vec2(max(box(q-vec3(0,-.48,.02),vec3(.72,.46,.25),.08),q.y+.24)*.8,COL(4)));return U(r,vec2(extr(heart2((q.xy+vec2(0,.78))/.42)*.42,q.z-.27,.03,.02)*.8,COL(1)));}
vec2 zefir(vec3 p){float a=atan(p.x,p.z);vec2 r=vec2(9.,0.);float d=9.;for(int i=0;i<4;i++){float f=float(i);d=smin(d,ell(p-vec3(0,-.5+.32*f,0),vec3(.86-.2*f,.27,.8-.19*f)),.05);}d+=.05*cos(a*10.+p.y*5.);r=vec2(d*.6,MATT(6));r=U(r,vec2(smin(d+.02,cap(p,vec3(0,.5,0),vec3(.07,.82,0),.06),.12)*.6,MATT(6)));return U(r,vec2(ell(p-vec3(0,-.68,0),vec3(.8,.16,.74)),MATT(0)));}
vec2 pudding(vec3 p){float a=atan(p.x,p.z),l=length(p.xz);float t=clamp((p.y+.62)/1.1,0.,1.);float b=smax(l-mix(.76,.5,t)-.025*cos(a*14.),abs(p.y+.08)-.54,.08);vec2 r=vec2(b*.8,COL(2));float s=smax(b-.03,-(p.y-.2-.17*sin(a*5.+.5)),.05);r=U(r,vec2(s*.7,COL(17)));r=U(r,vec2(cyl(p-vec3(0,-.72,0),.98,.05,.045),COL(0)));r=U(r,vec2(tor(p-vec3(0,.5,0),.12,.09),COL(0)));return U(r,vec2(length(p-vec3(0,.68,0))-.16,RED));}
vec2 varenyk(vec3 p){vec2 q=p.xy-vec2(0,-.36);float l=length(q),a=atan(q.y,q.x);float b=smax(ell(vec3(q-vec2(0,-.02),p.z),vec3(.84,.8,.46)),-(q.y+.04),.2);vec2 r=vec2(b*.8,MATT(0));
 for(int i=0;i<11;i++){float t=(float(i)+.5)/11.*PI;vec3 k=vec3(q-vec2(cos(t),sin(t))*.84,p.z);k.xy=R(t-.5)*k.xy;r=U(r,vec2(ell(k,vec3(.17,.1,.12))*.85,MATT(0)));}
 vec3 h=p-vec3(.12,-.08,.5);h.xy=R(-.25)*h.xy;r.x=smax(r.x,-ell(h,vec3(.36,.22,.3)),.05);for(int i=0;i<3;i++)r=U(r,vec2(length(p-vec3(-.08+.2*float(i),-.1+.05*float(i==1?-1:1),.2))-.15,COL(4)));return r;}
vec2 mitten(vec3 p){p.x+=.08;vec2 q=p.xy;float g=length(max(abs(q-vec2(-.06,.24))-vec2(.0,.0),0.))-.5;g=smin(g,box(vec3(q-vec2(-.06,-.1),0),vec3(.47,.4,1.),.1),.1);g=smin(g,seg2(q,vec2(.36,-.16),vec2(.68,.14))-.17,.08);vec2 r=iced(p,g,COOKIE,COL(9));
 r=U(r,vec2(extr(box(vec3(q-vec2(-.06,-.68),0),vec3(.58,.2,1.),.12),p.z-.04,.22,.1)*.8,COL(0)));for(int i=0;i<3;i++){float an=float(i)*PI/3.;vec2 d=vec2(sin(an),cos(an))*.24;r=U(r,vec2(length(vec2(seg2(q-vec2(-.06,.2),d,-d),p.z-.215))-.045,COL(0)));}return r;}
vec2 paska(vec3 p){float a=atan(p.x,p.z);vec2 r=vec2(cyl(p-vec3(0,-.42,0),.58,.54,.08),DOUGH);r=U(r,vec2(ell(p-vec3(0,.24,0),vec3(.74,.42,.72)),DOUGH));float g=ell(p-vec3(0,.28,0),vec3(.77,.44,.75));g=smax(g,-(p.y-.2-.13*sin(a*5.+.4)-.05*sin(a*9.)),.06);r=U(r,vec2(g*.7,COL(0)));
 for(int i=0;i<16;i++){float t=float(i)*2.4,e=.55+.055*float(i);vec3 d=vec3(sin(t)*cos(e),sin(e),cos(t)*cos(e));vec3 k=p-vec3(0,.28,0)-d*vec3(.77,.44,.75);vec3 w=.06*normalize(cross(d,vec3(cos(t*3.),.3,sin(t))));r=U(r,vec2(cap(k,-w,w,.035),i%4==0?COL(4):i%4==1?COL(1):i%4==2?COL(9):COL(12)));}return r;}
/* As long and pointed as a walnut. A seam of sweet milk runs between the furrowed halves. */
vec2 nut(vec3 p){p.xy=R(.3)*p.xy;p*=1.1;float s=p.x<0.?-1.:1.;vec3 q=vec3(abs(p.x),p.yz);float tip=.15*exp(-q.x*q.x*30.-q.z*q.z*12.)*smoothstep(.4,.95,q.y);
 float w=abs(sin(q.x*10.5+1.1*sin(q.y*6.5+s*1.4)+.5*sin(q.y*11.+s)));float b=ell(q,vec3(.66,.88,.6))-tip;b+=.1*pow(1.-w,2.)*smoothstep(.1,.22,q.x)*smoothstep(-.1,.2,q.z);vec2 r=vec2(smax(b,.05-q.x,.05)*.42,DOUGH);
 r=U(r,vec2(smax(ell(q,vec3(.72,.93,.7))-tip,abs(q.x-.1)-.045,.05)*.5,DOUGH));return U(r,vec2(smax(ell(q,vec3(.72,.89,.68))-tip,q.x-.07,.04)*.5,COL(0)));}
vec2 pysanka(vec3 p){float t=p.y>-.1?1.18:.84;vec3 q=p-vec3(0,-.1,0);return vec2(ell(q,vec3(.7,q.y>0.?1.04:.8,.68))*.85,EGG);}
vec2 cotton(vec3 p){vec3 q=p-vec3(0,.26,0);float d=length(q)-.5;for(int i=0;i<9;i++){float f=float(i)*.698+.2;d=smin(d,length(q-vec3(cos(f)*.42,sin(f)*.36,.12*sin(f*3.)))-.3,.1);}d=smin(d,length(q-vec3(.02,.05,.32))-.36,.1);d-=.05*noise(q*7.)+.03*noise(q*16.);vec2 r=vec2(d*.7,CLOUD);float t=clamp((p.y+.98)/.9,0.,1.);return U(r,vec2(max(length(p.xz)-.05-.16*t,abs(p.y+.5)-.48)*.85,COL(0)));}

// --- cookies with icing ---
float legs(vec2 p){return min(min(seg2(p,vec2(-.42,-.2),vec2(-.5,-.76)),seg2(p,vec2(-.18,-.2),vec2(-.2,-.76))),min(seg2(p,vec2(.22,-.2),vec2(.2,-.76)),seg2(p,vec2(.4,-.2),vec2(.48,-.76))))-.1;}
vec2 horse(vec3 p){vec2 q=p.xy+vec2(.06,.04);float g=seg2(q,vec2(-.34,.0),vec2(.3,.0))-.27;g=smin(g,legs(q),.08);g=smin(g,seg2(q,vec2(.34,.1),vec2(.52,.56))-.18,.12);g=smin(g,seg2(q,vec2(.54,.6),vec2(.84,.44))-.13,.06);g=smin(g,seg2(q,vec2(.48,.7),vec2(.46,.9))-.055,.05);g=smin(g,seg2(q,vec2(-.56,.12),vec2(-.86,-.2))-.12,.08);
 float b=extr(g,p.z,.17,.1)-.004*noise(p*20.);vec2 r=vec2(b*.85,GING);r=U(r,vec2((length(vec2(g+.07,p.z-.175))-.03)*.85,ICING));r=U(r,vec2(extr(max(length(q-vec2(-.03,.16))-.22,q.y-.2),p.z-.17,.05,.03)*.8,COL(4)));r=U(r,vec2(length(vec3(q-vec2(.62,.6),p.z-.17))-.045,INK));
 for(int i=0;i<4;i++)r=U(r,vec2(length(vec3(q-vec2(.24+.06*float(i),.2+.14*float(i)),p.z-.18))-.06,COL(1)));return r;}
vec2 tree(vec3 p){vec2 q=vec2(abs(p.x),p.y);float g=9.;for(int i=0;i<3;i++){float f=float(i),top=.96-.42*f,w=.42+.17*f,b=top-.62-.04*f;vec2 a=vec2(q.x,q.y-top);float d=max((a.x*(top-b)+a.y*w)/length(vec2(top-b,w)),b-q.y);g=smin(g,d,.04);}g-=.04;float t=max(q.x-.15,abs(p.y+.8)-.17);vec2 r=vec2(extr(t,p.z,.15,.05),GING);r=U(r,iced(p,g,COOKIE,COL(12)));
 r=U(r,vec2(extr(star2(p.xy-vec2(0,.88),.2,.5)-.02,p.z-.2,.07,.04)*.8,COL(1)));for(int i=0;i<5;i++){vec2 c=i==0?vec2(.02,.42):i==1?vec2(-.2,.06):i==2?vec2(.24,.02):i==3?vec2(-.36,-.36):vec2(.34,-.38);r=U(r,vec2(length(vec3(p.xy-c,p.z-.22))-.085,i%2==0?COL(4):COL(1)));}return U(r,vec2(length(vec3(p.xy-vec2(0,-.3),p.z-.22))-.085,COL(4)));}
vec2 flake(vec3 p){float l=length(p.xy);float a=mod(atan(p.x,p.y)+PI/6.,PI/3.)-PI/6.;vec2 q=l*vec2(abs(sin(a)),cos(a));float m=min(seg2(q,vec2(0),vec2(0,.86)),min(seg2(q,vec2(0,.48),vec2(.24,.72)),seg2(q,vec2(0,.2),vec2(.16,.36))));float b=extr(m-.115,p.z,.16,.09);vec2 r=vec2(b*.85,COL(10));return U(r,vec2((length(vec2(m,p.z-.16))-.045)*.85,COL(0)));}
vec2 butterfly(vec3 p){vec2 q=vec2(abs(p.x),p.y);vec2 a=R(-.55)*(q-vec2(.5,.36)),b=R(.6)*(q-vec2(.42,-.42));float g=min(ell(vec3(a,0),vec3(.5,.36,1.)),ell(vec3(b,0),vec3(.4,.29,1.)));g=smin(g,q.x-.08+max(0.,abs(p.y)-.5),.06);vec2 r=iced(p,g,COOKIE,COL(7));
 r=U(r,vec2(ell(vec3(a-vec2(.06,0),p.z-.2),vec3(.2,.13,.06)),COL(1)));r=U(r,vec2(length(vec3(b-vec2(.04,0),p.z-.2))-.1,COL(5)));r=U(r,vec2(cap(p,vec3(0,-.5,.2),vec3(0,.44,.2),.1),CHOC));return U(r,vec2(length(vec2(seg2(q,vec2(.03,.5),vec2(.2,.86)),p.z-.14))-.045,CHOC));}
vec2 daisy(vec3 p){float l=length(p.xy);float a=mod(atan(p.x,p.y)+PI/6.,PI/3.)-PI/6.;vec2 q=l*vec2(sin(a),cos(a));float g=smin(ell(vec3(q-vec2(0,.58),0),vec3(.29,.39,1.)),l-.36,.04);vec2 r=iced(p,g,COOKIE,COL(5));r=U(r,vec2(ell(p-vec3(0,0,.2),vec3(.28,.28,.14)),COL(1)));return r;}
vec2 mushroom(vec3 p){vec2 r=vec2(smin(cap(p,vec3(0,-.1,0),vec3(0,-.6,0),.25),ell(p-vec3(0,-.72,0),vec3(.4,.2,.36)),.12),MATT(0));float c=smax(ell(p-vec3(0,.02,0),vec3(.92,.8,.84)),-(p.y+.02),.1);r=U(r,vec2(c*.85,COL(4)));
 for(int i=0;i<7;i++){vec2 d=i==0?vec2(0,.4):i==1?vec2(-.42,.3):i==2?vec2(.44,.28):i==3?vec2(-.2,.68):i==4?vec2(.26,.66):i==5?vec2(-.7,.12):vec2(.72,.1);float z=.84*sqrt(max(0.,1.-pow(d.x/.92,2.)-pow((d.y-.02)/.8,2.)));r=U(r,vec2(smax(length(p-vec3(d,z))-(i==0?.16:.13),c-.025,.02)*.8,COL(0)));}return r;}

// --- candy and animals ---
vec2 cane(vec3 p){vec2 c=vec2(-.04,.4);vec2 q=p.xy-c;float d=q.y>0.?abs(length(q)-.38):min(length(q-vec2(.38,0)),length(vec2(q.x+.38,max(0.,-.12-q.y))));d=q.y>0.?d:min(length(vec2(q.x-.38,min(0.,q.y+1.2)+0.)),length(vec2(q.x+.38,min(0.,q.y+.16))));vec2 r=vec2((length(vec2(d,p.z))-.17)*.9,CANE);
 vec3 b=p-vec3(.34,-.1,.16);vec3 m=vec3(abs(b.x),b.yz);r=U(r,vec2(ell(vec3(R(-.35)*(m.xy-vec2(.24,.05)),m.z),vec3(.24,.15,.09)),COL(12)));return U(r,vec2(length(b-vec3(0,0,.05))-.1,COL(12)));}
vec2 worm(vec3 p){float d=9.;vec3 o=vec3(-.82,-.34,0);for(int i=1;i<=16;i++){float t=float(i)/16.;vec3 n=vec3(-.82+1.62*t,-.05-.44*cos(t*9.6)*(.75+.25*t),0);d=smin(d,cap(p,o,n,.21),.02);o=n;}d-=.02*cos(p.x*34.);vec2 r=vec2(d*.7,WORM);r=U(r,vec2(length(p-vec3(.74,.2,.2))-.05,INK));return U(r,vec2(length(p-vec3(.9,.14,.16))-.05,INK));}
vec2 rooster(vec3 p){vec2 q=p.xy-vec2(-.02,.2);float g=ell(vec3(q-vec2(0,-.08),0),vec3(.46,.36,1.));g=smin(g,seg2(q,vec2(.3,.05),vec2(.42,.4))-.17,.1);g=smin(g,length(q-vec2(.44,.42))-.19,.05);for(int i=0;i<3;i++)g=smin(g,length(q-vec2(.3+.13*float(i),.64-.03*float(i)))-.085,.03);g=min(g,max(abs(q.y-.4)*1.6+(q.x-.8)*.8,.5-q.x));g=smin(g,length(q-vec2(.62,.2))-.08,.04);
 for(int i=0;i<3;i++){float f=float(i);g=smin(g,seg2(q,vec2(-.3,-.02),vec2(-.62+.16*f,.2+.22*f))-.13,.04);}float b=extr(g,p.z,.17,.15);vec2 r=vec2(b*.8,COL(4));float w=abs(length(q-vec2(-.02,.0))-.2);w=max(w,q.y-.0);r=U(r,vec2((length(vec2(max(w,0.),p.z-.17))-.045)*.8,COL(5)));r=U(r,vec2(length(vec3(q-vec2(.48,.46),p.z-.18))-.05,COL(1)));return U(r,vec2(cap(p,vec3(0,-.1,0),vec3(0,-.97,0),.065),COL(0)));}
vec2 bunny(vec3 p){vec3 m=vec3(abs(p.x),p.yz);float d=ell(p-vec3(0,-.5,0),vec3(.5,.48,.42));d=smin(d,ell(p-vec3(0,.1,.06),vec3(.4,.34,.36)),.08);vec3 e=m-vec3(.2,.64,0);e.xy=R(.16)*e.xy;d=smin(d,ell(e,vec3(.135,.4,.12)),.06);d=smin(d,length(m-vec3(.24,-.84,.24))-.17,.05);d=smin(d,length(m-vec3(.2,-.34,.4))-.12,.05);vec2 r=vec2(d*.8,COL(16));
 r=U(r,vec2(ell(e-vec3(0,0,.09),vec3(.06,.26,.05)),COL(6)));r=U(r,vec2(length(m-vec3(.15,.16,.38))-.055,INK));r=U(r,vec2(ell(p-vec3(0,.05,.43),vec3(.07,.05,.05)),COL(5)));vec3 b=vec3(abs(p.x),p.y+.2,p.z-.4);r=U(r,vec2(ell(b-vec3(.17,0,0),vec3(.17,.11,.07)),COL(4)));return U(r,vec2(length(b-vec3(0,0,.04))-.075,COL(4)));}
vec2 hedgehog(vec3 p){vec3 q=p-vec3(-.1,-.1,0);float b=smax(ell(q,vec3(.76,.68,.6)),-(q.y+.42),.1);vec3 n=normalize(q/vec3(.76,.68,.6));float u=acos(clamp(n.z,-1.,1.)),v=atan(n.y,n.x);vec2 r=vec2(b,CHOC);float s=9.;
 for(int i=0;i<34;i++){float f=float(i)+.5;float z=1.-f/34.*1.25;float w=sqrt(max(0.,1.-z*z)),t=f*2.4;vec3 d=vec3(cos(t)*w,sin(t)*w,z);if(d.y<-.45||(d.x>.72&&d.y<.45))continue;vec3 a=d*vec3(.66,.58,.5),e=d*vec3(.94,.88,.78)+vec3(-.06,.05,0);vec3 k=e-a,g=q-a;float h=clamp(dot(g,k)/dot(k,k),0.,1.);s=min(s,(length(g-k*h)-mix(.13,.012,h))*.85);}r=U(r,vec2(smin(s,b,.04),CHOC));
 vec3 c=p-vec3(.52,-.26,.12);float f=smin(ell(c,vec3(.32,.3,.34)),cap(c,vec3(.1,0,.04),vec3(.36,.02,.08),.1),.14);r=U(r,vec2(f*.9,MATT(2)));r=U(r,vec2(length(p-vec3(.98,-.22,.22))-.085,INK));r=U(r,vec2(length(p-vec3(.66,-.12,.42))-.06,INK));r=U(r,vec2(ell(p-vec3(-.36,-.56,.2),vec3(.16,.1,.18)),MATT(2)));return U(r,vec2(ell(p-vec3(.32,-.58,.24),vec3(.16,.1,.18)),MATT(2)));}
vec2 swan(vec3 p){vec3 q=p-vec3(-.14,-.44,0);float b=ell(q,vec3(.72,.42,.48));vec3 t=q-vec3(-.62,.2,0);b=smin(b,ell(vec3(R(-.7)*t.xy,t.z),vec3(.32,.14,.2)),.12);float d=9.;vec3 o=vec3(.4,-.42,0);for(int i=1;i<=14;i++){float t=float(i)/14.;vec3 n=vec3(.42+.2*sin(t*PI*2.)*(1.-.3*t)+.06*t,-.42+1.16*t,0);d=smin(d,cap(p,o,n,.125-.02*t),.04);o=n;}
 b=smin(b,d,.12);b=smin(b,ell(p-vec3(.55,.74,0),vec3(.22,.17,.17)),.06);vec2 r=vec2(b*.8,COL(0));vec3 w=q-vec3(-.16,.16,.36);w.xy=R(-.3)*w.xy;r=U(r,vec2((ell(w,vec3(.5,.28,.2))+.025*cos(w.x*20.+w.y*8.))*.7,COL(10)));vec3 k=p-vec3(.84,.68,0);r=U(r,vec2(ell(k,vec3(.19,.08,.09)),COL(3)));return U(r,vec2(length(p-vec3(.62,.79,.14))-.05,INK));}
vec2 duck(vec3 p){float b=ell(p-vec3(-.1,-.42,0),vec3(.68,.44,.5));vec3 t=p-vec3(-.7,-.14,0);b=smin(b,ell(vec3(R(.7)*t.xy,t.z),vec3(.3,.15,.2)),.14);b=smin(b,length(p-vec3(.26,.32,0))-.42,.12);vec2 r=vec2(b*.85,MATT(1));vec3 w=p-vec3(-.2,-.38,.44);w.xy=R(.25)*w.xy;r=U(r,vec2(ell(w,vec3(.36,.2,.14)),COL(1)));r=U(r,vec2(ell(p-vec3(.74,.26,.08),vec3(.24,.09,.2)),COL(3)));return U(r,vec2(length(p-vec3(.42,.44,.36))-.065,INK));}

vec2 scene(vec3 p){
#if MODEL==150
 return plate(p);
#elif MODEL==151
 return cloche(p);
#elif MODEL==152
 return splat(p);
#elif MODEL==153
 return toyPlates(p);
#elif MODEL==154
 return macaron(p);
#elif MODEL==155
 return strawberry(p);
#elif MODEL==156
 return pineapple(p);
#elif MODEL==157
 return toffeeApple(p);
#elif MODEL==158
 return melon(p);
#elif MODEL==159
 return citrus(p);
#elif MODEL==160
 return grapes(p);
#elif MODEL==161
 return pear(p);
#elif MODEL==162
 return honey(p);
#elif MODEL==163
 return teapot(p);
#elif MODEL==164
 return milk(p);
#elif MODEL==165
 return shake(p);
#elif MODEL==166
 return birthday(p);
#elif MODEL==167
 return pie(p);
#elif MODEL==168
 return pancakes(p);
#elif MODEL==169
 return tubes(p);
#elif MODEL==170
 return eclair(p);
#elif MODEL==171
 return snail(p);
#elif MODEL==172
 return chocBar(p);
#elif MODEL==173
 return bunny(p);
#elif MODEL==174
 return zefir(p);
#elif MODEL==175
 return pudding(p);
#elif MODEL==176
 return varenyk(p);
#elif MODEL==177
 return mitten(p);
#elif MODEL==178
 return horse(p);
#elif MODEL==179
 return paska(p);
#elif MODEL==180
 return pysanka(p);
#elif MODEL==181
 return rooster(p);
#elif MODEL==182
 return nut(p);
#elif MODEL==183
 return cotton(p);
#elif MODEL==184
 return tree(p);
#elif MODEL==185
 return flake(p);
#elif MODEL==186
 return butterfly(p);
#elif MODEL==187
 return daisy(p);
#elif MODEL==188
 return mushroom(p);
#elif MODEL==189
 return cane(p);
#elif MODEL==190
 return worm(p);
#elif MODEL==191
 return popcorn(p);
#elif MODEL==192
 return hedgehog(p);
#elif MODEL==193
 return swan(p);
#elif MODEL==194
 return pumpkin(p);
#elif MODEL==195
 return duck(p);
#endif
}
void mats(float id,vec3 p,out vec3 c,out float ro,out float coat,out vec3 em){
 kitchenMats(id,p,c,ro,coat,em);float m=floor(id+.001);float l=length(p.xy);
 if(m>=100.){c=paint(int(m)-100);bool matt=fract(id)>.25;coat=matt?.12:.8;ro=matt?.6:.15;if(matt)c*=.93+.12*noise(p*18.);}
 if(m==PLATE){c=vec3(1.,.95,.89);coat=.6;ro=.2;
#if MODEL==150
  c=mix(c,vec3(.95,.83,.72),smoothstep(.8,.82,l)*smoothstep(.885,.865,l)*.8);c=mix(c,vec3(1.,.4,.52),smoothstep(.93,.94,l));
#elif MODEL==153
  vec2 a=(R(.1)*(p.xy-vec2(-.36,.2)))/.62,b=(R(-.08)*(p.xy-vec2(.32,-.2)))/.66;float k=p.z>.0?length(b):length(a);c=mix(c,vec3(1.,.4,.52),smoothstep(.86,.88,k));
#endif
 }
 if(m==LIDS){vec2 q=p.xy*4.2;q.x+=mod(floor(q.y),2.)*.5;vec2 f=fract(q)-.5;c=mix(vec3(1.,.94,.88),vec3(1.,.34,.46),smoothstep(.2,.225,length(f)));if(l>.86||l<.2)c=vec3(1.,.34,.46);coat=.8;ro=.16;}
 if(m==BERRYS){c=mix(vec3(.9,.02,.04),vec3(1.,.13,.05),smoothstep(.2,.6,p.y));coat=.8;ro=.16;float y=p.y*5.;float row=floor(y);float a=atan(p.x,p.z)*2.6+mod(row,2.)*.5;vec2 f=vec2(fract(a)-.5,fract(y)-.5);if(p.y<.5)c=mix(vec3(1.,.78,.25),c,smoothstep(.12,.17,length(f*vec2(1.4,.8))));}
 if(m==PINEA){vec3 q=p-vec3(0,-.36,0);float a=atan(q.x,q.z);float g=max(abs(fract(a*1.6+q.y*2.4)-.5),abs(fract(a*1.6-q.y*2.4)-.5));c=mix(vec3(1.,.66,.06),vec3(.6,.24,.02),smoothstep(.3,.5,g));coat=.4;ro=.3;}
 if(m==MELON){float k=length(p.xy-vec2(0,.86));c=mix(vec3(.95,.05,.1),vec3(1.,.2,.2),noise(p*9.)*.5);c=mix(c,vec3(.95,1.,.7),smoothstep(1.4,1.44,k));c=mix(c,vec3(.07,.4,.06),smoothstep(1.52,1.55,k));coat=.6;ro=.2;}
 if(m==CITRUS){float a=mod(atan(p.y,p.x)+PI/8.,PI/4.)-PI/8.;float w=min(.72-l,min(l*cos(a)-.1,(tan(PI/8.)*cos(a)-abs(sin(a)))*l-.03));c=mix(vec3(1.,.9,.66),vec3(1.,.4,.02),smoothstep(0.,.025,w));c=mix(c,vec3(1.,.36,.01),smoothstep(.82,.84,l));coat=.8;ro=.14;}
 if(m==PEARS){c=mix(vec3(.62,.78,.1),vec3(1.,.66,.12),smoothstep(-.3,.6,p.x*.7-p.y*.5));coat=.5;ro=.24;}
 if(m==DOTTY){vec3 q=p-vec3(-.04,-.16,0);vec2 g=vec2(atan(q.x,q.z)*2.4,q.y*4.);g.x+=mod(floor(g.y),2.)*.5;vec2 f=fract(g)-.5;c=q.x<.5?mix(vec3(1.,.95,.9),vec3(.84,.018,.05),smoothstep(.2,.23,length(f))):vec3(.84,.018,.05);coat=.8;ro=.14;}
 if(m==SNAIL){float a=atan(p.y,p.x)/(2.*PI);float s=fract(l/.27-a);c=mix(vec3(1.,.62,.26),vec3(.86,.42,.13),noise(p*6.));c=mix(c,vec3(.2,.05,.015),smoothstep(.32,.46,abs(s-.5))*smoothstep(.9,.84,l));coat=.3;ro=.35;}
 if(m==EGG){float a=atan(p.x,p.z)/(2.*PI)*10.;float z=abs(fract(a)-.5)*2.;float y=p.y+.1;c=vec3(.84,.018,.05);float k=abs(y)-.3;if(k<0.){c=vec3(.05,.01,.03);float t=abs(y-(z-.5)*.36);c=mix(vec3(1.,.72,.06),c,smoothstep(.075,.09,t));}
  if(abs(abs(y)-.32)<.035)c=vec3(1.,.95,.9);vec2 f=vec2(fract(a+.5)-.5,(abs(y)-.52)*4.);if(length(f)<.27)c=vec3(1.,.95,.9);if(y>.68)c=vec3(1.,.72,.06);coat=.8;ro=.14;}
 if(m==CLOUD){c=mix(vec3(1.,.42,.66),vec3(.36,.66,1.),smoothstep(-.35,.45,p.x*.8+p.y*.5-.1+.3*noise(p*3.)));coat=.0;ro=.9;}
 if(m==CANE){vec2 q=p.xy-vec2(-.04,.4);float s=q.y>0.?atan(q.y,q.x)*.38:(q.x>0.?q.y:3.1416*.38-q.y);float k=fract(s*2.5+p.z*.9);c=mix(vec3(1.,.95,.92),vec3(.86,.02,.06),smoothstep(.44,.48,k)*(1.-smoothstep(.94,.98,k)));coat=.9;ro=.12;}
 if(m==WORM){c=mix(vec3(.2,.7,.06),vec3(1.,.66,.04),smoothstep(-.6,-.1,p.x));c=mix(c,vec3(1.,.09,.08),smoothstep(.0,.55,p.x));coat=1.;ro=.1;}
 if(m==BUCKET){float a=atan(p.x,p.z)/(2.*PI)*9.;c=mix(vec3(1.,.95,.9),vec3(.86,.02,.06),smoothstep(.23,.26,abs(fract(a)-.5)));coat=.4;ro=.3;}
 if(m==STRAW){c=mix(vec3(1.,.95,.9),vec3(.05,.24,.82),step(.5,fract(p.y*5.+p.x*1.)));coat=.7;ro=.2;}
 if(m==TUBE){vec3 q=p;bool one=fract(id)<.05;q.xy=R(-.5)*q.xy;q-=vec3(one?-.1:.1,one?.25:-.25,0);float k=fract(q.x*2.4+atan(q.y,q.z)/(2.*PI));c=mix(vec3(1.,.68,.3),vec3(.6,.24,.06),smoothstep(.0,.08,k)*smoothstep(.3,.22,k));coat=.2;ro=.4;}
 if(m==PANC){float s=abs(fract((p.y+.56)/.22+.5)-.5);c=mix(vec3(1.,.74,.36),vec3(.74,.34,.08),smoothstep(.2,.42,s));if(p.y>.08)c=vec3(.8,.4,.1);ro=.6;coat=.1;}
}
