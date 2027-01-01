import { useEffect, useMemo } from 'react';
import * as T from 'three';
import { getRockyTrailTextures } from '../../../utils/proceduralTextures';
import { ZONE_BY_ID } from '../../../data/portfolioData';
import { getTerrainHeight } from '../../../utils/terrain';

const [cx,,cz] = ZONE_BY_ID.pilot.position;
const floor = getTerrainHeight(cx,cz);
const angle = -.32, c = Math.cos(angle), s = Math.sin(angle);
const local = (x:number,z:number) => [c*x-s*(z-1.4), s*x+c*(z-1.4)];
const [hx,hz]=local(-2.35,-2.49), [tx,tz]=local(1.31,-1.75);
const fade=T.MathUtils.smoothstep;
const skip=()=>null;
function generator(seed:number){
  return () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
}

// Signed distance keeps the shoulders clear of the runway and apron interior.
function box(x:number,z:number,w:number,d:number){
  const u=Math.abs(x)-w,v=Math.abs(z)-d;
  return Math.hypot(Math.max(0,u),Math.max(0,v))+Math.min(0,Math.max(u,v));
}
function sample(x:number,z:number){
  const runway=Math.min(box(x,z,5.4,1.35),box(x-1.4,z-2.15,2.2,1.2));
  const base=Math.min(box(x-hx,z-hz,1.88,1.43), Math.hypot(x-tx,z-tz)-.96);
  const d=Math.min(runway,base);
  const macro=.5+.22*Math.sin(x*1.7+z*.7)+.18*Math.cos(z*2.2-x*.6)+.1*Math.sin(x*4+z*5);
  const ripple=Math.sin(x*14-z*5)*Math.sin(z*11+x*3);
  const bank=Math.exp(-Math.max(0,d)*(3.9-1.8*macro));
  const h=getTerrainHeight(cx+c*x+s*z,cz+1.4-s*x+c*z)-floor;
  const y=h+.012+bank*(.052+.071*macro+.012*ripple);
  const light=(.34+.28*macro+.035*ripple)*(1-.62*bank);
  const alpha=(1-fade(d,.05,1.84))*(.24+macro*.19+.23*bank);
  return {y,light,alpha,d,runway,macro};
}

function ground(){
  const rand=generator(1414);
  const p:number[]=[],uv:number[]=[],colors:number[]=[],idx:number[]=[];
  const nx=80,nz=62;
  for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++){
    const x=(i-nx/2)*.19,z=(j-nz/2)*.19-.6;
    const {y,light,alpha,macro}=sample(x,z);
    p.push(x,y,z);
    colors.push(light,light*(.65+.12*macro),light*.55,alpha);
    uv.push(.085*x+.064*z,.085*z-.064*x);
    if(i&&j){
      const a=j*(nx+1)+i,b=a-nx-1;
      if(sample(x-.095,z-.095).d>-.19)idx.push(b-1,a-1,b,b,a-1,a);
    }
  }
  const stones:number[]=[],tints:number[]=[];
  const rock=new T.IcosahedronGeometry(1,0);
  const verts=rock.attributes.position;
  const tint=new T.Color();
  for(let i=0;i<420;i++){
    const X=rand()*13.2-6.6,Z=rand()*10-5.8;
    const at=sample(X,Z);
    if(at.d<.1 || at.d>1.12 || (Z>3 && X<2.4 && X>-.7))continue;
    for(let k=0;k<4;k++){
      const x=X+.53*(rand()-.5), z=Z+.45*(rand()-.5);
      const {d,y,runway}=sample(x,z);
      if(d<.13 || (runway<.48 && Math.abs(z)<1.8 && rand()<.6))continue;
      const size=.022+rand()**3*(runway<.6?.046:.103);
      const a=rand()*Math.PI, co=Math.cos(a),si=Math.sin(a);
      tint.set(rand()<.5?'#79492f':'#986347').multiplyScalar(.5+rand()*.45);
      for(let v=0;v<verts.count;v++){
        const u=size*verts.getX(v),w=size*.71*verts.getZ(v),h=verts.getY(v);
        stones.push(x+co*u-si*w,y-.006+size*h*.58,z+si*u+co*w);
        const l=.65+.35*h;
        tints.push(tint.r*l,tint.g*l,tint.b*l);
      }
      const mid=p.length/3;
      p.push(x,y+.002,z);uv.push(0,0);colors.push(.05,.024,.013,.86);
      for(let n=0;n<6;n++){
        const px=x+size*1.67*Math.cos(n*Math.PI/3),pz=z+size*1.45*Math.sin(n*Math.PI/3);
        p.push(px,sample(px,pz).y,pz);uv.push(0,0);colors.push(0,0,0,0);
        idx.push(mid,mid+1+(n+1)%6,mid+n+1);
      }
    }
  }
  rock.dispose();
  const dust=new T.BufferGeometry(),gravel=new T.BufferGeometry();
  dust.setAttribute('position',new T.Float32BufferAttribute(p,3));
  dust.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  dust.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  dust.setIndex(idx);
  gravel.setAttribute('position',new T.Float32BufferAttribute(stones,3));
  gravel.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  dust.computeVertexNormals();gravel.computeVertexNormals();
  return {dust,gravel};
}

// Bake rubber, service stains, worn paint and windblown grit into one local atlas.
function surface(){
  const rand=generator(421), canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  const g=canvas.getContext('2d')!;
  g.scale(1024/10.8,512/4.7);g.translate(5.4,1.35);
  function line(x:number,z:number,u:number,v:number,width:number,color:string){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,z);g.lineTo(u,v);g.stroke();
  }
  for(const side of [-1,1]){
    for(let i=0;i<100;i++){
      const x=3.95-rand()*1.9,z=side*(.39+.15*(rand()+rand()-1));
      line(x,z,x-rand()*4.8,z+.035*(rand()-.5),.008+rand()*.024,'rgba(19,15,14,.105)');
    }
    line(-5.23,side*1.12,5.23,side*1.12,.031,'rgba(240,225,192,.68)');
    for(let i=0;i<3500;i++){
      const x=rand()*10.8-5.4,z=side*(1.35-.32*rand()**3);
      if(side>0 && x>-.8 && x<3.6)continue;
      line(x,z,x+.15*rand(),z+.012,.009+rand()*.026,'rgba(192,126,78,.19)');
    }
  }
  // Parking stand aligned to the parked twin's heading.
  g.save();g.translate(1.55,1.2);g.rotate(-.72);
  line(0,-1.14,0,.93,.052,'#ebac37');
  line(-.49,.93,.49,.93,.052,'#ebac37');
  for(const side of [-1,1]){
    for(let n=0;n<7;n++){
      const x=side*1.18,z=-.63+n*.25;
      line(x,z,x,z+.135,.037,'#eab858');
    }
    for(let i=0;i<20;i++){
      g.fillStyle='rgba(30,18,13,.19)';
      g.beginPath();g.ellipse(side*.95+(rand()-.5)*.33,.59+(rand()-.5)*.39,.018+rand()**4*.105,.012+rand()**3*.061,rand()*3,0,Math.PI*2);g.fill();
    }
  }
  g.restore();
  for(let i=0;i<20;i++){
    let x=rand()*10.4-5.2,z=rand()<.5?1.32:-1.32;
    const dir=-Math.sign(z);
    for(let k=0;k<6;k++){
      const u=x+rand()*.17-.08,v=z+dir*rand()*.11;
      line(x,z,u,v,.012,'rgba(42,22,14,.5)');x=u;z=v;
    }
  }
  g.globalCompositeOperation='destination-out';
  for(let i=0;i<8000;i++)g.fillRect(rand()*10.8-5.4,rand()*4.7-1.35,.008+rand()*.036,.011);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const decal=new T.BufferGeometry();
  const pos:number[]=[],uv:number[]=[];
  function rect(l:number,r:number,b:number,t:number){
    for(const [x,z] of [[l,b],[l,t],[r,b],[r,b],[l,t],[r,t]]){
      pos.push(x,.154,z);uv.push((x+5.4)/10.8,1-(z+1.35)/4.7);
    }
  }
  rect(-5.35,5.35,-1.31,1.31);
  rect(-.75,3.55,1.31,3.3);
  decal.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  decal.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  decal.computeVertexNormals();
  return {map,decal};
}

export function AirfieldGround(){
  const {dust,gravel}=useMemo(ground,[]);
  const {map,decal}=useMemo(surface,[]);
  useEffect(()=>()=>map.dispose(),[map]);
  return <group name="AirfieldGround" position={[0,0,1.4]} rotation={[0,angle,0]}>
    <mesh geometry={dust} receiveShadow raycast={skip}>
      <meshStandardMaterial transparent vertexColors map={getRockyTrailTextures().map} roughness={1} envMapIntensity={.32} depthWrite={false}/>
    </mesh>
    <mesh geometry={gravel} receiveShadow raycast={skip}>
      <meshStandardMaterial vertexColors roughness={.96} flatShading />
    </mesh>
    <mesh geometry={decal} receiveShadow raycast={skip}>
      <meshStandardMaterial transparent map={map} depthWrite={false} roughness={.94} />
    </mesh>
  </group>;
}
