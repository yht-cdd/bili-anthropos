// Build with g++ -O3 -std=c++17 -fopenmp. Input is written by tools/check.mjs.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>
using namespace std;
struct Vec {
  float x,y,z;
  float operator[](int a)const{return a==0?x:a==1?y:z;}
  Vec operator+(Vec v)const{return {x+v.x,y+v.y,z+v.z};}
  Vec operator-(Vec v)const{return {x-v.x,y-v.y,z-v.z};}
  Vec operator*(float f)const{return {x*f,y*f,z*f};}
  float dot(Vec v)const{return x*v.x+y*v.y+z*v.z;}
  Vec cross(Vec v)const{return {y*v.z-z*v.y,z*v.x-x*v.z,x*v.y-y*v.x};}
  Vec unit()const{return *this*(1/sqrtf(max(1e-18f,dot(*this))));}
};
struct Tri{Vec a,e,f,c;};
struct Node{
  Vec lo{100,100,100},hi{-100,-100,-100};int start,end,l=-1,r=-1;
  void add(Vec v){lo={min(lo.x,v.x),min(lo.y,v.y),min(lo.z,v.z)};hi={max(hi.x,v.x),max(hi.y,v.y),max(hi.z,v.z)};}
};
vector<Tri> tris; vector<Node> bvh;
int build(int a,int b){
  int index=bvh.size();bvh.emplace_back();Node q;q.start=a;q.end=b;
  for(int i=a;i<b;i++){auto t=tris[i];q.add(t.a);q.add(t.a+t.e);q.add(t.a+t.f);}
  if(b-a>6){
    Vec s=q.hi-q.lo;int k=s.x>s.y?0:1;if(s.z>s[k])k=2;int mid=(a+b)/2;
    nth_element(tris.begin()+a,tris.begin()+mid,tris.begin()+b,[k](const Tri &x,const Tri &y){return x.c[k]<y.c[k];});
    q.l=build(a,mid);q.r=build(mid,b);
  }
  bvh[index]=q;return index;
}
float trace(Vec o,Vec d,float dist){
  Vec inv{1/d.x,1/d.y,1/d.z};int stack[96]={0},top=1;
  while(top){const Node &n=bvh[stack[--top]];
    float a=0,b=dist;
    for(int k=0;k<3;k++){
      float u=(n.lo[k]-o[k])*inv[k],v=(n.hi[k]-o[k])*inv[k];a=max(a,min(u,v));b=min(b,max(u,v));
    }
    if(a>b)continue;
    if(n.l>=0){stack[top++]=n.l;stack[top++]=n.r;continue;}
    for(int k=n.start;k<n.end;k++){
      const auto &t=tris[k];Vec p=d.cross(t.f);float det=t.e.dot(p);if(abs(det)<1e-10f)continue;
      Vec m=o-t.a;float u=m.dot(p)/det;if(u<0||u>1)continue;
      Vec q=m.cross(t.e);float v=d.dot(q)/det;if(v<0||u+v>1)continue;
      float h=t.f.dot(q)/det;if(h>.001f&&h<dist)dist=h;
    }
  }
  return dist;
}
int main(){
  vector<Vec> pts,normals;auto fp=fopen("geom.bin","rb");uint32_t hdr[3];
  if(!fp)return 1;
  while(fread(hdr,4,3,fp)==3){
    int n=hdr[0],m=hdr[1],base=pts.size();pts.resize(base+n);normals.resize(base+n);
    vector<unsigned> indices(m);
    if(fread(&pts[base],12,n,fp)!=n||fread(&normals[base],12,n,fp)!=n||fread(indices.data(),4,m,fp)!=m)return 2;
    if(hdr[2])for(int i=0;i<m;i+=3){
      Vec a=pts[base+indices[i]],b=pts[base+indices[i+1]],c=pts[base+indices[i+2]];
      tris.push_back({a,b-a,c-a,(a+b+c)*(1.f/3.f)});
    }
  }fclose(fp);build(0,tris.size());
  vector<unsigned char> output(pts.size()*2);
  const int N=48;
  #pragma omp parallel for schedule(dynamic,256)
  for(int i=0;i<(int)pts.size();i++){
    Vec n=normals[i].unit(),o=pts[i]+n*.004f;
    Vec t=n.cross(abs(n.x)>.61f?Vec{0,1,0}:Vec{1,0,0}).unit(),b=n.cross(t);
    float ao=0,light=0;
    for(int j=0;j<N;j++){
      float phi=2.3999632f*j+.37f,z=(j+.5f)/N;
      Vec d=n*sqrtf(1-z)+(t*cosf(phi)+b*sinf(phi))*sqrtf(z);
      float h=trace(o,d,12.f);
      ao+=1.f-expf(-h*4.6f);
      if(h>=11.99f && (d.y<.0001f||o.y+min(h,3.3f)*d.y<2.83f))light+=1.35f;
      else light+=.24f*(1.f-expf(-h*.77f));
    }
    output[2*i]=roundf(min(255.f,255*ao/N));output[2*i+1]=roundf(min(255.f,255*light/N));
  }
  auto out=fopen("assets/light.bin","wb");fwrite(output.data(),1,output.size(),out);fclose(out);
  printf("%zu vertices, %zu ray tests\n",pts.size(),pts.size()*N);
}
