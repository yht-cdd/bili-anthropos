// Offline Three scene film backend. World coordinates are metres, Y is up.
#include <bits/stdc++.h>
#if __has_include(<embree4/rtcore.h>)
#include <embree4/rtcore.h>
#else
#include <embree3/rtcore.h>
#endif
#include <glm/glm.hpp>
#include <glm/gtc/constants.hpp>
#include <jpeglib.h>
#include <omp.h>
using namespace std;
using V=glm::vec3; using P=glm::vec2;
using glm::dot;using glm::length;using glm::normalize;using glm::cross;using glm::mix;using glm::reflect;
const float PI=3.14159265f;float sat(float x){return min(1.f,max(x,0.f));}float sq(float x){return x*x;}
float peak(V x){return max(x.r,max(x.g,x.b));}float lum(V x){return dot(x,V(.23,.68,.09));}
float fract(float x){return x-floorf(x);}float smooth(float x){x=sat(x);return x*x*(3-2*x);}
float randf(uint32_t x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return (x>>8)*5.9604645e-8f;}
inline istream& operator>>(istream &f,V& a){return f>>a.x>>a.y>>a.z;}
struct Tex{
 int w,h; vector<V> data;
 Tex(string file){FILE* fp=fopen(file.c_str(),"rb");if(!fp)throw runtime_error("missing "+file);jpeg_decompress_struct c={};jpeg_error_mgr e;c.err=jpeg_std_error(&e);jpeg_create_decompress(&c);jpeg_stdio_src(&c,fp);jpeg_read_header(&c,TRUE);c.out_color_space=JCS_RGB;jpeg_start_decompress(&c);w=c.output_width;h=c.output_height;data.resize(w*h);vector<unsigned char> line(w*3);JSAMPROW s=line.data();float lut[256];for(int i=0;i<256;i++)lut[i]=powf(i/255.f,2.2f);for(int y=h-1;y>=0;y--){jpeg_read_scanlines(&c,&s,1);for(int x=0;x<w;x++)data[y*w+x]=V(lut[s[3*x]],lut[s[3*x+1]],lut[s[3*x+2]]);}jpeg_finish_decompress(&c);jpeg_destroy_decompress(&c);fclose(fp);}
 V sample(P uv)const{float x=fract(uv.x)*w,y=fract(uv.y)*h;int i=min((int)x,w-1),j=min((int)y,h-1),ii=i+1==w?0:i+1,jj=j+1==h?0:j+1;return mix(mix(data[j*w+i],data[j*w+ii],x-i),mix(data[jj*w+i],data[jj*w+ii],x-i),y-j);}
};
struct M{V col;float rough,metal,em;int pass;float mirror;int mode=0;Tex* tex=nullptr;};
struct L{V p,c,size;float down;};
struct Cam{V p,d,r,u;float fov,focus,aperture,ev,t;};
struct Vert{V p,n;P uv;};struct Tri{float m;Vert a,b,c;};static_assert(sizeof(Tri)==100);
struct Grid{int off,w,h;};
vector<Tri> ts;vector<Grid> grid;vector<M> mats;vector<L> lights;vector<Cam> cams;vector<V> field;
RTCDevice dev; RTCScene scene;vector<int> ids[3];
struct Hit{int id;float d,u,v;};
inline Hit firstRay(V p,V d,int mask,float dist){
 RTCRayHit h;h.ray={p.x,p.y,p.z,.00025f,d.x,d.y,d.z,0,dist,(unsigned)mask,0,0};h.hit.geomID=RTC_INVALID_GEOMETRY_ID;
 #if RTC_VERSION_MAJOR>=4
 rtcIntersect1(scene,&h);
 #else
 RTCIntersectContext ctx;rtcInitIntersectContext(&ctx);rtcIntersect1(scene,&ctx,&h);
 #endif
 if(h.hit.geomID==RTC_INVALID_GEOMETRY_ID)return {-1,dist,0,0};return {ids[h.hit.geomID][h.hit.primID],h.ray.tfar,h.hit.u,h.hit.v};
}
inline Hit trace(V p,V d,int mask=7,float dist=300.f){
 float travel=0;
 for(int l=0;l<32;l++){
  Hit h=firstRay(p+travel*d,d,mask,dist-travel);if(h.id<0)return {-1,dist,0,0};h.d+=travel;
  const Tri &q=ts[h.id];const M&m=mats[(int)q.m];if(m.mode!=5)return h;
  P uv=q.a.uv*(1-h.u-h.v)+q.b.uv*h.u+q.c.uv*h.v;
  if(m.tex->sample(uv).b<.155f)return h;
  travel=h.d+.0012f;if(travel>=dist)break;
 }
 return {-1,dist,0,0};
}
inline bool visible(V p,V delta){RTCRay r={p.x,p.y,p.z,.00012f,delta.x,delta.y,delta.z,0,.9998f,1,0,0};
 #if RTC_VERSION_MAJOR>=4
 rtcOccluded1(scene,&r);
 #else
 RTCIntersectContext ctx;rtcInitIntersectContext(&ctx);rtcOccluded1(scene,&ctx,&r);
 #endif
 return r.tfar>=0;}
inline V albedo(const M &m,V p,V n,P uv){if(!m.tex)return m.col;
 switch(m.mode){case 1:uv=P(p.x*.8f,p.z*.89f+p.y*.9f);break;case 2:uv=P(p.x,p.z)/3.2f;break;case 3:uv=abs(n.y)>.6f?P(p.x,p.z)*.44f:P(p.x+p.z,p.y)*.55f;break;case 4:uv=P(p.z,p.x+p.y)*.75f;break;default:uv=glm::clamp(uv,P(.0009),P(.9991));}
 V value=m.tex->sample(uv);if(m.mode==5)value=glm::min(value,V(.046,.058,.067));return m.col*value;
}
inline V lookup(int i,float u,float v){Grid g=grid[i];const V*f=field.data()+g.off;if(g.w==1&&g.h==1)return *f;float x=sat(u)*(g.w-1),y=sat(v)*(g.h-1);int a=(int)x,b=(int)y,A=min(a+1,g.w-1),B=min(b+1,g.h-1);return mix(mix(f[b*g.w+a],f[b*g.w+A],x-a),mix(f[B*g.w+a],f[B*g.w+A],x-a),y-b);}
inline V shadeBake(Hit h,V p){if(h.id<0)return V(.02,.043,.105);const Tri&q=ts[h.id];const M&m=mats[(int)q.m];float w=1-h.u-h.v;return albedo(m,p,q.a.n,q.a.uv*w+q.b.uv*h.u+q.c.uv*h.v)*(lookup(h.id,h.u,h.v)*(1-m.metal*.78f)+V(m.em));}
void load(){
 int total,nm,nl,nc;ifstream f("scene.txt");if(!(f>>total>>nm>>nl>>nc))throw runtime_error("scene.txt");mats.resize(nm);lights.resize(nl);cams.resize(nc);map<string,Tex*> textures;
 for(auto&m:mats){string mode,file;f>>m.col>>m.rough>>m.metal>>m.em>>m.pass>>m.mirror>>mode>>file;if(file!="-"){if(!textures.count(file))textures[file]=new Tex(file);m.tex=textures[file];}m.mode=mode=="wood"?1:mode=="floor"?2:mode=="wall"?3:mode=="woodZ"?4:mode=="crown"?5:0;}
 for(auto &l:lights)f>>l.p>>l.c>>l.size>>l.down;
 for(auto &c:cams)f>>c.p>>c.d>>c.r>>c.u>>c.fov>>c.focus>>c.aperture>>c.ev>>c.t;
 if(!f)throw runtime_error("scene parse error");ts.resize(total);ifstream bin("model.bin",ios::binary);bin.read((char*)ts.data(),total*100);if(!bin)throw runtime_error("model length");
 dev=rtcNewDevice(nullptr);scene=rtcNewScene(dev);grid.resize(total);int cells=0;
 for(int i=0;i<total;i++){
  Tri &q=ts[i];const M&m=mats[(int)q.m];auto a=q.a.p,b=q.b.p,c=q.c.p;float ab=length(a-b),bc=length(b-c),ca=length(c-a);
  if(ab>bc&&ab>ca)swap(q.a,q.c);else if(ca>bc)swap(q.a,q.b);
  if(length(cross(b-a,c-a))<1e-10f){grid[i]={0,1,1};continue;}
  ids[m.pass].push_back(i);V p=(a+b+c)/3.f;float step=(abs(p.z)>7||p.x< -8.4f||p.x>4.6f||p.y<-.3f)?.086f:((abs(p.z)>5.3f||p.y>2.85f)?.045f:.024f);
  if(abs(p.z)>15||p.x< -10||p.x>6)step=.29f;
  auto sz=[&](float l){return l<step*.85f||m.em>1||m.pass==2?1:min(740,1+(int)ceilf(l/step));};int w=sz(length(q.b.p-q.a.p)),h=sz(length(q.c.p-q.a.p));grid[i]={cells,w,h};cells+=w*h;
 }
 field.resize(cells);cerr<<"Triangles "<<total<<" light map samples "<<cells<<" lights "<<nl<<endl;
 for(int j=0;j<3;j++)if(ids[j].size()){
  auto g=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE);int n=ids[j].size();V* vs=(V*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,n*3);unsigned*is=(unsigned*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,n);
  for(int i=0;i<n;i++){auto&q=ts[ids[j][i]];vs[i*3]=q.a.p;vs[i*3+1]=q.b.p;vs[i*3+2]=q.c.p;for(int a=0;a<3;a++)is[i*3+a]=i*3+a;}
  rtcSetGeometryMask(g,1u<<j);rtcCommitGeometry(g);rtcAttachGeometryByID(scene,g,j);rtcReleaseGeometry(g);
 }rtcCommitScene(scene);
}
V ambient(V p,V n){float ext=smooth((-p.x-4.f)*2);return mix(V(.105,.119,.15),V(.045,.067,.128),ext)*(.81f+.19f*n.y);}
V direct(V p,V n,int samples){V a=ambient(p,n)*.38f;
 for(auto&l:lights){V v=l.p-p;float d2=dot(v,v)+.0016f;float f=dot(n,v);if(f<=0||d2>peak(l.c)*155.f+1.5f)continue;float r=1/sqrtf(d2);float e=f*r/(d2+.51f*dot(l.size,l.size));if(l.down)e*=.045f+.955f*sat(v.y*r);float energy=e*peak(l.c);if(energy<.0018f)continue;
  int count=energy<.023f?1:energy<.08f?min(3,samples):samples;float vis=0;for(int k=0;k<count;k++){
   V off=count==1?V(0):V((k+.5f)/count-.5f,fract(k*.4142f+.26f)-.5f,fract(k*.618034f+.5f)-.5f)*l.size;
   if(visible(p,v+off))vis+=1.f;}
  a+=l.c*(e*(vis/count));
 }return a;
}
V diffuse(V p,V n,int N,int seed,float &contact){contact=0;V t=normalize(cross(n,abs(n.y)<.82f?V(0,1,0):V(1,0,0))),b=cross(n,t);V sum(0);float ao=0;float phi=randf(seed)*6.2831853f;
 for(int k=0;k<N;k++){
  float a=(k+.5f)/N,l=sqrtf(a);V d=n*sqrtf(1-a)+(t*cosf(phi)+b*sinf(phi))*l;phi+=2.39996323f;
  auto h=trace(p,d,1,10);contact+=.95f/(N*(1.f+17.f*h.d));V incoming=shadeBake(h,p+d*h.d);sum+=incoming/(1.f+.28f*lum(incoming));ao+=.22f+.78f*(h.d/(h.d+.29f));
 }return (sum*.84f+ambient(p,n)*(ao*1.24f))/float(N);}
void bake(int quality){
 for(int pass=0;pass<3;pass++){
 double start=omp_get_wtime();vector<V> next(field.size());vector<float> close(field.size());
 #pragma omp parallel for schedule(dynamic,16)
 for(int i=0;i<(int)ts.size();i++){
  auto&q=ts[i];const M&m=mats[(int)q.m];Grid g=grid[i];if(m.pass==2||m.em>1||length(cross(q.c.p-q.a.p,q.b.p-q.a.p))<1e-10f)continue;
  bool far=false;V av=(q.a.p+q.b.p+q.c.p)/3.f;if(av.x< -8.4||av.x>4.6||abs(av.z)>12)far=true;
  for(int y=0;y<g.h;y++)for(int x=0;x<g.w;x++){
   float u=g.w==1?(g.h==1?1.f/3:.5f*(1.f-y/float(g.h-1))):x/float(g.w-1),v=g.h==1?.5f*(1-u):y/float(g.h-1);
   if(u+v>1){float o=(u+v-1)*.5f;u-=o;v-=o;}
   u=.998f*u+.00067f;v=.998f*v+.00067f;float w=1-u-v;V n=normalize(q.a.n*w+q.b.n*u+q.c.n*v),p=q.a.p*w+q.b.p*u+q.c.p*v+n*.00048f;
   int idx=g.off+y*g.w+x;
   if(!pass)next[idx]=direct(p,n,far?2:quality?10:4);
   else{V bounce=diffuse(p,n,far?5:quality?(pass==1?32:24):10,idx+pass*2000031,close[idx]);next[idx]=bounce;}
  }
 }
 if(pass==0)field.swap(next);else{static vector<V> key=field;for(int k=0;k<(int)field.size();k++){if(pass==1)field[k]+=next[k];else field[k]=mix(field[k],key[k]+next[k],.59f)*(1.f-.55f*close[k]);}}
 cerr<<"bake pass "<<pass<<" in "<<omp_get_wtime()-start<<"s"<<endl;
 }ofstream out("light.bin",ios::binary);out.write((char*)field.data(),field.size()*sizeof(V));}
V sky(V d){float t=powf(sat(d.y*2.f),.61f);return mix(V(.046,.074,.171),V(.0021,.0084,.037),t)*(.92f+.08f*sinf(24*d.x+sin(61*d.y)));}
V secondary(V p,V d,int mask=3){Hit h=trace(p,d,mask);if(h.id<0)return sky(d);return shadeBake(h,p+d*h.d);}
struct Pixel{V color,gloss;float depth;};
Pixel filmRay(V eye,V d){Hit h=trace(eye,d);if(h.id<0)return {sky(d),V(0),h.d};const Tri &q=ts[h.id];const M&m=mats[(int)q.m];float w=1-h.u-h.v;V p=eye+h.d*d,n=normalize(q.a.n*w+q.b.n*h.u+q.c.n*h.v);if(dot(n,d)>0)n=-n;
 V r=reflect(d,n);float cosa=sat(-dot(n,d));float fres=powf(1.f-cosa,5.f);P uv=q.a.uv*w+q.b.uv*h.u+q.c.uv*h.v;V base=albedo(m,p,n,uv);V lit=lookup(h.id,h.u,h.v),g(0);V out=base*(lit*(1-.84f*m.metal)+V(m.em));
 if(m.pass==2){float f=.096f+.82f*fres;V a=secondary(p,d),b=secondary(p,r);return {mix(a*base,b,f)+V(.006,.01,.017),V(0),h.d};}
 if(m.em>1.0f||m.mode==5)return {out,g,h.d};
 V F=mix(V(.043f),base,m.metal);F=F+(1.f-F)*fres;
 if(m.mirror>0.f){V s=secondary(p+n*.00048f,r);V val=F*m.mirror;V refl=s*val;out*=1.f-val*.6f;if(m.rough>.195f){g=refl;}else out+=refl;}
 if(m.rough<.74f&&p.x> -9.5f&&abs(p.z)<14){
  float k=m.rough*m.rough;float a2=max(.004f,k*k);V spec(0);
  for(const L&l:lights){V v=l.p-p;float nl=dot(n,v);if(nl<=0)continue;float d2=dot(v,v)+.02f;if(d2>51.f)continue;
   float c=dot(v,r);if(c<0)continue;float dl=1.f/sqrtf(d2);float z=1-c*dl;float s=a2+.055f*dot(l.size,l.size)/d2;float a=s/(sq(s+z*.52f));float fall=l.down?sat(v.y*dl):1.f;
   spec+=l.c*(fall*.146f*a*nl*dl/(d2+.18f));
  }
  out+=F*spec*(glm::clamp(lit*1.9f,V(.09),V(1)))*(1-m.mirror*.38f)*(1-.69f*m.rough);
 }
 return {out,g,h.d};
}
int W,H;float fl;vector<float> zbuf;using Image=vector<V>;
Image blur(const Image& in,int radius,int count){Image a=in,b(in.size());int sz=radius*2+1;
 for(int n=0;n<count;n++){
 #pragma omp parallel for
 for(int j=0;j<H;j++){int o=j*W;V sum(0);for(int i=-radius;i<=radius;i++)sum+=a[o+max(i,0)];for(int i=0;i<W;i++){b[o+i]=sum/float(sz);sum+=a[o+min(W-1,i+radius+1)]-a[o+max(0,i-radius)];}}
 #pragma omp parallel for
 for(int i=0;i<W;i++){V sum(0);for(int j=-radius;j<=radius;j++)sum+=b[i+max(j,0)*W];for(int j=0;j<H;j++){a[i+j*W]=sum/float(sz);sum+=b[i+min(H-1,j+radius+1)*W]-b[i+max(0,j-radius)*W];}}
 }return a;}
void burst(Image& a,Cam cam,V center,float start,float size,V tint,int seed){float time=cam.t-start;if(time<-.46f||time>2.16f)return;
 auto dotp=[&](V world,V col,float radius){V delta=world-cam.p;float f=dot(delta,cam.d);if(f<1)return;P v=P(dot(delta,cam.r),-dot(delta,cam.u))*fl/f+P(W,H)*.5f;radius*=W/1920.f;float inv=1.f/max(.46f,radius*radius);if(v.x<0||v.x>=W||v.y<0||v.y>=H)return;int k=int(radius*2+1);for(int j=max(0,(int)v.y-k);j<min(H,(int)v.y+k+1);j++)for(int i=max(0,(int)v.x-k);i<min(W,(int)v.x+k+1);i++){int at=j*W+i;if(zbuf[at]<42)continue;float s=(sq(i+.5f-v.x)+sq(j+.5f-v.y))*inv;if(s<6)a[at]+=col*expf(-s);}};
 V gold(1,.42,.104);
 if(time<0){for(int l=0;l<40;l++)dotp(center+V(0,time*27-l*.086f,0),gold*(5.f*expf(-l*.115f)),.78f);return;}
 dotp(center,V(1,.66,.34)*(4.f*expf(-time*22)),9.f+time*5.f);
 for(int i=0;i<146;i++){
  int key=seed+i*17;float z=2*randf(key)-1,s=sqrtf(1-z*z),phi=randf(key+1)*PI*2;V path=V(z,s*sinf(phi),s*cosf(phi))*(size*(.45f+.69f*randf(key+2)));float span=1.22f+randf(key+3)*.84f;V color=randf(key+4)>.34?tint:V(1,.74,.32);
  for(int j=0;j<44;j++){
   float u=time-j*.010f;if(u<0||u>span)continue;float fall=1.0f-smooth((u-span*.43f)/(span*.57f));V pos=center+path*(1-expf(-2.25f*u))+V(0,-1.81f*u*u,-.48f*u);float twinkle=.7f+.3f*cosf(23.f*u+key);float e=(j<2?4.f:1.4f)*twinkle*expf(-.101f*j)*fall*(.45f+.75f*randf(key+j+7));dotp(pos,color*e,j<2?1.17f:.72f);
  }
 }
}
inline V sampleAt(const Image&im,float x,float y){x=min(float(W-1.001f),max(0.f,x));y=min(float(H-1.001f),max(0.f,y));int i=int(x),j=int(y),k=i+j*W;return mix(mix(im[k],im[k+1],x-i),mix(im[k+W],im[k+W+1],x-i),y-j);}
inline V curve(V x){x=glm::max(x,V(0));V y=x*(1.91f*x+.14f)/(x*(1.81f*x+.59f)+.134f);return glm::clamp(mix(y,V(lum(y)),.035f)+V(.0022,.0035,.006),V(.0),V(1));}
void save(const string&path,const vector<unsigned char>&rgb){FILE* fp=fopen(path.c_str(),"wb");if(!fp)throw runtime_error(path);jpeg_compress_struct c={};jpeg_error_mgr e;c.err=jpeg_std_error(&e);jpeg_create_compress(&c);jpeg_stdio_dest(&c,fp);c.image_width=W;c.image_height=H;c.input_components=3;c.in_color_space=JCS_RGB;jpeg_set_defaults(&c);jpeg_set_quality(&c,97,TRUE);for(int i=0;i<3;i++)c.comp_info[i].h_samp_factor=c.comp_info[i].v_samp_factor=1;jpeg_start_compress(&c,TRUE);for(int y=0;y<H;y++){JSAMPROW row=(JSAMPROW)&rgb[3*W*y];jpeg_write_scanlines(&c,&row,1);}jpeg_finish_compress(&c);jpeg_destroy_compress(&c);fclose(fp);}
void render(int frame,string path,int N){auto c=cams.at(frame);fl=H*.5f/tanf(c.fov*PI/360.f);Image beauty(W*H),g(W*H);zbuf.resize(W*H);const P samples[]={{.375,.125},{.625,.875},{.125,.625},{.875,.375}};
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
  int at=j*W+i;V rgb(0),spec(0);float depth=1e5;
  for(int k=0;k<N;k++){
   P pos=P(i-W*.5f,H*.5f-j)+(N==1?P(.5,.5):samples[k]);V d=normalize(c.d*fl+c.r*pos.x+c.u*(pos.y-1));Pixel pix=filmRay(c.p,d);rgb+=pix.color;spec+=pix.gloss;depth=min(depth,pix.depth);}
  beauty[at]=rgb/float(N);g[at]=spec/float(N);zbuf[at]=depth;
 }
 auto haze=blur(g,max(1,W/290),2);
 #pragma omp parallel for
 for(int i=0;i<W*H;i++)beauty[i]+=mix(g[i],haze[i],.865f);
 burst(beauty,c,V(-79,15,52),16.7f,8,V(1,.19,.074),830);burst(beauty,c,V(-78,20,22),19.52f,9,V(1,.13,.075),318);burst(beauty,c,V(-71,13,9),20.44f,7,V(1,.56,.19),2500);burst(beauty,c,V(-81,21,-11),21.94f,12,V(1,.22,.056),580);burst(beauty,c,V(-72,16,12),22.74f,10,V(1,.53,.19),1890);
 burst(beauty,c,V(-76,24,27),23.36f,7.7f,V(1,.29,.07),7190);
 // Lens circle, shutter travel and highlight glow are resolved in scene-linear space.
 Image lens(W*H),hi(W*H);Cam old=frame&&frame!=96?cams[frame-1]:c;float f0=H*.5f/tanf(old.fov*PI/360.f);
 #pragma omp parallel for schedule(dynamic,8)
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  int at=y*W+x;float z=zbuf[at];V dir=normalize(c.d*fl+c.r*(x+.5f-W*.5f)+c.u*(H*.5f-y-.5f));V v=c.p-old.p+dir*z;float depth=dot(v,c.d);float coc=min(26.f,fl*c.aperture*abs(1/max(.1f,depth)-1/c.focus));float proj=f0/dot(v,old.d);P motion=P(dot(v,old.r)*proj+W*.5f-x-.5f,-dot(v,old.u)*proj+H*.5f-y-.5f)*.39f;if(length(motion)>24)motion=normalize(motion)*24.f;
  V sum=beauty[at];float wt=1;
  if(coc>.65f||dot(motion,motion)>.6f){int cnt=coc>3?64:coc>1.05f?19:7;float ang=randf(at)*6.283185f;
   for(int i=0;i<cnt;i++){float r=coc*sqrtf((i+.5f)/cnt);ang+=2.39996323f;P xy=P(x,y)+P(cosf(ang),sinf(ang))*r+motion*(fract(i*.61803f+.25f)-.5f);float other=zbuf[clamp((int)(xy.y+.5f),0,H-1)*W+clamp((int)(xy.x+.5f),0,W-1)];if(coc>2&&other<z*.76f&&abs(other-c.focus)<abs(z-c.focus))continue;sum+=sampleAt(beauty,xy.x,xy.y);wt++;}
  }
  V a=glm::max(sum*(c.ev/wt),V(0));lens[at]=a;hi[at]=glm::min(a,V(20))*smooth((peak(a)-.8f)*.91f);
 }
 auto b1=blur(hi,max(1,W/310),2),b2=blur(hi,W/75,2),b3=blur(hi,W/25,2);vector<unsigned char> raw(W*H*3);
 #pragma omp parallel for
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
  int k=j*W+i;P st=P(i/float(W)-.5f,j/float(H)-.5f);float vign=1.f-.63f*dot(st,st);V a=lens[k]+b1[k]*.096f+b2[k]*.084f+b3[k]*.071f;V mapped=curve(a*vign*V(1.028f,1.f,.98f));float grain=(randf(k+frame*12979u)-.5f)*3.1f;
  for(int h=0;h<3;h++)raw[k*3+h]=clamp((int)(.5f+255*powf(mapped[h],.45455f)+grain),0,255);
 }save(path,raw);
}
int main(int argc,char**argv){double start=omp_get_wtime();load();if(string(argv[1])=="bake"){bake(atoi(argv[2]));return 0;}ifstream f("light.bin",ios::binary);f.read((char*)field.data(),field.size()*sizeof(V));if(!f)throw runtime_error("lighting length");W=atoi(argv[1]);H=W*9/16;double ready=omp_get_wtime();int count=0;size_t bytes=0;
 for(int k=3;k<argc;k++){int i=atoi(argv[k]);char name[128];snprintf(name,sizeof(name),"out/%05d.jpg",i);double t=omp_get_wtime();render(i,name,atoi(argv[2]));bytes+=filesystem::file_size(name);count++;cerr<<name<<" "<<omp_get_wtime()-t<<"s"<<endl;}
 double end=omp_get_wtime();ofstream o("out/timing.json");o<<"{\"loadSec\":"<<ready-start<<",\"renderSec\":"<<end-ready<<",\"totalSec\":"<<end-start<<",\"bytes\":"<<bytes<<",\"count\":"<<count<<"}";}
