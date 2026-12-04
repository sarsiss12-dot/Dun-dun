import * as T from 'three'
import { Batch, mesh, tube } from './geometry.js'
import { EYES, HAIR, SKIN, type Appearance, type Race } from '../../shared/rpg/races.js'

type Ring = readonly [height:number, width:number, front:number, back:number]
type Profile = { ring: readonly Ring[]; eye:[x:number,y:number,width:number,height:number]; mouth:[y:number,width:number]; nose:[y:number,width:number,reach:number]; cheek:number; brow:number }
// Front and occiput have independent sections. Each species is sculpted in rig-space metres.
const profiles:Record<Race,Profile> = {
  human:{ring:[[-.065,.047,.055,-.061],[-.032,.058,.069,-.071],[.012,.071,.102,-.078],[.048,.090,.101,-.09],[.091,.107,.094,-.102],[.135,.104,.095,-.112],[.178,.109,.099,-.114],[.220,.094,.075,-.103],[.25,.065,.047,-.073],[.270,.003,-.011,-.016]],eye:[.043,.141,.020,.009],mouth:[.061,.037],nose:[.103,.016,.036],cheek:.012,brow:.014},
  elf:{ring:[[-.066,.038,.050,-.05],[-.025,.052,.064,-.067],[.015,.059,.099,-.075],[.059,.077,.101,-.093],[.106,.098,.096,-.106],[.146,.099,.097,-.114],[.182,.101,.104,-.115],[.223,.093,.080,-.103],[.256,.065,.049,-.077],[.276,.002,-.008,-.012]],eye:[.045,.148,.022,.009],mouth:[.069,.033],nose:[.111,.012,.032],cheek:.016,brow:.011},
  dwarf:{ring:[[-.068,.061,.059,-.073],[-.035,.079,.078,-.091],[.014,.095,.108,-.103],[.059,.113,.109,-.117],[.102,.123,.100,-.132],[.147,.121,.104,-.138],[.184,.119,.105,-.132],[.224,.104,.078,-.115],[.257,.069,.047,-.079],[.276,.003,-.015,-.02]],eye:[.048,.144,.021,.009],mouth:[.064,.044],nose:[.105,.021,.045],cheek:.010,brow:.021},
  orc:{ring:[[-.075,.073,.065,-.083],[-.036,.09,.095,-.101],[.013,.102,.138,-.107],[.060,.127,.145,-.123],[.095,.124,.109,-.137],[.138,.120,.101,-.139],[.174,.125,.117,-.136],[.217,.108,.080,-.120],[.254,.069,.041,-.082],[.267,.003,-.024,-.029]],eye:[.050,.145,.021,.009],mouth:[.068,.057],nose:[.108,.025,.035],cheek:.010,brow:.026},
  ashborn:{ring:[[-.064,.044,.050,-.058],[-.026,.05,.065,-.069],[.009,.065,.094,-.073],[.050,.077,.101,-.092],[.098,.102,.095,-.107],[.134,.097,.086,-.116],[.175,.111,.110,-.114],[.216,.105,.081,-.109],[.251,.073,.048,-.082],[.270,.004,-.011,-.020]],eye:[.042,.144,.019,.010],mouth:[.060,.034],nose:[.101,.014,.032],cheek:.017,brow:.018},
  reptile:{ring:[[-.073,.051,.061,-.066],[-.034,.067,.090,-.071],[-.006,.073,.128,-.084],[.021,.087,.183,-.099],[.047,.091,.214,-.104],[.072,.084,.235,-.111],[.097,.086,.222,-.115],[.121,.100,.171,-.125],[.148,.108,.119,-.132],[.176,.102,.088,-.129],[.205,.087,.061,-.109],[.234,.054,.030,-.069],[.252,.002,-.022,-.027]],eye:[.065,.153,.023,.010],mouth:[.060,.079],nose:[.113,.035,0],cheek:.009,brow:.017}
}
export function skinTone(race: Race, index: number) {
  if(race==='orc')return [0x777b65,0x595e4e,0x918b6f,0x424c3e][index]
  if(race==='ashborn')return [0xb2a79f,0x838094,0xc5b6a8,0x696771][index]
  if(race==='reptile')return [0x7c8954,0x526955,0x9b9461,0x4b5e52][index]
  return SKIN[index]
}
const faceMaterial = () => new T.MeshStandardMaterial({vertexColors:true,roughness:.9})
const g = (position:number, center:number, span:number) => Math.exp(-(((position-center)/span)**2))
const mix = T.MathUtils.lerp
const PI = Math.PI

function contour(profile:Profile, y:number) {
  const rows=profile.ring
  const hi=rows.findIndex(row=>row[0]>=y)
  if(hi<=0)return rows[hi===0?0:rows.length-1]
  const a=rows[hi-1], b=rows[hi], t=(y-a[0])/(b[0]-a[0])
  return [y,mix(a[1],b[1],t),mix(a[2],b[2],t),mix(a[3],b[3],t)] as const
}
function widthAt(profile:Profile, y:number, look:Appearance) {
  return contour(profile,y)[1]*(1+[0,-.065,.13][look.face]*g(y,.047,.083))
}
function relief(profile:Profile,x:number,y:number,race:Race) {
  const [ex,ey]=profile.eye, [ny,nw,nz]=profile.nose, [my,mw]=profile.mouth
  const side=Math.abs(x)
  const lowerLip=g(y,my-.008,.005)*g(x,0,mw*.8)*.007
  const upperLip=g(y,my+.005,.006)*g(x,0,mw*.83)*.005
  const eyeSocket=g(side,ex,.027)*g(y,ey,.017)*.020
  const brow=g(side,ex,.037)*g(y,ey+.025,.016)*profile.brow
  const malar=g(side,ex+.022,.028)*g(y,ey-.039,.024)*profile.cheek
  const nose=nz*(.7*g(y,ny,.016)*g(x,0,nw)+.66*g(y,ny+.024,.038)*g(x,0,nw*.63))
  const bridge=race==='reptile' ? .010*g(y,.106,.036)*g(x,0,.045) : 0
  const asymmetric=(race==='orc'?.0036:.0016)*Math.sin(x*42)*g(y,.079,.063)
  return nose+brow+malar-eyeSocket+upperLip+lowerLip+bridge+asymmetric
}
function frontAt(profile:Profile,x:number,y:number,race:Race,look:Appearance) {
  const [, , front, back]=contour(profile,y), middle=(front+back)*.45
  const cos=Math.sqrt(Math.max(.012,1-(x/Math.max(.001,widthAt(profile,y,look)))**2))
  return middle+(front-middle)*cos**.72+relief(profile,x,y,race)*cos**.65
}
function geometry(vertices:number[], indices:number[], colors?:number[]) {
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  if(colors)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
function quad(indices:number[], i:number, nextRow:number) {
  indices.push(i,i+1,nextRow+1,i,nextRow+1,nextRow)
}

export function sculptHead(race:Race, look:Appearance) {
  const p=profiles[race], v:number[]=[], c:number[]=[], faces:number[]=[]
  const base=new T.Color(skinTone(race,look.skin)), shade=new T.Color(), scarColor=new T.Color(0x483748)
  const top=p.ring.at(-1)![0], bottom=p.ring[0][0], bands=40, sides=48
  const [eyeX,eyeY]=p.eye, [mouthY,mouthWidth]=p.mouth
  for(let row=0;row<=bands;row++) {
    const y=mix(bottom,top,row/bands)
    const [, , front,back]=contour(p,y), middle=(front+back)*.45
    for(let segment=0;segment<sides;segment++) {
      const theta=segment/sides*2*PI, cosine=Math.cos(theta)
      const x=Math.sin(theta)*widthAt(p,y,look)
      const z=cosine>0?frontAt(p,x,y,race,look):middle+(middle-back)*cosine
      const facial=Math.max(0,cosine)**3
      const lower=race==='reptile'?g(y,.031,.09)*.24:0
      const pigment=.93+.05*Math.sin(x*49+y*36)+.035*Math.sin(y*154+z*61)+facial*lower
      shade.copy(base).multiplyScalar(pigment)
      const orbit=g(Math.abs(x),eyeX,.024)*g(y,eyeY,.016)*facial
      shade.multiplyScalar(1-(race==='ashborn'?.31:.16)*orbit)
      if(race==='reptile') {
        const stagger=Math.cos(theta*22+Math.cos(y*186)*1.1)*Math.cos(y*235)
        shade.multiplyScalar(.95+.105*stagger)
      } else {
        const lip=g(y,mouthY-.001,.010)*g(x,0,mouthWidth*.79)*facial
        shade.r*=1+.15*lip;shade.g*=1-.30*lip;shade.b*=1-.13*lip
      }
      if(race==='ashborn'){
        const trace=.041+.008*Math.sin(y*75)+.003*Math.cos(y*127)
        const scar=g(x,-trace,.0034)*g(y,.189,.055)*facial
        shade.lerp(scarColor,scar*.62)
      }
      v.push(x,y,z);c.push(shade.r,shade.g,shade.b)
      if(row>0){
        const i=(row-1)*sides+segment, next=(row-1)*sides+(segment+1)%sides
        faces.push(i,next,next+sides,i,next+sides,i+sides)
      }
    }
  }
  return geometry(v,faces,c)
}

type Point = [number,number,number]
function eyes(parent:T.Bone, race:Race, look:Appearance, material:T.Material) {
  const p=profiles[race], [x,y,width,height]=p.eye
  const socket:T.Bone[]=[]
  const white=new T.Color(race==='reptile'?0x928e57:0xbdbbb0)
  const iris=new T.Color(race==='reptile'?[0xb7a646,0x6b9e57,0xc7803d,0xdabc5b][look.eyes]:EYES[look.eyes])
  for(const sign of [-1,1]) {
    const cx=sign*x, depth=frontAt(p,cx,y,race,look)
    const joint=new T.Bone(); joint.name='eyelid'; joint.position.set(cx,y,depth);parent.add(joint);socket.push(joint)
    const v:number[]=[],c:number[]=[],idx:number[]=[]
    const steps=32, contours=12
    for(let row=0;row<=contours;row++)for(let seg=0;seg<steps;seg++){
      const radius=row/contours, a=seg/steps*PI*2
      const dx=Math.cos(a)*width*radius, dy=Math.sin(a)*height*radius*(Math.sin(a)<0?.8:1) + sign*dx*(race==='elf'?.205:.12)
      const relief=.0019+.0076*(1-radius**2)
      v.push(dx,dy,frontAt(p,cx+dx,y+dy,race,look)-depth+relief)
      const irisRange=Math.hypot((dx+sign*.0015)/.0079, (dy-sign*dx*.13)/.0088)
      const pupil=Math.hypot((dx+sign*.0015)/(race==='reptile'?.0019:.0039),(dy-sign*dx*.13)/(race==='reptile'?.007:.0045))
      const tint=radius>.93?new T.Color(0x403432):pupil<1?new T.Color(0x131315):irisRange<1?iris.clone().multiplyScalar(.72+.26*Math.sin(a*5)**2):white
      c.push(tint.r,tint.g,tint.b)
      if(row>0){const i=(row-1)*steps+seg, next=(row-1)*steps+(seg+1)%steps;idx.push(i,i+steps,next+steps,i,next+steps,next)}
    }
    mesh(joint,geometry(v,idx,c),material)
  }
  return socket
}
function earGeometry(race:Race,sign:number,look:Appearance) {
  const profile=profiles[race], v:number[]=[],c:number[]=[],indices:number[]=[]
  const color=new T.Color(skinTone(race,look.skin)), x=widthAt(profile,.135,look)*.89
  const elven=race==='elf', size=race==='dwarf'?.94:race==='orc'?1.18:1
  // Root, concha and the folded helix are connected rings of the same ear mesh.
  const rim:readonly Point[]=elven?[[.002,-.028,-.004],[.030,-.017,.007],[.067,.023,-.015],[.108,.078,-.073],[.046,.061,-.037],[.009,.030,-.014]]:
    [[0,-.027,-.003],[.018,-.031,.001],[.032,-.008,-.005],[.031,.020,-.023],[.014,.036,-.032],[-.004,.019,-.022]]
  const middle:Point=[.011,.001,-.012]
  for(const fraction of [.12,.67,1])for(const [dx,dy,dz] of rim){
    v.push(sign*(x+mix(middle[0],dx,fraction)*size), .138+mix(middle[1],dy,fraction)*size,mix(middle[2],dz,fraction)+.0015)
    const shade=fraction===.67?.55:fraction===1?.96:.73
    c.push(color.r*shade,color.g*shade*.96,color.b*shade*.92)
  }
  for(let row=0;row<2;row++)for(let column=0;column<6;column++){
    const i=row*6+column, next=row*6+(column+1)%6
    if(sign>0)indices.push(i,next,next+6,i,next+6,i+6)
    else indices.push(i,next+6,next,i,i+6,next+6)
  }
  return geometry(v,indices,c)
}
function strands(parent:T.Object3D,p:Profile,race:Race,look:Appearance) {
  if(!look.hair)return
  const tint=new T.Color(HAIR[look.hairColor]), shades=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide})
  const v:number[]=[], c:number[]=[], faces:number[]=[]
  const steps=40, rings=13, top=p.ring.at(-1)![0]
  for(let row=0;row<=rings;row++)for(let i=0;i<=steps;i++){
    const a=i/steps*PI*2, cosine=Math.cos(a), t=row/rings
    const wave=Math.sin(a*14+t*4)*.0041+Math.sin(a*5+t*2)*.0043
    const line=cosine>.28?.167+.046*cosine+wave+(look.hair===4?-.014*Math.sin(a*2.6):0):mix(look.hair===2?.035:.127,.176,Math.max(0,cosine+.5))
    const y=mix(line,top+.014,t), yBase=Math.min(y-.007,top-.001)
    const [, ,front,back]=contour(p,yBase), middle=(front+back)*.45
    const volume=(look.hair===1?.004:look.hair===4?.014:.008)+wave
    const width=widthAt(p,yBase,look)+(.007+volume)*Math.sin(PI*(.20+t*.78))
    v.push(Math.sin(a)*width,y,middle+(cosine>=0?front-middle+volume:middle-back+volume)*cosine)
    const light=.65+.21*Math.sin(a*31+t*5)**2+.12*Math.cos(a*5-t*6)**2+.08*Math.sin(t*8+a*3)
    c.push(tint.r*light,tint.g*light,tint.b*light)
    if(row>0&&i<steps)quad(faces,(row-1)*(steps+1)+i,row*(steps+1)+i)
  }
  mesh(parent,geometry(v,faces,c),shades)
  if(look.hair===3){
    const knot=new T.MeshStandardMaterial({color:tint,roughness:.95})
    mesh(parent,tube([[.016,.197,-.096],[.027,.162,-.15],[.042,.086,-.172],[.032,.032,-.151]],.018,8),knot)
  }
}
function beard(parent:T.Object3D,p:Profile,race:Race,look:Appearance){
  if(!look.beard)return
  const tint=new T.Color(HAIR[look.hairColor]), v:number[]=[],idx:number[]=[],colors:number[]=[]
  const moustache=look.beard===3, extended=look.beard===2
  const max=p.mouth[1]*(race==='dwarf'?2.1:1.75)
  const segments=26, rows=9
  for(let row=0;row<=rows;row++)for(let i=0;i<=segments;i++){
    const angle=(i/segments-.5)*PI*1.35, t=row/rows
    const x=Math.sin(angle)*max*(1-(extended?.28:.07)*t)
    const edge=Math.abs(x/max), hairline=p.mouth[0]+(moustache?.014:mix(-.012,.047,edge**3))
    const end=moustache?hairline-.010-.014*edge:extended?(race==='dwarf'?-.117:-.070)+.080*edge**2:-.031+.065*edge**1.7
    const y=mix(hairline,end,t)+Math.sin(angle*21)*.003*t
    const z=frontAt(p,x,Math.max(y,-.019),race,look)+(moustache?.004:.008)+.021*t*(1-edge)*(extended?1:.34)
    v.push(x,y,z)
    const level=.6+.25*Math.sin(angle*32+t*5)**2+.14*(1-t)
    colors.push(tint.r*level,tint.g*level,tint.b*level)
    if(row>0&&i<segments)quad(idx,(row-1)*(segments+1)+i,row*(segments+1)+i)
  }
  mesh(parent,geometry(v,idx,colors),new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide}))
}
function fangsOrCrest(parent:T.Object3D,race:Race,p:Profile,look:Appearance){
  const batch=new Batch()
  if(race==='orc'){
    const light=new T.MeshStandardMaterial({color:0xc3b086,roughness:.8})
    for(const side of [-1,1]){
      const length=side>0?.057:.050, x=side*.052, center=.055, z=frontAt(p,x,center,race,look)
      const shape=new T.LatheGeometry([[.009,0],[.010,.012],[.007,length*.6],[.003,length*.87],[0,length]].map(([r,y])=>new T.Vector2(r,y)),8)
      shape.rotateZ(-side*.19).rotateX(-.17)
      batch.solid(shape,light,x,center,z-.002)
    }
  }else if(race==='reptile'){
    const pigment=new T.Color(skinTone(race,look.skin)).multiplyScalar(.57)
    const crest=new T.MeshStandardMaterial({color:pigment,roughness:.92,side:T.DoubleSide})
    for(let i=0;i<8;i++){
      const t=i/7, y=.251-.158*t**1.6, z=-.019-.098*t**.63
      const h=.012+.023*Math.sin(PI*t), w=.011*(1-t*.52)
      const fin=geometry([-w,y-.012,z,w,y-.012,z,0,y+h,z-.015,0,y-.021,z-.030],[0,1,2,1,3,2,3,0,2,0,3,1])
      batch.solid(fin,crest,0,0,0)
    }
  }
  batch.build(parent)
}
export function sculptPortrait(parent:T.Object3D,detail:T.Bone,race:Race,look:Appearance){
  const p=profiles[race], skin=faceMaterial()
  mesh(parent,sculptHead(race,look),skin)
  const eyelids=eyes(detail,race,look,skin)
  if(race!=='reptile') {
    const earMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide})
    for(const sign of [-1,1])mesh(detail,earGeometry(race,sign,look),earMat)
  }
  const [y,w]=p.mouth, lineMaterial=new T.MeshStandardMaterial({color:race==='reptile'?0x39362c:0x4b2f30,roughness:.98})
  const line:Point[]=[]
  for(let i=0;i<=8;i++){
    const x=(i/4-1)*w, dy=y-.003*Math.abs(x/w)**1.4+.0012*Math.cos(i*1.7)
    line.push([x,dy,frontAt(p,x,dy,race,look)+.0014])
  }
  mesh(detail,tube(line,race==='reptile'?.00145:.0011,4),lineMaterial)
  if(race!=='reptile'){
    const cosmetic=new Batch()
    const brow=new T.MeshStandardMaterial({color:new T.Color(HAIR[look.hairColor]).lerp(new T.Color(skinTone(race,look.skin)),.36),roughness:.96})
    for(const side of [-1,1]){
      const points:Point[]=[]
      for(let i=0;i<5;i++){
        const x=side*(p.eye[0]-.025+i*.012), y=p.eye[1]+.023+.004*Math.sin(i*.86)-i*.00065
        points.push([x,y,frontAt(p,x,y,race,look)+.0016])
      }
      cosmetic.solid(tube(points,race==='orc'?.0034:.0022,4),brow,0,0,0)
    }
    cosmetic.build(detail)
    strands(parent,p,race,look)
    if(race!=='elf')beard(detail,p,race,look)
  }
  fangsOrCrest(detail,race,p,look)
  return eyelids
}
