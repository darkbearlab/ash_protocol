// The camera frames the player and what they are dealing with: the locked target, an aimed tile, and `extra` (3.115.0),
// points that must stay framed for a moment, such as an enemy that has just been killed.
// 3.239.0 (user): it no longer keeps the player in the middle by zooming out alone. It zooms out a little (to `leanZoom` of
// the usual tile), then slides towards them (cameraLean), and zooms out further only when both still do not fit.
export const FRAME_TUNING=Object.freeze({tile:38,extent:4.5,centred:1.25,margin:1.4,leanZoom:.8,dragPx:12});
export function cameraFrame(player,target,aim,width,height,zoom=1,extra=[]) {
  const F=FRAME_TUNING,points=[target,aim,...extra].filter(Boolean),side=Math.min(width,height);
  const reach=Math.max(0,...points.map(p=>Math.max(Math.abs(p.x-player.x),Math.abs(p.y-player.y))));
  const usual=Math.min(F.tile*zoom,side/(F.extent*2)),centred=side/((reach+F.centred)*2),span=k=>Math.max(player[k],...points.map(p=>p[k]))-Math.min(player[k],...points.map(p=>p[k]));
  const both=Math.min(width/(span('x')+F.margin*2),height/(span('y')+F.margin*2));
  const tile=points.length?Math.min(usual,both,Math.max(centred,usual*F.leanZoom)):usual,lean=cameraLean(player,points,width,height,tile);
  return {x:player.x+lean.x,y:player.y+lean.y,tile};
}
// How far the camera stands from the player, in tiles, for every point to be in view at this tile size: nothing when they
// already are, otherwise as little as it takes. `held` is where it stands now for the same target: it stays there while
// that still works, so a target stepping about does not drag the view along each turn.
export function cameraLean(player,points,width,height,tile,held=null){
  const axis=(k,size)=>{
    const half=size/tile/2-FRAME_TUNING.margin,all=[0,...points.map(p=>p[k]-player[k])],lo=Math.max(...all)-half,hi=Math.min(...all)+half;
    if(lo>hi)return (lo+hi)/2;   // too tight for both margins: share what there is
    return lo<=0&&hi>=0?0:Math.max(lo,Math.min(hi,held?.[k]||0));
  };
  return points.length?{x:axis('x',width),y:axis('y',height)}:{x:0,y:0};
}
// The slide, eased like the zoom. It settles exactly, so the map cache and the idle frame rate can rest.
export function leanStep(at,goal,{dt=0,reduceMotion=false}={}){
  if(!at||reduceMotion)return {...goal};
  const k=1-Math.exp(-Math.max(0,dt)/CAMERA_TUNING.leanMs),x=at.x+(goal.x-at.x)*k,y=at.y+(goal.y-at.y)*k;
  return Math.hypot(goal.x-x,goal.y-y)<.01?{...goal}:{x,y};
}
// Looking around by hand (3.239.0): a dragged view stops at the edge of what is known.
export function knownBounds(game){
  let box=null;
  for(let y=0;y<game.grid.length;y++)for(let x=0;x<game.grid[y].length;x++)if(game.mapped(x,y))box=box?{x0:Math.min(box.x0,x),x1:Math.max(box.x1,x),y0:Math.min(box.y0,y),y1:Math.max(box.y1,y)}:{x0:x,x1:x,y0:y,y1:y};
  return box||{x0:game.player.x,x1:game.player.x,y0:game.player.y,y1:game.player.y};
}

// Zoom easing (3.115.0, user request). Switching targets, a kill and an enemy coming into view ease the zoom instead of
// jumping. `key` names what is being framed (the locked target, an aim mode, a kill being held, the zoom buttons) and
// `want` is the tile size that frames it exactly. For the same key the camera still zooms out whenever the framing no
// longer fits, but only zooms back in for a large change: a target that steps closer every turn must not pump the
// board in and out (user: small repeated zooms hurt the eyes). Zooming out is quicker than zooming in, so a target
// that walks away is not left outside the frame for long.
export const CAMERA_TUNING=Object.freeze({zoomOutMs:90,zoomInMs:170,zoomInRatio:1.4,leanMs:130});
export function zoomStep(state,{key,want,dt=0,reduceMotion=false}){
  if(!state)return {key,goal:want,tile:want};
  const goal=key!==state.key||want<state.goal||want>=state.goal*CAMERA_TUNING.zoomInRatio?want:state.goal;
  if(reduceMotion)return {key,goal,tile:goal};
  const ms=goal<state.tile?CAMERA_TUNING.zoomOutMs:CAMERA_TUNING.zoomInMs;
  let tile=state.tile+(goal-state.tile)*(1-Math.exp(-Math.max(0,dt)/ms));
  if(Math.abs(goal-tile)<.02)tile=goal;
  return {key,goal,tile};
}
