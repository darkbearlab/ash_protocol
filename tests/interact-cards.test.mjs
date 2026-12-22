import test from 'node:test';
import assert from 'node:assert/strict';
import {choiceLayout,CHOICE_TUNING} from '../src/target-card.js';
import {sourceFamily} from './helpers/source.mjs';

// 3.241.0 (user): several things to interact with show as cards on the field with lines to their tiles, plus a ✕ card.
const crosses=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const around=[[0,0],[0,-1],[1,0],[0,1],[-1,0],[.5,0],[0,-.5],[-.5,0],[.5,1],[-.5,-1]];
test('the cards keep off each other, the cancel card, the operative, their tiles, the health bars and the map buttons',()=>{
  for(const [side,tile] of [[375,38],[390,41],[375,24.7],[320,35]])for(let mask=3;mask<1<<around.length;mask+=7){
    const picks=around.filter((_,i)=>mask>>i&1);if(picks.length<2||picks.length>7)continue;
    const player={x:side/2,y:side/2},cards=picks.map(([x,y],i)=>({at:{x:player.x+x*tile,y:player.y+y*tile},h:i%3?44:58}));
    const plan=choiceLayout({player,tile,width:side,height:side,cards}),label=JSON.stringify({side,tile,picks}),all=[...plan.cards,plan.cancel];
    assert.equal(plan.cards.length,cards.length);
    const taken=[{x:0,y:0,w:124,h:CHOICE_TUNING.hudTop-2},{x:side-138,y:side-36,w:138,h:36},{x:player.x-tile*1.5,y:player.y-tile*1.5,w:tile*3,h:tile*3}];
    all.forEach((a,i)=>{assert.ok(a.x>=0&&a.y>=0&&a.x+a.w<=side&&a.y+a.h<=side,label);assert.ok(a.h>=44&&a.w>=44,'big enough to tap');
      for(const b of [...all.slice(i+1),...taken])assert.ok(!crosses(a,b),`${label} ${JSON.stringify([a,b])}`);});
  }
});
test('a card stands on its target\'s side, level with it, in the same order from top to bottom',()=>{
  const tile=38,player={x:187.5,y:187.5},at=(x,y)=>({at:{x:player.x+x*tile,y:player.y+y*tile},h:44});
  const [east,west]=choiceLayout({player,tile,width:375,height:375,cards:[at(1,0),at(-1,0)]}).cards;
  assert.equal(east.side,'right');assert.equal(west.side,'left');assert.ok(Math.abs(east.y+22-player.y)<=1);assert.equal(east.link.x,east.x);assert.equal(west.link.x,west.x+west.w);
  const [low,high]=choiceLayout({player,tile,width:375,height:375,cards:[at(1,.5),at(1,-.5)]}).cards;assert.ok(high.y<low.y);
});
test('interact opens the cards rather than a menu, and pressing it again, Escape, another action or a tap elsewhere ends it',()=>{
  const source=sourceFamily('controller');
  assert.ok(source.includes("if(options.length)showChoices(options);"));assert.ok(!source.includes("modal(t('controller.interact.title')"));
  assert.ok(!source.includes('options[0]'),'a lone target neither acts at once nor renames the button (3.242.0)');
  assert.ok(source.includes("export function interact(){if(renderer.mode==='interact'){cancelAim();return;}"));
  assert.ok(source.includes("if(!choosing&&renderer.choices)hideChoices();"),'whatever changes the mode puts them away');
  assert.ok(source.includes("if(renderer.mode==='interact')cancelAim();"));assert.ok(source.includes("if(renderer.mode==='interact'){chooseAt(pos);return;}"));
});
