import * as T from './vendor/three.module.js';
import { createCameraRig } from './camera-rig.js?v=29.1';
import { pickupAt } from './pickup-motion.js';
import { memories } from './navigation.js?v=29.1';
import { createAtmosphere } from './atmosphere.js?v=29.1';
import { clamp, stops, ARC_X, ARC_Y, overview, frameView } from './journey.js?v=29.1';

export async function createWorld(canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.5:1.75));
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();scene.background=new T.Color('#b0d0e3');
  const camera=new T.PerspectiveCamera(65,1,.012,1600);scene.add(camera);
  scene.add(new T.HemisphereLight('#d6e9fb','#66665d',2.3));
  const sun=new T.DirectionalLight('#fff5df',3);sun.position.set(-7,12,8);scene.add(sun);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-5;sun.shadow.camera.right=5;sun.shadow.camera.top=5;sun.shadow.camera.bottom=-5;sun.shadow.camera.near=.1;sun.shadow.camera.far=35;sun.shadow.normalBias=.015;
  sun.target.position.set(1,-1,-4);scene.add(sun.target);
  const loader=new T.TextureLoader();
  const [environment,stone,skinMap]=await Promise.all([loader.loadAsync('assets/alpine-environment.jpg'),loader.loadAsync('assets/alpine-ground.jpg'),loader.loadAsync('assets/hand-skin-v1.jpg').catch(()=>null)]);
  environment.colorSpace=T.SRGBColorSpace;stone.colorSpace=T.SRGBColorSpace;stone.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  if(skinMap){skinMap.colorSpace=T.SRGBColorSpace;skinMap.wrapS=skinMap.wrapT=T.RepeatWrapping;skinMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());}
  // A single photographic range. The camera only rotates and adjusts its lens.
  // Markers use the inverse of this exact projection and stay on their peaks.
  const geometry=new T.SphereGeometry(1000,144,80),p=geometry.attributes.position,uv=geometry.attributes.uv;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    uv.setXY(i,clamp(.5+Math.atan2(x,-z)/ARC_X),clamp(.5+Math.atan2(y,Math.hypot(x,z))/ARC_Y));
  }
  scene.add(new T.Mesh(geometry,new T.MeshBasicMaterial({map:environment,side:T.BackSide})));
  const atmosphere=createAtmosphere(scene);
  const peakPoints=[...stops,...memories].map(s=>{
    const yaw=(s.u-.5)*ARC_X,pitch=(.5-s.v)*ARC_Y;
    return new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(995);
  });
  // Only a low ledge for the pickup remains; there is no terrain, path or hiking motion.
  const ledgeGeo=new T.SphereGeometry(1,48,28),lp=ledgeGeo.attributes.position;
  for(let i=0;i<lp.count;i++){
    const x=lp.getX(i),y=lp.getY(i),z=lp.getZ(i),n=Math.sin(x*8+z*11)*Math.sin(z*7+y*9)*.045;
    lp.setXYZ(i,x*(1+n),Math.min(y,.48)+n*.3,z*(1+n));
  }
  ledgeGeo.computeVertexNormals();
  const ledge=new T.Mesh(ledgeGeo,new T.MeshStandardMaterial({map:stone,bumpMap:stone,bumpScale:.035,color:'#afafa5',roughness:1}));
  ledge.position.set(1.5,-3.48,-4.2);ledge.scale.set(2,3,1.15);ledge.receiveShadow=true;scene.add(ledge);
  const floatTargets=renderer.extensions.has('EXT_color_buffer_float');let reflections=null;
  if(floatTargets){const generator=new T.PMREMGenerator(renderer);reflections=generator.fromEquirectangular(environment);generator.dispose();}
  const pickupCamera=createCameraRig(scene,reflections?.texture||null,floatTargets,skinMap);
  const origin=new T.Vector3(1.45,-1.65,-4.15);
  const originQ=new T.Quaternion().setFromEuler(new T.Euler(-.10,-.28,.025));
  const local=new T.Vector3(),direction=new T.Vector3(),projected=new T.Vector3();
  let width=1,height=1;
  function resize(w,h){width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();pickupCamera.resize(w,h);}
  function render({time,view=overview,zoom=1,reduced=false,elapsed=0}){
    atmosphere.update(elapsed,reduced);
    const state=pickupAt(time),narrow=camera.aspect<.8;
    // A small straighten-up at the ledge; after pickup the eye position is fixed.
    camera.position.set(0,.7*state.lift,0);
    const {yaw,pitch,fov}=frameView(view,camera.aspect,zoom);camera.fov=fov;
    direction.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
    camera.lookAt(direction.add(camera.position));
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    // The ledge sits below the view once looking through the camera.
    ledge.visible=time<.975&&!reduced;
    pickupCamera.rig.visible=time<.975&&!reduced;
    if(pickupCamera.rig.visible){
      const eye=pickupCamera.eye,distance=state.distance+(narrow?1.65:0)*(1-state.approach);
      local.set(-eye.x+.13*(1-state.align)-(narrow?.14:0)*(1-state.approach),-eye.y-.28*(1-state.align),-eye.z-distance);camera.localToWorld(local);
      const responsiveOrigin=origin.clone();if(narrow)responsiveOrigin.x=.10;
      ledge.position.x=narrow?.15:1.5;
      pickupCamera.rig.position.lerpVectors(responsiveOrigin,local,state.lift);
      pickupCamera.rig.quaternion.copy(originQ).slerp(camera.quaternion,state.lift);pickupCamera.rig.rotateZ(state.settle*.012);
      pickupCamera.update(state);pickupCamera.renderOptics(renderer,camera);
    }
    renderer.render(scene,camera);
    return peakPoints.map(point=>{projected.copy(point).project(camera);return {x:(projected.x*.5+.5)*width,y:(-.5*projected.y+.5)*height,visible:projected.z>0&&projected.z<1&&Math.abs(projected.x)<.98&&Math.abs(projected.y)<.92};});
  }
  return {render,resize,renderer};
}
