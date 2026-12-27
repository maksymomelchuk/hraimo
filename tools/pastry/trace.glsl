#version 300 es
// A small path tracer. One light for every picture: a big soft lamp up on the left, warm pink room around it.
precision highp float;precision highp int;
#define MODEL __MODEL__
#define EVENING __EVENING__
//MODELS
uniform int uFrame;uniform vec4 uView;/* centre x,y, half size, pitch */uniform vec2 uRes;out vec4 o;
uint s;float rnd(){s=s*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;w=(w>>22u)^w;return float(w)/4294967296.;}
const vec3 L=vec3(-.46,.68,.57);
vec3 room(vec3 d){vec3 c=mix(vec3(.98,.62,.62)*.5,vec3(1.,.95,.94)*.78,smoothstep(-.7,.6,d.y));c+=vec3(1.,.74,.66)*1.3*smoothstep(.72,.95,dot(d,normalize(vec3(.9,.1,-.25))));if(EVENING==1){c=c*vec3(.82,.62,.56)+vec3(1.,.42,.14)*1.1*smoothstep(.5,.95,dot(d,normalize(vec3(.35,-.75,.5))));}
#if MODEL==120||MODEL==121||(MODEL>=125&&MODEL<=128)||MODEL==132||MODEL==133
 // Glass shows little but its surroundings: a tall window on the left, a narrow one on the right.
 vec2 w=normalize(d.xz+1e-4);c+=vec3(1.,.97,.94)*(4.2*smoothstep(-.9,-.86,w.x)*smoothstep(-.62,-.66,w.x)*step(0.,d.z)+2.2*smoothstep(.8,.83,w.x)*smoothstep(.93,.9,w.x))*smoothstep(-.5,-.3,d.y)*smoothstep(.75,.55,d.y);
#endif
 return c;}
const vec3 LC=EVENING==1?vec3(1.,.86,.66)*8.8:vec3(1.,.96,.9)*8.5;
vec3 lamp(vec3 d){return LC*smoothstep(.925,.935,dot(d,normalize(L)));}
float march(vec3 ro,vec3 rd,float mx){float t=0.;for(int i=0;i<220;i++){float d=scene(ro+rd*t).x;if(d<.0006)return t;t+=d;if(t>mx)break;}return -1.;}
vec3 nor(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*scene(p+e.xyy).x+e.yyx*scene(p+e.yyx).x+e.yxy*scene(p+e.yxy).x+e.xxx*scene(p+e.xxx).x);}
void basis(vec3 n,out vec3 a,out vec3 b){a=normalize(abs(n.x)>.7?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0)));b=cross(n,a);}
vec3 cosd(vec3 n){float u=rnd()*6.2831853,v=rnd();vec3 a,b;basis(n,a,b);return normalize(sqrt(v)*(cos(u)*a+sin(u)*b)+sqrt(1.-v)*n);}
void main(){
 s=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(uFrame)*26699u+1u;rnd();rnd();
 vec4 sum=vec4(0);
 for(int k=0;k<2;k++){
  vec2 uv=((gl_FragCoord.xy+vec2(rnd(),rnd())-.5)/uRes*2.-1.)*uView.z*vec2(uRes.x/uRes.y,1.)+uView.xy;
  float c=cos(uView.w),sn=sin(uView.w);vec3 ro=vec3(uv.x,uv.y*c+4.*sn,4.*c-uv.y*sn),rd=vec3(0,-sn,-c);
  vec3 thr=vec3(1),col=vec3(0);float al=0.;bool spec=true;
  for(int b=0;b<5;b++){
   float t=march(ro,rd,b==0?8.:4.);
   if(t<0.){if(b>0)col+=thr*(room(rd)*(spec?.6:1.)+(spec?lamp(rd):vec3(0)));break;}
   if(b==0)al=1.;
   vec3 p=ro+rd*t;vec3 n=nor(p);float id=scene(p).y;vec3 alb,em;float rg,coat;mats(id,p,alb,rg,coat,em);col+=thr*em;
   ro=p+n*.003;
   float f=(.045+.955*pow(1.-max(dot(n,-rd),0.),5.))*coat;
   if(rnd()<clamp(f*1.0+.12*step(.01,coat),0.,.9)){float pr=clamp(f+.12,0.,.9);thr*=f/pr;vec3 h=normalize(n+rg*rg*1.4*(cosd(n)-n*.5));rd=reflect(rd,h);if(dot(rd,n)<0.)rd=reflect(rd,n);spec=true;continue;}
   thr/=1.-clamp(f+.12*step(.01,coat),0.,.9);thr*=1.-f;
   thr*=mix(alb,sqrt(alb),.12);
   // the lamp, sampled directly
   vec3 a,bb;basis(normalize(L),a,bb);float u=rnd()*6.2831853,z=mix(.93,1.,rnd());float r=sqrt(1.-z*z);vec3 ld=normalize(L)*z+r*(cos(u)*a+sin(u)*bb);
   float nl=max(dot(n,ld)*.88+.12,0.);if(nl>0.&&march(ro,ld,4.)<0.)col+=thr*LC*nl*(1.-.93)*2.;
   rd=cosd(n);spec=false;
   if(b>1){float q=max(thr.x,max(thr.y,thr.z));if(rnd()>q)break;thr/=max(q,.05);}
  }
  sum+=vec4(min(col,vec3(12.))*al,al);
 }
 o=sum/2.;
}
