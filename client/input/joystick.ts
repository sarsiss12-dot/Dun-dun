export const JOYSTICK_MODES = ['fixed','hybrid','dynamic'] as const
export type JoystickMode = typeof JOYSTICK_MODES[number]
export interface StickBox { left:number; top:number; width:number; height:number }

export function stickOrigin(mode:JoystickMode, x:number, y:number, stick:StickBox, viewport:StickBox, multiplier:number) {
  const centerX=stick.left+stick.width/2, centerY=stick.top+stick.height/2
  const radius=stick.width/2
  const inside=mode==='dynamic'
    ? x>=viewport.left && x<=viewport.left+viewport.width*.44 && y>=viewport.top+viewport.height*.47 && y<=viewport.top+viewport.height
    : Math.hypot(x-centerX,y-centerY)<=radius*(mode==='fixed'?1:multiplier)
  if(!inside||radius<=0)return
  const pin=(at:number,start:number,extent:number)=>Math.max(start+radius+5,Math.min(start+extent-radius-5,at))
  return { x, y, drawX:mode==='fixed'?centerX:pin(x,viewport.left,viewport.width),
    drawY:mode==='fixed'?centerY:pin(y,viewport.top,viewport.height), travel:stick.width*.45 }
}

export function analogStick(dx:number,dy:number,travel:number,deadzone:number) {
  const magnitude=Math.min(1,Math.hypot(dx,dy)/travel)
  if(magnitude<=deadzone)return { x:0, y:0 }
  const strength=(magnitude-deadzone)/(1-deadzone)/Math.hypot(dx,dy)
  return { x:dx*strength,y:dy*strength }
}
