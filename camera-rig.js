import * as T from './vendor/three.module.js';
import { mix } from './journey.js';
import { createHandRig } from './hand-rig.js?v=29.1';

function roundedShape(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function rounded(parent, w, h, d, r, mat, x = 0, y = 0, z = 0) {
  const bevel = Math.min(r * .45, d * .2);
  const g = new T.ExtrudeGeometry(roundedShape(w - bevel * 2, h - bevel * 2, r), {
    depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, steps: 1, curveSegments: 8
  });
  g.translate(0, 0, -d / 2 + bevel);
  const m = new T.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function cylinder(parent, radius, depth, mat, x, y, z, rear = false) {
  const m = new T.Mesh(new T.CylinderGeometry(radius, radius, depth, 48), mat);
  m.position.set(x, y, z); if (rear) m.rotation.x = Math.PI / 2;
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function grainTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d'), data = ctx.createImageData(256, 256);
  let seed = 32;
  for (let i = 0; i < data.data.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const n = 90 + seed / 4294967296 * 100;
    data.data[i] = data.data[i + 1] = data.data[i + 2] = n; data.data[i + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  const tex = new T.CanvasTexture(c); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(3, 3); return tex;
}
function lettering(parent, text, w, h, x, y, z, color = '#b9c0bf', size = 44) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const ctx = c.getContext('2d'); ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${size}px Arial`;
  ctx.fillText(text, 256, 64);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  mesh.position.set(x, y, z); parent.add(mesh); return mesh;
}

export function createCameraRig(scene, reflections, floatTargets, skinMap) {
  const rig = new T.Group(); scene.add(rig);
  const grain = grainTexture();
  const shell = new T.MeshStandardMaterial({ color: '#454b4b', roughness: .48, metalness: .24, bumpMap: grain, bumpScale: .002, envMap:reflections, envMapIntensity:.5 });
  const gripMat = new T.MeshStandardMaterial({ color: '#343b39', roughness: .87, bumpMap: grain, bumpScale: .009, envMap:reflections, envMapIntensity:.3 });
  const rubber = new T.MeshStandardMaterial({ color: '#252a2b', roughness: .94, bumpMap:grain, bumpScale:.002 });
  const metal = new T.MeshStandardMaterial({ color: '#777e7f', metalness: .8, roughness: .32, envMap:reflections, envMapIntensity:.65 });
  const darkMetal = new T.MeshStandardMaterial({ color: '#363d3e', metalness: .7, roughness: .38, envMap:reflections, envMapIntensity:.5 });
  const red = new T.MeshStandardMaterial({ color: '#9d4030', roughness: .62 });
  rounded(rig, 1.12, .69, .36, .10, shell);
  rounded(rig, .30, .74, .48, .10, gripMat, .48, -.015, -.055);
  rounded(rig, .35, .18, .34, .055, shell, -.07, .375, -.035);
  rounded(rig, .93, .12, .37, .035, shell, -.04, .29, -.01);
  rounded(rig, .21, .41, .035, .055, gripMat, .414, -.03, .195);
  rounded(rig, .11, .22, .04, .035, gripMat, -.48, -.07, .195);

  // Lens barrel, machined rings, ribbed focus ring and coated front glass.
  cylinder(rig, .295, .08, metal, -.07, -.015, -.21, true);
  cylinder(rig, .292, .49, darkMetal, -.07, -.015, -.47, true);
  cylinder(rig, .298, .20, gripMat, -.07, -.015, -.42, true);
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * Math.PI * 2;
    const rib = new T.Mesh(new T.BoxGeometry(.012, .009, .18), rubber);
    rib.position.set(-.07 + Math.cos(a) * .298, -.015 + Math.sin(a) * .298, -.42); rib.rotation.z = a; rig.add(rib);
  }
  for (const [z, r, m] of [[-.29,.298,metal],[-.55,.289,metal],[-.60,.286,red],[-.73,.30,rubber],[-.75,.283,metal]]) {
    const ring = new T.Mesh(new T.TorusGeometry(r, .009, 8, 64), m); ring.position.set(-.07, -.015, z); rig.add(ring);
  }
  const lensGlass = new T.Mesh(new T.CircleGeometry(.267, 64), new T.MeshPhysicalMaterial({ color: '#133c42', roughness: .1, metalness: .4, clearcoat: 1, envMap:reflections }));
  lensGlass.rotation.y = Math.PI; lensGlass.position.set(-.07, -.015, -.755); rig.add(lensGlass);

  // A quiet, powered-down rear LCD makes the small upper eyepiece the destination.
  rounded(rig, .76, .51, .045, .027, rubber, -.12, -.052, .202);
  rounded(rig, .682, .425, .012, .016, new T.MeshPhysicalMaterial({ color: '#0a191c', roughness: .18, metalness: .25, clearcoat: 1, envMap:reflections, envMapIntensity:.3 }), -.12, -.047, .23);
  lettering(rig, 'F I N D I N G   T H E   F R A M E', .53, .05, -.12, -.276, .234, '#768381', 24);
  lettering(rig, 'MENU', .09, .034, -.44, .265, .207, '#c0c5bf', 42);
  lettering(rig, 'AF-ON', .10, .034, .38, .265, .235, '#c0c5bf', 42);
  lettering(rig, 'SET', .065, .025, .40, -.084, .253, '#d4d9d4', 44);
  cylinder(rig, .086, .030, darkMetal, .4, -.08, .219, true);
  cylinder(rig, .045, .038, shell, .4, -.08, .226, true);
  for (let i = 0; i < 28; i++) {
    const a = i * Math.PI * 2 / 28;
    const tick = new T.Mesh(new T.BoxGeometry(.007,.014,.012), metal); tick.position.set(.4 + Math.sin(a)*.077, -.08 + Math.cos(a)*.077, .239); tick.rotation.z = -a; rig.add(tick);
  }
  for (const [x,y] of [[.37,.16],[.52,.16],[.42,-.25],[-.47,.25]]) cylinder(rig,.024,.017,shell,x,y,.214,true);
  const status = new T.Mesh(new T.SphereGeometry(.009,8,8), new T.MeshBasicMaterial({color:'#b7c7a3'})); status.position.set(.53,-.24,.226); rig.add(status);
  for (const [x,y] of [[-.51,-.28],[.54,-.30],[-.51,.28],[.54,.28]]) {
    cylinder(rig,.013,.008,metal,x,y,.191,true);
    const slot = new T.Mesh(new T.BoxGeometry(.018,.002,.002),rubber);slot.position.set(x,y,.197);slot.rotation.z=.5;rig.add(slot);
  }
  for (const x of [-.39,.36]) {
    cylinder(rig,.098,.053,darkMetal,x,.395,-.015);
    for (let i=0;i<32;i++) {
      const a=i*Math.PI*2/32; const tick=new T.Mesh(new T.BoxGeometry(.009,.042,.008),metal);
      tick.position.set(x+Math.cos(a)*.097,.395,-.015+Math.sin(a)*.097);tick.rotation.y=-a;rig.add(tick);
    }
  }
  cylinder(rig,.051,.025,metal,.51,.38,-.16);
  rounded(rig,.14,.015,.12,.012,metal,-.07,.479,-.06);
  for(const x of [-.13,-.01]) rounded(rig,.012,.018,.16,.004,darkMetal,x,.492,-.06);

  // Open rubber eyecup: the optical plane is recessed behind a real hole.
  const eye = new T.Vector3(-.07,.365,.363);
  const eyeShape = roundedShape(.405,.275,.069);
  const hole = roundedShape(.263,.158,.026);
  eyeShape.holes.push(hole);
  const cupGeo = new T.ExtrudeGeometry(eyeShape,{depth:.065,bevelEnabled:true,bevelSize:.018,bevelThickness:.012,bevelSegments:4,steps:1,curveSegments:12});
  const cup=new T.Mesh(cupGeo,rubber);cup.position.set(eye.x,eye.y,.285);cup.castShadow=true;rig.add(cup);
  cylinder(rig,.031,.025,metal,.195,.365,.28,true);
  // Keep the offscreen view linear and unclipped, then use the same exposure
  // and tone mapping as the main canvas when displaying it in the eyepiece.
  const opticalTarget = new T.WebGLRenderTarget(1024,640,{depthBuffer:true,type:floatTargets?T.HalfFloatType:T.UnsignedByteType});
  opticalTarget.texture.colorSpace=T.LinearSRGBColorSpace;
  const opticalMaterial = new T.ShaderMaterial({
    uniforms:{sceneView:{value:opticalTarget.texture},alignment:{value:0},clarity:{value:0},pixel:{value:new T.Vector2(1/1024,1/640)}},
    vertexShader:`varying vec2 vUv; varying vec4 vClip;
      void main(){vUv=uv;vClip=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position=vClip;}`,
    fragmentShader:`uniform sampler2D sceneView; uniform float alignment; uniform float clarity; uniform vec2 pixel;
      varying vec2 vUv; varying vec4 vClip;
      void main(){
        vec2 screenUv=vClip.xy/vClip.w*.5+.5;
        vec2 uv=mix(vUv,screenUv,alignment);
        vec2 blur=pixel*(1.0-clarity)*2.0;
        vec3 col=texture2D(sceneView,uv).rgb*.4;
        col+=(texture2D(sceneView,uv+vec2(blur.x,0.0)).rgb+texture2D(sceneView,uv-vec2(blur.x,0.0)).rgb)*.15;
        col+=(texture2D(sceneView,uv+vec2(0.0,blur.y)).rgb+texture2D(sceneView,uv-vec2(0.0,blur.y)).rgb)*.15;
        float edge=1.0-smoothstep(.31,.51,max(abs(vUv.x-.5),abs(vUv.y-.5)));
        col*=mix(.50+.35*edge,1.0,alignment);
        gl_FragColor=vec4(col,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,toneMapped:true
  });
  const eyepiece = new T.Mesh(new T.PlaneGeometry(.268,.163),opticalMaterial);eyepiece.position.set(eye.x,eye.y,.322);rig.add(eyepiece);

  const handRig=createHandRig(rig,reflections,skinMap,grain);

  // A flat woven strap, with fixed attachment points and scroll-driven lag.
  const strapMat=new T.MeshStandardMaterial({color:'#3a403c',roughness:1,bumpMap:grain,bumpScale:.009,side:T.DoubleSide});
  const strapGeo=new T.BufferGeometry(), strapP=new Float32Array(65*2*3), strapUv=[], strapIndices=[];
  for(let i=0;i<=64;i++){strapUv.push(0,i/8,1,i/8);if(i<64){const a=i*2;strapIndices.push(a,a+1,a+2,a+1,a+3,a+2);}}
  strapGeo.setAttribute('position',new T.BufferAttribute(strapP,3));strapGeo.setAttribute('uv',new T.Float32BufferAttribute(strapUv,2));strapGeo.setIndex(strapIndices);
  const strapMesh=new T.Mesh(strapGeo,strapMat);strapMesh.frustumCulled=false;strapMesh.castShadow=true;rig.add(strapMesh);
  for(const x of [-.57,.63]){
    const lug=new T.Mesh(new T.TorusGeometry(.036,.009,8,16),metal);lug.position.set(x,.22,-.035);lug.rotation.y=Math.PI/2;rig.add(lug);
    rounded(rig,.054,.14,.027,.012,gripMat,x,.145,-.035);
  }
  const strapPoints=[new T.Vector3(),new T.Vector3(),new T.Vector3(),new T.Vector3(),new T.Vector3()];
  const strapCurve=new T.CatmullRomCurve3(strapPoints), strapPoint=new T.Vector3(),strapTangent=new T.Vector3(),strapSide=new T.Vector3();
  function update(state){
    handRig.update(state);
    const hanging=state.lift, lag=state.strap;
    strapPoints[0].set(-.57,.18,-.035);
    strapPoints[1].set(-.91-lag*.10,mix(-.45,-.76,hanging),mix(.35,.18,hanging)+lag*.18);
    strapPoints[2].set(-.40-lag*.18,mix(-.48,-1.38,hanging),mix(.74,.30,hanging)+lag*.30);
    strapPoints[3].set(.46-lag*.13,mix(-.43,-.86,hanging),mix(.45,.20,hanging)+lag*.16);
    strapPoints[4].set(.63,.18,-.035);
    for(let i=0;i<=64;i++){
      const u=i/64;strapCurve.getPoint(u,strapPoint);strapCurve.getTangent(u,strapTangent);const half=.014+Math.sin(u*Math.PI)*.025;
      strapSide.set(-strapTangent.y,strapTangent.x,.28*Math.sin(u*Math.PI+lag)).normalize();
      for(let side=0;side<2;side++){
        const j=(i*2+side)*3,sign=side?half:-half;strapP[j]=strapPoint.x+strapSide.x*sign;strapP[j+1]=strapPoint.y+strapSide.y*sign;strapP[j+2]=strapPoint.z+strapSide.z*sign;
      }
    }
    strapGeo.attributes.position.needsUpdate=true;strapGeo.computeVertexNormals();
    opticalMaterial.uniforms.alignment.value=state.optics;
    opticalMaterial.uniforms.clarity.value=Math.min(1,state.finder*1.45);
  }
  function resize(w,h){
    const factor=Math.min(1,1280/w,960/h);const rw=Math.round(w*factor),rh=Math.round(h*factor);
    opticalTarget.setSize(rw,rh);opticalMaterial.uniforms.pixel.value.set(1/rw,1/rh);
  }
  function renderOptics(renderer,camera){
    rig.visible=false;
    renderer.setRenderTarget(opticalTarget);renderer.render(scene,camera);renderer.setRenderTarget(null);
    rig.visible=true;
  }
  return {rig,eye,update,resize,renderOptics};
}
