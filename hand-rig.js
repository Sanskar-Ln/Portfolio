import * as T from './vendor/three.module.js';
import {mix,smooth,clamp} from './journey.js';
import {createPalmGeometry} from './hand-anatomy.js?v=29.1';

const V=(x,y,z)=>new T.Vector3(x,y,z);

// A continuous surface follows each finger's bend, avoiding separate capsule joints.
function surface(parent,points,radii,material,flatten=1,segments=36,sides=16){
  const geometry=new T.BufferGeometry(),positions=new Float32Array((segments+1)*(sides+1)*3),uv=[],indices=[];
  for(let i=0;i<=segments;i++)for(let k=0;k<=sides;k++){
    uv.push(k/sides,i/segments);
    if(i<segments&&k<sides){const q=i*(sides+1)+k;indices.push(q,q+1,q+sides+1,q+1,q+sides+2,q+sides+1);}
  }
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
  const mesh=new T.Mesh(geometry,material);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p))),center=V(),tangent=V(),side=V(),normal=V();
  function deform(next){
    if(next)next.forEach((p,i)=>curve.points[i].set(...p));
    curve.updateArcLengths();
    const frames=curve.computeFrenetFrames(segments,false);
    for(let i=0;i<=segments;i++){
      const u=i/segments,ri=u*(radii.length-1),j=Math.min(radii.length-2,Math.floor(ri)),r=mix(radii[j],radii[j+1],ri-j);
      curve.getPoint(u,center);curve.getTangent(u,tangent);
      side.copy(frames.normals[i]);normal.copy(frames.binormals[i]);
      for(let k=0;k<=sides;k++){
        const a=k/sides*Math.PI*2,c=Math.cos(a)*r,s=Math.sin(a)*r*flatten,q=(i*(sides+1)+k)*3;
        positions[q]=center.x+side.x*c+normal.x*s;positions[q+1]=center.y+side.y*c+normal.y*s;positions[q+2]=center.z+side.z*c+normal.z*s;
      }
    }
    geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
  }
  deform();return {mesh,deform};
}
function thread(parent,points,radius,material){
  const mesh=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),24,radius,5,false),material);
  mesh.castShadow=true;parent.add(mesh);return mesh;
}

export function createHandRig(rig,reflections,skinMap,grain){
  const hand=new T.Group();rig.add(hand);
  const skin=new T.MeshPhysicalMaterial({color:skinMap?'#b2c0ca':'#96715a',map:skinMap,roughness:.77,metalness:0,bumpMap:skinMap||grain,bumpScale:.0003,clearcoat:.06,clearcoatRoughness:.8,envMap:reflections,envMapIntensity:.18});
  const nail=new T.MeshPhysicalMaterial({color:'#a98d7d',roughness:.38,clearcoat:.18,clearcoatRoughness:.35,envMap:reflections,envMapIntensity:.25});
  const nailEdge=new T.MeshStandardMaterial({color:'#afa296',roughness:.6});
  const crease=new T.MeshStandardMaterial({color:'#775743',roughness:.92});
  const fabric=new T.MeshStandardMaterial({color:'#343d2e',roughness:1,bumpMap:grain,bumpScale:.004});
  const sphere=new T.SphereGeometry(1,32,24);
  function oval(parent,mat,pos,scale){const mesh=new T.Mesh(sphere,mat);mesh.position.set(...pos);mesh.scale.set(...scale);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;}
  const palm=new T.Mesh(createPalmGeometry(),skin);palm.castShadow=palm.receiveShadow=true;hand.add(palm);
  const fingers=[];
  for(let i=0;i<4;i++){
    const y=.194-i*.114,r=[.045,.048,.045,.038][i],length=[.33,.365,.344,.285][i];
    const start=[.765,y,-.025];
    const basePoints=[start,[.77,y,-.11],[.75,y,-.22],[.71,y,-.30],[.66,y,-length]];
    const form=surface(hand,basePoints,[r*.95,r,r*.97,r*.88,r*.86,r*.78,r*.72,r*.55,r*.03],skin,.93,32,20);
    const tip=new T.Group();hand.add(tip);
    oval(tip,nail,[0,0,0],[r*.69,r*.12,.036]);
    oval(tip,nailEdge,[0,.001,-.027],[r*.62,r*.125,.006]);
    const folds=[];
    for(let j=0;j<2;j++){
      const fold=new T.Group();hand.add(fold);
      for(let k=0;k<2;k++)thread(fold,[[-r*.65,0,k*.008],[0,.003,k*.008+.002],[r*.65,0,k*.008]],.0007,crease);
      folds.push(fold);
    }
    fingers.push({i,y,r,length,form,tip,folds});
  }
  // The thumb grows from the lower palm and lies along the camera's rear grip.
  const thumb=new T.Group();thumb.position.set(.776,-.087,.116);hand.add(thumb);
  surface(thumb,[[.012,-.012,-.012],[-.016,.049,.032],[-.066,.12,.083],[-.127,.16,.121],[-.184,.164,.123]],
    [.061,.060,.055,.049,.043,.038,.035,.025,.001],skin,.82,48,24);
  const thumbnail=oval(thumb,nail,[-.149,.169,.151],[.028,.019,.004]);thumbnail.rotation.z=.12;
  oval(thumb,nailEdge,[-.171,.167,.152],[.005,.016,.003]).rotation.z=.12;
  for(let i=0;i<2;i++)thread(thumb,[[-.081+i*.006,.135,.119],[-.088+i*.006,.143,.132],[-.095+i*.006,.138,.141]],.0005,crease);
  // Plain sleeve only; no thread, jewellery or bracelet.
  surface(hand,[[1.43,-1.02,.88],[1.64,-1.27,1.10],[2.20,-1.94,1.56]],[.176,.190,.22,.24],fabric,.95,28,24);
  let lastGrip=-1;
  function update(state){
    hand.visible=state.reach>0;
    hand.position.set((1-state.reach)*1.4,-(1-state.reach)*2.2,(1-state.reach)*1.3);
    hand.rotation.z=(1-state.reach)*-.28;
    if(state.grip===lastGrip)return;lastGrip=state.grip;
    for(const f of fingers){
      const g=smooth(clamp(state.grip*1.14-f.i*.035)),splay=(1-g)*(f.i-1.5)*.012;
      const points=[[.765,f.y,-.025],[mix(.79,.76,g),f.y+splay,-.115],[mix(.80,.69,g),f.y+splay,mix(-.23,-.22,g)],[mix(.78,.59,g),f.y+splay,mix(-f.length*.91,-.255,g)],[mix(.75,.52,g),f.y+splay,mix(-f.length,-.22,g)]];
      if(f.i===0){
        const shutter=[[.765,.194,-.025],[.75,.264,-.07],[.675,.31,-.13],[.585,.35,-.165],[.515,.385,-.16]];
        points.forEach((point,i)=>point.forEach((value,j)=>{point[j]=mix(value,shutter[i][j],g);}));
      }
      f.form.deform(points);
      f.tip.position.set(points[4][0]+.01,points[4][1]+f.r*.81,points[4][2]+.025);
      f.tip.rotation.y=mix(-.15,1.45,g);
      f.folds.forEach((fold,j)=>{const p=points[j+1];fold.position.set(p[0],p[1]+f.r*.92,p[2]);fold.rotation.y=mix(0,.55+j*.6,g);});
    }
    thumb.rotation.y=mix(-.24,0,state.grip);
    thumb.rotation.z=mix(-.08,0,state.grip);
  }
  return {update,hand};
}
