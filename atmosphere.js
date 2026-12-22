import * as T from './vendor/three.module.js';
// Independent, very slow atmospheric wisps over the reference panorama.
// The original photographs are never altered.
export function createAtmosphere(scene){
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,
    uniforms:{elapsed:{value:0},strength:{value:1}},
    vertexShader:`varying vec3 ray;void main(){ray=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec3 ray;uniform float elapsed;uniform float strength;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){return noise(p)*.57+noise(p*2.03)*.28+noise(p*4.07)*.15;}
      void main(){vec3 r=normalize(ray);float yaw=atan(r.x,-r.z),alt=asin(r.y);
        float mist=fbm(vec2(yaw*9.-elapsed*.022,alt*65.+elapsed*.006));
        float band=exp(-pow((alt+.115)/.052,2.));
        float near=exp(-pow((alt+.28)/.09,2.));
        float sky=exp(-pow((alt-.19)/.085,2.));
        float wisps=smoothstep(.43,.78,mist)*band*.17+smoothstep(.48,.8,mist)*near*.10;
        float cloud=smoothstep(.57,.83,fbm(vec2(yaw*6.+elapsed*.009,alt*24.)))*sky*.065;
        gl_FragColor=vec4(vec3(.78,.86,.91),(wisps+cloud)*strength);
        #include <colorspace_fragment>
      }`});
  const mesh=new T.Mesh(new T.SphereGeometry(930,80,48),material);mesh.renderOrder=1;scene.add(mesh);
  return {update(seconds,reduced){material.uniforms.elapsed.value=reduced?0:seconds;material.uniforms.strength.value=reduced?.55:1;}};
}
