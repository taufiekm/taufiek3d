import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import * as T from 'three';
import { ZONE_BY_ID } from '../../data/portfolioData';
import { getTerrainHeight } from '../../utils/terrain';

const [x,,z] = ZONE_BY_ID.pilot.position;
// Front ridge of the curved hangar roof, clear of the exhaust vents.
const home = new T.Vector3(x-2.35-.32,getTerrainHeight(x,z)+3.56,z-2.49+.96);
function circuit(inner: boolean) {
  const points = [
    home, home.clone().add(new T.Vector3(-1,1.7,3)),
    new T.Vector3(-26,9,-7),new T.Vector3(-24,10,7),
    ...(inner ? [[-13,8,13],[0,6,10],[12,8,7]] : [[-15,8,21],[0,6,26],[16,8,20]])
      .map(([a,b,c])=>new T.Vector3(a,b,c)),
    new T.Vector3(24,10,4), new T.Vector3(22,13,-14),
    new T.Vector3(9,16,-27), new T.Vector3(-9,14,-26),
    new T.Vector3(-20,9,-23),home.clone().add(new T.Vector3(.54,1.1,-1.65)), home
  ];
  const path = new T.CatmullRomCurve3(points);
  path.arcLengthDivisions=700;
  path.updateArcLengths();
  return path;
}
const routes=[circuit(false),circuit(true)];
const ease=T.MathUtils.smoothstep;

export function Phoenix() {
  const {scene,animations}=useGLTF(import.meta.env.BASE_URL+'models/Phoenix-14DP.glb');
  const root=useRef<T.Group>(null);
  const state=useMemo(()=>{
    const bird=clone(scene);
    bird.traverse(o=>{if(o instanceof T.Mesh){o.frustumCulled=false;o.raycast=()=>{}}});
    const mixer=new T.AnimationMixer(bird);
    const action=(name:string)=>mixer.clipAction(T.AnimationClip.findByName(animations,name)).play();
    return {bird,mixer,idle:action('Idle'),flap:action('Flap'),glide:action('Glide'),
      time:0,lap:0,dir:new T.Vector3(),ahead:new T.Vector3()};
  },[scene,animations]);

  useFrame((_,delta)=>{
    const group=root.current;
    if(!group)return;
    const dt=Math.min(delta,.1);
    state.time+=dt;
    const rest=7, flight=39;
    if(state.time>=rest+flight){state.time-=rest+flight;state.lap++}
    const path=routes[state.lap%routes.length];
    const t=Math.max(0,state.time-rest);
    // Ramp ground speed up and down without pausing in the air.
    const ramp=2;
    const d=Math.min(t,flight-t);
    const half=d<ramp?d*d/(2*ramp):d-ramp/2;
    const u=t<flight/2?half/(flight-ramp):1-half/(flight-ramp);
    path.getPointAt(u,group.position);
    const dir=path.getTangentAt(u,state.dir);
    const ahead=path.getTangentAt(Math.min(1,u+.018),state.ahead);
    const flying=ease(d,0,1.3);
    const turn=dir.z*ahead.x-dir.x*ahead.z;
    group.rotation.set(-Math.asin(dir.y)*flying,Math.atan2(dir.x,dir.z),
      -T.MathUtils.clamp(turn*1.6,-.53,.53)*flying,'YXZ');
    const active=ease(d,0,.85);
    const glide=active*ease(d,3,5)*ease(Math.sin(t*.98),-.5,.47);
    state.idle.setEffectiveWeight(1-active);
    state.flap.setEffectiveWeight(active-glide);
    state.glide.setEffectiveWeight(glide);
    state.mixer.update(dt);
  });
  return <group name="Phoenix14DP" ref={root} position={home} scale={2.55}>
    <primitive object={state.bird} dispose={null}/>
  </group>;
}
