import * as T from './vendor/three.module.js';

// Blend the palm pads and wrist into one skin surface instead of overlapping tubes.
export function createPalmGeometry(){
  const forms=[
    [[.787,-.012,.024],[.106,.218,.104]],
    [[.816,-.104,.043],[.090,.150,.092]],
    [[.750,-.092,.103],[.076,.120,.078]],
    [[.835,-.236,.136],[.084,.098,.087]],
  ];
  const armA=new T.Vector3(.841,-.242,.136),armB=new T.Vector3(1.66,-1.30,1.13),delta=armB.clone().sub(armA),length2=delta.lengthSq();
  const blend=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
  function field(x,y,z){
    let d=10;
    for(const [c,r] of forms){
      const qx=(x-c[0])/r[0],qy=(y-c[1])/r[1],qz=(z-c[2])/r[2];
      const k0=Math.hypot(qx,qy,qz),k1=Math.hypot(qx/r[0],qy/r[1],qz/r[2]);
      const e=k1>1e-8?k0*(k0-1)/k1:-Math.min(...r);d=blend(d,e,.035);
    }
    const t=Math.max(0,Math.min(1,((x-armA.x)*delta.x+(y-armA.y)*delta.y+(z-armA.z)*delta.z)/length2));
    const radius=.086+.095*t;
    const arm=Math.hypot(x-armA.x-delta.x*t,y-armA.y-delta.y*t,z-armA.z-delta.z*t)-radius;
    return blend(d,arm,.045);
  }
  const min=[.59,-1.51,-.105],max=[1.87,.235,1.34],step=.022;
  const dims=max.map((v,i)=>Math.ceil((v-min[i])/step)),[nx,ny,nz]=dims;
  const index=(x,y,z)=>(z*(ny+1)+y)*(nx+1)+x;
  const samples=new Float32Array((nx+1)*(ny+1)*(nz+1));
  for(let z=0;z<=nz;z++)for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++)samples[index(x,y,z)]=field(min[0]+x*step,min[1]+y*step,min[2]+z*step);
  const corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
  const tetra=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]],positions=[],normals=[],uv=[];
  function normal(p){const e=.001;const n=[field(p[0]+e,p[1],p[2])-field(p[0]-e,p[1],p[2]),field(p[0],p[1]+e,p[2])-field(p[0],p[1]-e,p[2]),field(p[0],p[1],p[2]+e)-field(p[0],p[1],p[2]-e)],l=Math.hypot(...n)||1;return n.map(v=>v/l);}
  function triangle(a,b,c){
    const n=normal(a),ab=b.map((v,i)=>v-a[i]),ac=c.map((v,i)=>v-a[i]);
    const sign=(ab[1]*ac[2]-ab[2]*ac[1])*n[0]+(ab[2]*ac[0]-ab[0]*ac[2])*n[1]+(ab[0]*ac[1]-ab[1]*ac[0])*n[2];
    for(const p of sign<0?[a,c,b]:[a,b,c]){positions.push(...p);normals.push(...normal(p));uv.push((p[0]+p[2])*.9,p[1]*.9);}
  }
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const values=corners.map(c=>samples[index(x+c[0],y+c[1],z+c[2])]);
    if(values.every(v=>v>=0)||values.every(v=>v<0))continue;
    const pts=corners.map(c=>[min[0]+(x+c[0])*step,min[1]+(y+c[1])*step,min[2]+(z+c[2])*step]);
    const edge=(a,b)=>{const t=values[a]/(values[a]-values[b]);return pts[a].map((v,i)=>v+(pts[b][i]-v)*t);};
    for(const t of tetra){
      const inside=t.filter(i=>values[i]<0),outside=t.filter(i=>values[i]>=0);
      if(inside.length===1)triangle(...outside.map(i=>edge(inside[0],i)));
      else if(inside.length===3)triangle(...inside.map(i=>edge(outside[0],i)));
      else if(inside.length===2){const a=edge(inside[0],outside[0]),b=edge(inside[0],outside[1]),c=edge(inside[1],outside[0]),d=edge(inside[1],outside[1]);triangle(a,b,c);triangle(b,d,c);}
    }
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.computeBoundingSphere();return geometry;
}
