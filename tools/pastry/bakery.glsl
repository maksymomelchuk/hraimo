// --- «Солодкий бум!», the shop window: models 240 to 263. Baked things that stand on a shelf, seen a little from above ---
#define SHINE(k) (100.+float(k))
#define DULL(k) (100.5+float(k))
#define BAKED 80.
#define CRUMB 81.
#define COCOA 82.
#define PALE 83.
#define CAKEROLL 84.
#define CINNAMON 85.
#define CONE 86.
#define LAYERS 87.
/* 0 cream, 1 yellow, 2 orange, 3 red, 4 pink, 5 violet, 6 blue, 7 green, 8 teal, 9 caramel, 10 brown, 11 dark red, 12 peach, 13 chocolate */
vec3 tint(int k){return k==0?vec3(1.,.94,.88):k==1?vec3(1.,.63,.03):k==2?vec3(1.,.36,.03):k==3?vec3(.8,.015,.05):k==4?vec3(.97,.27,.46):k==5?vec3(.36,.12,.76):k==6?vec3(.05,.2,.7):k==7?vec3(.2,.55,.08):k==8?vec3(.1,.6,.56):k==9?vec3(.9,.5,.16):k==10?vec3(.6,.27,.09):k==11?vec3(.45,.01,.12):k==12?vec3(1.,.7,.42):vec3(.15,.035,.025);}

/* Small things strewn over what is below them. */
vec2 crumbs(vec3 p,float top,float wide,int n){vec2 r=vec2(9.,0);for(int i=0;i<n;i++){float t=float(i)*2.4,m=wide*sqrt((float(i)+.5)/float(n));vec3 c=vec3(cos(t)*m,top,sin(t)*m);vec3 w=vec3(cos(t*3.1),0.,sin(t*3.1))*.05;r=U(r,vec2(cap(p,c-w,c+w,.03),SHINE(i%5==0?3:i%5==1?6:i%5==2?1:i%5==3?7:4)));}return r;}
/* A swirl of cream that narrows towards the top. */
float swirl(vec3 p,float w,float h){float y=clamp(p.y/h,0.,1.),a=atan(p.x,p.z);float r=w*(1.-.86*pow(y,1.15));r*=1.+.09*sin(a*5.+y*9.);r+=.05*sin(y*h*17.+a);return max(length(p.xz)-r,max(-p.y-.05,p.y-h))*.55;}
vec2 berry(vec3 p,float s){vec2 r=vec2(length(p)-s,SHINE(3));return U(r,vec2(cap(p,vec3(0,s*.8,0),vec3(s*.4,s*1.9,0),.025),SHINE(7)));}

vec2 eclair(vec3 p){vec3 q=p;q.xy=R(-.2)*q.xy;q.x*=.98;float b=cap(q,vec3(-.62,-.1,0),vec3(.62,-.1,0),.36);vec2 r=vec2(b,BAKED);float c=cap(q,vec3(-.6,-.05,.0),vec3(.6,-.05,.0),.37);float e=.06*sin(q.x*9.)+.03*sin(q.x*17.+2.);r=U(r,vec2(smax(c,-(q.y-.02-e),.05),SHINE(13)));
 float z=.12*sin(q.x*13.);r=U(r,vec2(max(length(vec2(q.z-z-.1,q.y-.29))-.05,abs(q.x)-.62)*.5,SHINE(4)));return r;}
vec2 berryTart(vec3 p){vec3 q=p-vec3(0,-.3,0);float a=atan(q.x,q.z);float w=.74+.22*q.y;float d=smax(length(q.xz)-w-.03*cos(a*18.),abs(q.y)-.26,.08);vec2 r=vec2(d*.7,BAKED);r=U(r,vec2(cyl(q-vec3(0,.22,0),.7,.08,.05),SHINE(0)));
 for(int i=0;i<9;i++){float t=float(i)*PI/4.+.2;vec3 c=i==8?vec3(0,.52,0):vec3(cos(t)*.46,.4,sin(t)*.46);int k=i%2;float s=i==8?.22:.18;r=U(r,vec2(length(q-c)-s+(k==1?.012*sin(q.x*40.)*sin(q.y*40.)*sin(q.z*40.):0.),i==8?SHINE(3):k==0?SHINE(3):SHINE(6)));}return U(r,vec2(ell(q-vec3(.17,.76,.05),vec3(.16,.04,.09)),SHINE(7)));}
vec2 macarons(vec3 p){vec2 r=vec2(9.,0);for(int i=0;i<3;i++){vec3 q=p-vec3(i==1?.07:i==2?-.05:0.,-.6+.58*float(i),0);q.xy=R(i==1?.06:i==2?-.1:0.)*q.xy;int k=i==0?7:i==1?1:4;float t=smax(ell(q-vec3(0,.08,0),vec3(.62,.24,.62)),-(q.y-.08),.03),b=smax(ell(q-vec3(0,-.08,0),vec3(.62,.24,.62)),q.y+.08,.03);r=U(r,vec2(min(t,b)*.85,SHINE(k)));float f=tor(q-vec3(0,.1,0),.57,.05);f=min(f,tor(q+vec3(0,.1,0),.57,.05));r=U(r,vec2(f-.015*noise(q*20.),SHINE(k)));r=U(r,vec2(cyl(q,.53,.07,.05),SHINE(0)));}return r;}
vec2 cinnamonRoll(vec3 p){vec3 q=p-vec3(0,-.22,0);float l=length(q.xz),a=atan(q.x,q.z);float s=abs(fract(l/.25+a/(2.*PI))-.5);float d=cyl(q,.84,.34,.2)+.09*smoothstep(.2,.02,.5-s)*step(.0,q.y);vec2 r=vec2(d*.6,CINNAMON);
 float g=cyl(q-vec3(0,.3,0),.66,.12,.1);float w=9.;for(int i=0;i<4;i++){float x=-.45+.3*float(i);w=min(w,abs(q.x-x-.05*sin(q.z*7.+float(i)))-.05);}w=max(w,l-.72);r=U(r,vec2(smax(cyl(q-vec3(0,.34,0),.8,.07,.05),w,.04)*.6,SHINE(0)));return r;}
vec2 muffin(vec3 p){vec3 q=p-vec3(0,-.42,0);float a=atan(q.x,q.z);vec2 r=vec2((smax(length(q.xz)-.54-.14*q.y-.022*cos(a*22.),abs(q.y)-.4,.04))*.7,SHINE(8));float t=ell(q-vec3(0,.52,0),vec3(.82,.5,.8));t=smax(t,-(q.y-.33),.08)-.03*noise(q*6.);r=U(r,vec2(t*.8,BAKED));
 for(int i=0;i<9;i++){float u=float(i)*2.4,m=.12+.62*sqrt(float(i)/9.);vec3 c=vec3(cos(u)*m,0,sin(u)*m);c.y=.5+.5*sqrt(max(0.,1.-m*m/.68));r=U(r,vec2(length(q-c)-.105,SHINE(6)));}return r;}
vec2 rollCake(vec3 p){vec3 q=p-vec3(0,-.1,0);q.xz=R(.45)*q.xz;float l=length(q.xy);vec2 r=vec2(extr(l-.72,q.z,.5,.06),CAKEROLL);float c=extr(l-.76,q.z+.03,.47,.05);float a=atan(q.x,q.y);r=U(r,vec2(smax(c,-(q.y-.15-.1*sin(q.z*9.+q.x*3.)),.04)*.8,SHINE(13)));
 for(int i=0;i<3;i++)r=U(r,berry(q-vec3(0,.88,-.3+.32*float(i)),.13));return r;}
vec2 pancakes(vec3 p){vec2 r=vec2(9.,0);for(int i=0;i<5;i++){float o=float(i);vec3 q=p-vec3(.05*sin(o*2.3),-.66+.23*o,.04*cos(o*3.1));r=U(r,vec2(cyl(q,.8-.02*o,.115,.1),BAKED+.3));}
 vec3 q=p-vec3(0,.42,0);float a=atan(q.x,q.z),l=length(q.xz);float s=smax(cyl(q,.66,.05,.045),l-.5-.1*sin(a*5.),.05);for(int i=0;i<5;i++){float t=float(i)*1.257+.3;vec3 d=vec3(sin(t)*.76,0,cos(t)*.76);s=smin(s,cap(q,vec3(d.x*.6,.02,d.z*.6),vec3(d.x,-.02,d.z),.07),.06);s=smin(s,cap(q,d,d*1.05-vec3(0,.2+.13*float(i%3),0),.07),.05);}r=U(r,vec2(s*.8,SHINE(10)));return U(r,vec2(box(q-vec3(.02,.13,0),vec3(.2,.09,.2),.05),SHINE(1)));}
vec2 profiteroles(vec3 p){vec2 r=vec2(9.,0);for(int i=0;i<10;i++){float t;vec3 c;if(i<6){t=float(i)*PI/3.+.2;c=vec3(cos(t)*.5,-.6,sin(t)*.5);}else if(i<9){t=float(i-6)*2.094+.5;c=vec3(cos(t)*.29,-.1,sin(t)*.29);}else c=vec3(0,.38,0);vec3 q=p-c;float b=length(q*vec3(1.,1.12,1.))-.33;r=U(r,vec2(b*.85-.01*noise(q*9.),BAKED));float a=atan(q.x,q.z);r=U(r,vec2(smax(length(q*vec3(1.,1.12,1.))-.35,-(q.y-.1-.05*sin(a*4.+float(i))),.04)*.8,SHINE(13)));}return U(r,berry(p-vec3(0,.76,0),.12));}
vec2 meringue(vec3 p){vec2 r=vec2(swirl(p-vec3(0,-.78,0),.86,1.6),SHINE(0));vec3 q=p-vec3(0,-.78,0);r=U(r,vec2(cyl(q,.84,.07,.06),BAKED));for(int i=0;i<8;i++){float t=float(i)*2.4,y=.25+.13*float(i);float m=.86*(1.-.86*pow(y/1.6,1.15))+.02;r=U(r,vec2(length(q-vec3(sin(t)*m,y,cos(t)*m))-.055,SHINE(i%3==0?4:i%3==1?1:8)));}return r;}
vec2 bundt(vec3 p){vec3 q=p-vec3(0,-.24,0);float a=atan(q.x,q.z),l=length(q.xz);float k=.07*cos(a*10.+q.y*2.);float d=length(vec2(l-.52,q.y*.82))-.42-k*smoothstep(.1,.5,l);d=smax(d,-(q.y+.38),.05);vec2 r=vec2(d*.65,BAKED+.35);float g=length(vec2(l-.52,q.y*.82))-.455-k*.8;float e=.12+.13*sin(a*5.)+.06*sin(a*9.+1.);r=U(r,vec2(smax(g,-(q.y-e),.05)*.6,SHINE(4)));return U(r,crumbs(q,.56,.0,1));}
vec2 paska(vec3 p){vec3 q=p-vec3(0,-.34,0);vec2 r=vec2(cyl(q,.6,.6,.1),BAKED+.3);float a=atan(q.x,q.z);float t=ell(q-vec3(0,.62,0),vec3(.74,.42,.74));r=U(r,vec2(t,BAKED+.3));float g=ell(q-vec3(0,.64,0),vec3(.77,.45,.77));r=U(r,vec2(smax(g,-(q.y-.62-.14*sin(a*5.)-.05*sin(a*8.+1.)),.06)*.75,SHINE(0)));
 for(int i=0;i<16;i++){float u=float(i)*2.4,m=.62*sqrt((float(i)+.5)/16.);vec3 c=vec3(cos(u)*m,0,sin(u)*m);c.y=.65+.45*sqrt(max(0.,1.-m*m/.6));vec3 w=vec3(cos(u*3.),0,sin(u*3.))*.045;r=U(r,vec2(cap(q,c-w,c+w,.034),SHINE(i%4==0?3:i%4==1?6:i%4==2?1:7)));}return r;}
vec2 creamHorn(vec3 p){vec3 q=p;q.xy=R(-.3)*q.xy;q.y+=.12;float y=(q.y+.95)/1.35;float w=.05+.5*clamp(y,0.,1.);float d=smax(length(q.xz)-w-.035*abs(sin(q.y*8.+atan(q.x,q.z)*.5)),max(-q.y-.95,q.y-.4),.05);vec2 r=vec2(d*.65,CONE);vec3 e=q-vec3(0,.42,0);float w2=ell(e,vec3(.52,.2,.52));w2=smin(w2,ell(e-vec3(0,.22,0),vec3(.4,.18,.4)),.03);w2=smin(w2,ell(e-vec3(0,.42,0),vec3(.27,.16,.27)),.03);w2=smin(w2,ell(e-vec3(.02,.6,0),vec3(.13,.15,.13)),.04);r=U(r,vec2(w2*.8,SHINE(0)));for(int i=0;i<6;i++){float t=float(i)*2.4;float h=.1+.07*float(i);r=U(r,vec2(length(q-vec3(sin(t)*(.54-.62*h),.42+h,cos(t)*(.54-.62*h)))-.05,SHINE(i%2==0?3:6)));}return r;}
vec2 birthdayCake(vec3 p){vec3 q=p-vec3(0,-.52,0);float a=atan(q.x,q.z);vec2 r=vec2(cyl(q,.82,.32,.08),SHINE(12));r=U(r,vec2(smax(cyl(q-vec3(0,.05,0),.86,.32,.12),-(q.y-.08-.1*sin(a*8.)),.06)*.75,SHINE(4)));vec3 u=q-vec3(0,.6,0);r=U(r,vec2(cyl(u,.5,.28,.07),SHINE(0)));r=U(r,vec2(smax(cyl(u-vec3(0,.04,0),.54,.28,.1),-(u.y-.06-.08*sin(a*6.)),.05)*.75,SHINE(8)));
 for(int i=0;i<3;i++){vec3 c=vec3(-.24+.24*float(i),.32,i==1?.14:-.06);r=U(r,vec2(cyl(u-c-vec3(0,.16,0),.045,.17,.02),SHINE(i==1?1:3)));r=U(r,vec2(ell(u-c-vec3(0,.42,0),vec3(.05,.09,.05)),GLOW));}for(int i=0;i<12;i++){float t=float(i)*PI/6.;r=U(r,vec2(length(q-vec3(sin(t)*.68,.37,cos(t)*.68))-.075,SHINE(i%2==0?0:3)));}return r;}
vec2 kalach(vec3 p){vec3 q=p.xzy-vec3(0,0,0);float a=atan(p.y,p.x),l=length(p.xy);float d=9.;for(int k=0;k<3;k++){float t=a*5.+float(k)*2.0944;vec2 c=vec2(.6+.15*cos(t),.13*sin(t));d=smin(d,length(vec2(l-c.x,p.z-c.y))-.175,.02);}vec2 r=vec2(d*.6,BAKED+.35);for(int i=0;i<26;i++){float t=float(i)*2.4*1.7,m=.6+.16*sin(float(i)*4.1);r=U(r,vec2(ell(p-vec3(cos(t)*m,sin(t)*m,.29),vec3(.03,.045,.03)),i%2==0?SHINE(0):SHINE(13)));}return r;}
vec2 madeleine(vec3 p){vec2 q=p.xy-vec2(0,-.62);float l=length(q),a=atan(q.x,q.y);float o=l-1.42*(1.-.32*a*a)-.03*cos(a*18.);o=smax(o,abs(a)-1.,.2);float h=.3*smoothstep(0.,1.,l)*(1.-.5*smoothstep(.9,1.5,l));float z=p.z-h-.05*cos(a*14.)*smoothstep(.1,.6,l);float d=smax(o*.6,abs(z)-.17,.16);vec2 r=vec2(d*.55,BAKED+.15);vec2 e=vec2(d*.55-.022,SHINE(13));e.x=max(e.x,(p.y-(-.12+.07*sin(p.x*8.)))*.7);return U(r,e);}
vec2 linzer(vec3 p){float a=atan(p.y,p.x),l=length(p.xy);float g=l-.9-.045*cos(a*14.);vec2 r=vec2(extr(g,p.z+.16,.1,.06)*.8,BAKED);r=U(r,vec2(extr(l-.8,p.z,.09,.04),SHINE(3)));float h=heart2((p.xy-vec2(0,-.42))/.62)*.62;float t=smax(extr(g,p.z-.16,.1,.06),-h,.04);r=U(r,vec2(t*.75,PALE));return r;}
vec2 brownie(vec3 p){vec3 q=p-vec3(0,-.25,0);q.xz=R(.6)*q.xz;vec2 r=vec2(box(q,vec3(.64,.38,.64),.08)-.02*noise(q*8.),CRUMB+.5);r=U(r,vec2((box(q-vec3(0,.4,0),vec3(.66,.1,.66),.08)-.03*sin(q.x*6.)*sin(q.z*5.))*.8,COCOA));for(int i=0;i<5;i++){float t=float(i)*2.4+.4,m=i==0?.0:.42;vec3 c=q-vec3(cos(t)*m,.55,sin(t)*m);c.xz=R(t)*c.xz;r=U(r,vec2(ell(c,vec3(.19,.09,.11))-.015*sin(c.x*30.),SHINE(9)));}
 return r;}
/* Two hearts, a star and a moon stand: they are the biscuits of the kitchen on their edge. */
vec2 scene(vec3 p){
#if MODEL==240
 return cupcake(p);
#elif MODEL==241
 return pretzel(p);
#elif MODEL==242
 return eclair(p);
#elif MODEL==243
 return heartCookie(p);
#elif MODEL==244
 return berryTart(p);
#elif MODEL==245
 return macarons(p);
#elif MODEL==246
 return cinnamonRoll(p);
#elif MODEL==247
 return house(p);
#elif MODEL==248
 return muffin(p);
#elif MODEL==249
 return cakeSlice(p);
#elif MODEL==250
 return rollCake(p);
#elif MODEL==251
 return starCookie(p);
#elif MODEL==252
 return pancakes(p);
#elif MODEL==253
 return profiteroles(p);
#elif MODEL==254
 return meringue(p);
#elif MODEL==255
 return bundt(p);
#elif MODEL==256
 return paska(p);
#elif MODEL==257
 return moonCookie(p);
#elif MODEL==258
 return creamHorn(p);
#elif MODEL==259
 return birthdayCake(p);
#elif MODEL==260
 return kalach(p);
#elif MODEL==261
 return madeleine(p);
#elif MODEL==262
 return linzer(p);
#else
 return brownie(p);
#endif
}
void mats(float id,vec3 p,out vec3 c,out float ro,out float coat,out vec3 em){
 kitchenMats(id,p,c,ro,coat,em);
 if(id>=100.){int k=int(floor(id-100.+.001));bool dull=fract(id)>.4;c=tint(k);coat=dull?.12:.85;ro=dull?.5:.14;return;}
 float m=floor(id+.001);
 if(m==BAKED){float k=fract(id);c=mix(vec3(.95,.62,.27),vec3(.7,.3,.08),clamp(k*1.6+.5*noise(p*4.)-.1+.25*smoothstep(.2,.9,p.y),0.,1.));coat=.3;ro=.35;}
 if(m==CRUMB){c=mix(vec3(.24,.085,.04),vec3(.13,.04,.02),noise(p*14.));coat=.1;ro=.6;}
 if(m==COCOA){c=vec3(.21,.065,.035);coat=.7;ro=.16;}
 if(m==PALE){c=mix(vec3(1.,.86,.66),vec3(1.,.96,.92),smoothstep(.35,.65,noise(p*13.)));coat=.1;ro=.6;}
 if(m==CAKEROLL){vec3 q=p-vec3(0,-.1,0);q.xz=R(.45)*q.xz;float s=fract(length(q.xy)/.24-atan(q.x,q.y)/(2.*PI));c=s<.34?vec3(1.,.9,.86):vec3(.95,.55,.2)*(.85+.3*noise(q*12.));coat=.15;ro=.5;}
 if(m==CINNAMON){vec3 q=p-vec3(0,-.22,0);float s=fract(length(q.xz)/.25+atan(q.x,q.z)/(2.*PI));c=mix(vec3(.93,.58,.24),vec3(.34,.12,.04),smoothstep(.16,.05,min(s,1.-s))*step(-.1,q.y));coat=.35;ro=.35;}
 if(m==CONE){c=mix(vec3(.93,.58,.22),vec3(.62,.27,.07),.5+.5*sin(p.y*9.+p.x*7.));coat=.3;ro=.4;}
}
