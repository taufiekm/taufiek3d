import { useMemo } from 'react';
import * as T from 'three';
import { getRockyTrailTextures, getStoneBrickTextures } from '../../../utils/proceduralTextures';
import { ZONE_BY_ID } from '../../../data/portfolioData';
import { getTerrainHeight } from '../../../utils/terrain';

const tau = Math.PI * 2;
const [cx,,cz] = ZONE_BY_ID.hub.position;
const floor = getTerrainHeight(cx,cz);
const fade = T.MathUtils.smoothstep;
const clamp = (v:number) => T.MathUtils.clamp(v,0,1);
const normal = new T.Vector2(.72,.72);
const skip = () => null;

// Local approach directions and widths, including the stepping stones to Booka.
function clearance(x:number,z:number) {
  const r = Math.hypot(x,z);
  const lane = (a:number,w:number) => Math.hypot(x-r*Math.cos(a), z-r*Math.sin(a))-w;
  return fade(Math.min(lane(Math.PI/2,1.06),lane(3.02,1.06),lane(-2.2,1),
    lane(-.94,1),lane(0,.86)),0,.68);
}

function soil(x:number,z:number) {
  const r = Math.hypot(x,z);
  const lamp = Math.hypot(Math.abs(x)-4.5,z+1.8);
  const macro = .5+.23*Math.sin(2.4*x+.85*z)+.17*Math.sin(3.2*z-1.25*x)+.1*Math.cos(5*x+3*z);
  const grain = Math.sin(12*x+4*z)*Math.sin(19*z-7*x);
  const edge = Math.exp(-Math.max(0,r-4.19)*(3.1-1.7*macro));
  const base = Math.exp(-lamp*3.4);
  const open = clearance(x,z);
  const rise = open*((.046+.081*macro+.018*grain)*edge+.065*base*fade(lamp,.08,.31));
  const y = getTerrainHeight(cx+x,cz+z)-floor+.008+rise;
  const shade = 1-.62*edge-.69*base-.16*Math.exp(-Math.abs(r-4.28)*8);
  return { y, macro, grain, shade, open, lamp, edge };
}

function buildGround() {
  let seed = 4703;
  const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const positions:number[]=[], colors:number[]=[], uv:number[]=[], triangles:number[]=[];
  const rings=[4.08,4.19,4.28,4.44,4.63,4.85,5.08,5.4,5.85,6.4,7,7.7];
  const sectors=144;
  rings.forEach((r,i)=>{
    for(let j=0;j<sectors;j++){
      const a=tau*j/sectors, x=r*Math.cos(a),z=r*Math.sin(a);
      const {y,macro,grain,shade,edge,lamp}=soil(x,z);
      const alpha=clamp((.22+.19*macro+.24*edge+.04*grain)*(1-fade(r,4.55,7.45))+.40*Math.exp(-3*lamp));
      const light=Math.max(.12,shade)*(.34+.28*macro+.035*grain);
      positions.push(x,y,z);
      colors.push(light,light*(.65+.12*macro),light*.55,alpha);
      uv.push(.105*x+.065*z,.105*z-.065*x);
      const b=i*sectors+j,c=i*sectors+(j+1)%sectors;
      if(i) triangles.push(b-sectors,c-sectors,b,c-sectors,c,b);
    }
  });
  // One static batch for the bevelled stone courses and irregular gravel clusters.
  const p:number[]=[], t:number[]=[], col:number[]=[];
  const tint=new T.Color();
  function point(x:number,y:number,z:number,brightness:number){
    p.push(x,y,z); t.push((x+.6*z)*.11+y*.13,(z-.6*x)*.11+y*.13);
    col.push(tint.r*brightness,tint.g*brightness,tint.b*brightness);
  }
  for(let i=0;i<48;i++){
    const start=i*tau/48+.003,end=(i+1)*tau/48-.003;
    const height=.158+random()*.011;
    tint.set('#e3c4a0').multiplyScalar(.69+.31*random());
    // Dark mortar is the existing cylinder seen through the gaps.
    const section=[[3.71,.137,.46],[3.74,height,1],[4.045,height,.94],[4.11,.139,.82],[4.25,.006,.34]];
    for(let k=1;k<section.length;k++){
      const v=(a:number,l:number)=>{
        const [r,h,light]=section[l];
        point(r*Math.cos(a),h,r*Math.sin(a),light);
      };
      v(start,k-1);v(end,k-1);v(start,k);
      v(end,k-1);v(end,k);v(start,k);
    }
  }
  const rock=new T.IcosahedronGeometry(1,0);
  const verts=rock.getAttribute('position');
  for(let i=0;i<56;i++){
    const a=tau*random(), r=4.37+random()**2*1.55;
    const nearPost=i<6;
    const x0=nearPost?(i%2?4.5:-4.5):r*Math.cos(a);
    const z0=nearPost?-1.8:r*Math.sin(a);
    for(let n=0;n<6;n++){
      const x=x0+(random()-.5)*.78,z=z0+(random()-.5)*.58;
      const {y,open,lamp}=soil(x,z);
      if(open<.38 || lamp<.22 || Math.hypot(x,z)<4.31)continue;
      const size=.023+.095*random()**3;
      const angle=random()*tau, c=Math.cos(angle),s=Math.sin(angle);
      // Fade a low, elliptical occlusion patch into the same transparent batch.
      const center=positions.length/3;
      positions.push(x,y+.002,z);
      colors.push(.035,.018,.012,.8);
      uv.push(0,0);
      for(let k=0;k<6;k++){
        const u=size*1.85*Math.cos(tau*k/6),v=size*1.45*Math.sin(tau*k/6);
        const px=x+c*u+s*v,pz=z-s*u+c*v;
        positions.push(px,soil(px,pz).y+.002,pz);
        colors.push(.06,.03,.02,0);
        uv.push(0,0);
        triangles.push(center,center+1+(k+1)%6,center+1+k);
      }
      const h=size*(.44+random()*.36);
      tint.set(random()<.36?'#935d41':'#b68260').multiplyScalar(.46+.59*random());
      for(let j=0;j<verts.count;j++){
        const dx=verts.getX(j)*size,dz=verts.getZ(j)*size*.74,dy=verts.getY(j);
        point(x+c*dx+s*dz,y-.006+h*dy,z-s*dx+c*dz,.74+.32*dy);
      }
    }
  }
  rock.dispose();
  const dust=new T.BufferGeometry();
  dust.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  dust.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  dust.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  dust.setIndex(triangles);
  dust.computeVertexNormals();


  const stones=new T.BufferGeometry();
  stones.setAttribute('position',new T.Float32BufferAttribute(p,3));
  stones.setAttribute('color',new T.Float32BufferAttribute(col,3));
  stones.setAttribute('uv',new T.Float32BufferAttribute(t,2));
  stones.computeVertexNormals();
  return {dust,stones};
}

export function PlazaGround(){
  const {dust,stones}=useMemo(buildGround,[]);
  const sand=getRockyTrailTextures(),stone=getStoneBrickTextures();
  return <group name="PlazaGround">
    <mesh geometry={dust} receiveShadow raycast={skip}>
      <meshStandardMaterial vertexColors transparent depthWrite={false} map={sand.map}
        roughness={1} envMapIntensity={.32} />
    </mesh>
    <mesh geometry={stones} receiveShadow raycast={skip}>
      <meshStandardMaterial vertexColors map={stone.map} normalMap={stone.normalMap}
        normalScale={normal} roughness={.89} />
    </mesh>
  </group>;
}
