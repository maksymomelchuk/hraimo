// --- sea battle, seen from above: one square of the sea is 1 wide ---
#define BLUEB 60.
#define WHIP 63.
#define STALK 64.
/* A boat along x with its bow on the right, half as long as `a`. */
float hull2(vec2 p,float a,float b){float n=b*1.7,t=clamp((p.x-a+n)/n,0.,1.2);float d=abs(p.y)-b*(1.-.97*t*t);d=smax(d,-(p.x+a),.22);return smax(d,p.x-a,.03)*.72;}
/* Piped cream: a round star that turns as it rises. */
float rosette(vec3 p,float r,float h){float l=length(p.xy),a=atan(p.y,p.x);float e=ell(p,vec3(r*.93,r*.93,h));float c=ell(p-vec3(0,0,h*.62),vec3(r*.5,r*.5,h*.72));e=smin(e,c,r*.16);return (e-.075*r*cos(a*8.+l/r*4.5)*smoothstep(.06,.4,l/r))*.62;}
vec2 cherry(vec3 p,float r){float d=length(p)-r+r*.16*exp(-26.*dot(p.xy,p.xy)/(r*r)*.3);vec2 k=vec2(d*.85,RED);float s=min(cap(p,vec3(0,0,r*.8),vec3(.35,.5,1.25)*r,r*.1),cap(p,vec3(.35,.5,1.25)*r,vec3(.95,1.05,1.35)*r,r*.1));return U(k,vec2(s,STALK));}
/* A tart shaped like a boat, a puff of cream in every square of it. */
vec2 tartBoat(vec3 p,float n){float a=n*.5-.07,b=n<1.5?.38:.41;float g=hull2(p.xy,a,b);float o=extr(g,p.z,.2,.1);float in_=extr(g+.1,p.z-.24,.17,.05);float h=smax(o,-in_,.04);h-=.012*cos((p.x+p.y*.0)*42.)*smoothstep(-.09,-.0,g);
 vec2 r=vec2(h*.7,CRUST);r=U(r,vec2(extr(g+.09,p.z-.06,.08,.03)*.8,PINK));float i=clamp(floor(p.x+n*.5),0.,n-1.);r=U(r,vec2(rosette(p-vec3(i-(n-1.)*.5-(i==n-1.?.07:0.),0,.12),n<1.5?.19:.23,.2),WHIP));return r;}
/* What a player knows after a cherry has landed: some piece of a boat. The same for every boat. */
vec2 biscuit(vec3 p){float a=atan(p.y,p.x);float o=extr(length(p.xy)-.36-.012*cos(a*18.),p.z,.12,.07);vec2 r=vec2(o*.8,CRUST);return U(r,vec2(rosette(p-vec3(0,0,.1),.27,.17),WHIP));}
/* Three rows: a boat of 4; of 3 and of 1; of 2, a piece, a cherry. The fourth stays empty. */
vec2 fleet(vec3 p){if(p.z>.7)return vec2(p.z-.55,0.);if(p.z<-.4)return vec2(9.,0.);if(uMood==1)p.xy=p.yx;
 /* Only the thing next to the ray is asked, and never further than a little into the next one. */
 float row=clamp(floor(2.-p.y),0.,3.);vec3 q=p-vec3(0,1.5-row,0);float near=max(.5-abs(q.y),0.),n=0.,mid=0.;
 if(row<.5)n=4.;else if(row<1.5){near=min(near,abs(p.x-1.));n=p.x<1.?3.:1.;mid=p.x<1.?-.5:1.5;}else if(row<2.5){near=min(near,min(abs(p.x),abs(p.x-1.)));if(p.x<0.){n=2.;mid=-1.;}}
 vec2 r=vec2(9.,0.);
 if(n>0.)r=tartBoat(q-vec3(mid,0,0),n);
 else if(uMood==0&&row<2.5){if(p.x<1.)r=biscuit(q-vec3(.5,0,0));else r=cherry(q-vec3(1.5,0,0)-vec3(-.05,-.07,.1),.21);}
 r.x=min(r.x,near+.06);return r;}
/* Jelly with small waves on it. */
vec2 jellySea(vec3 p){if(p.z>.5)return vec2(p.z-.2,0.);float w=.028*sin(p.x*7.+2.*sin(p.y*3.))+.022*sin(p.y*11.+1.5*sin(p.x*4.+1.))+.05*noise(p*vec3(3.,5.,0.));return vec2(box(p+vec3(0,0,w),vec3(1.4,1.4,.1),.02)*.8,BLUEB);}
vec2 scene(vec3 p){
#if MODEL==100
 return fleet(p);
#else
 return jellySea(p);
#endif
}
void mats(float id,vec3 p,out vec3 c,out float ro,out float coat,out vec3 em){
 kitchenMats(id,p,c,ro,coat,em);float m=floor(id+.001);
 if(m==BLUEB){c=mix(vec3(.035,.07,.6),vec3(.07,.15,.82),noise(p*2.5));coat=1.;ro=.12;}
 if(m==WHIP){c=vec3(1.,.93,.9);coat=.18;ro=.4;}
 if(m==STALK){c=vec3(.34,.42,.06);coat=.2;ro=.4;}
}
