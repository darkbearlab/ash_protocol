import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {THEMES,themeAt,resolveSprite} from '../src/themes.js';
import {Renderer} from '../src/renderer.js';
import {readPng,cell,spriteProblems} from './helpers/png.mjs';

test('module appearances override room themes; unknown themes and missing roles fall back safely',()=>{
  const g={rooms:[{x:0,y:0,w:10,h:10,visualTheme:'utility'}],props:[{type:'module',theme:'restroom',x:3,y:3}]};
  assert.equal(themeAt(g,{x:1,y:1}),'utility');assert.equal(themeAt(g,{x:3,y:3}),'sanitary');g.props[0].visualTheme='unknown';assert.equal(themeAt(g,{x:3,y:3}),'industrial');
  assert.deepEqual(resolveSprite('unknown','cover'),resolveSprite('industrial','cover'));assert.equal(resolveSprite('industrial','unknown'),null);
  THEMES.test={...THEMES.industrial,roles:{floor:2}};assert.deepEqual(resolveSprite('test','terminal'),resolveSprite('industrial','terminal'));delete THEMES.test;
});
test('terrain drawing uses the correct semantic atlas cell, quarter-turn rotation and falls back when missing',()=>{
  const calls=[],ctx={save(){},restore(){},translate(...args){calls.push(['translate',...args]);},rotate(a){calls.push(['rotate',a]);},drawImage(...args){calls.push(['draw',...args]);}},g={props:[],rooms:[]};
  const r={ctx,game:g,tile:38,terrainImages:new Map()},sprite=resolveSprite('industrial','door');
  assert.equal(Renderer.prototype.terrain.call(r,'door',{x:50,y:50},{x:1,y:1}),false);
  const image={complete:true,naturalWidth:128};r.terrainImages.set(sprite.url,image);assert.equal(Renderer.prototype.terrain.call(r,'door',{x:50.2,y:50.3},{x:1,y:1},38,1),true);
  assert.equal(ctx.imageSmoothingEnabled,false);assert.deepEqual(calls[1],['rotate',Math.PI/2]);assert.deepEqual(calls[2].slice(2,6),[64,96,32,32]);assert.equal(Renderer.prototype.terrain.call(r,'unknown',{x:50,y:50},{x:1,y:1}),false);
});
// 2026-12-21 (user): what the game reads, not how the file is encoded — no hash, colour count or depth is pinned (docs/PIXEL_ART.md).
test('sixteen 32px terrain sprites with hard edges, in a 128×128 atlas cached offline',async()=>{
  const base=new URL('../assets/pixel/terrain-v1/',import.meta.url),meta=JSON.parse(await readFile(new URL('manifest.json',base),'utf8'));assert.equal(Object.keys(meta.sprites).length,16);
  const atlas=readPng(await readFile(new URL('atlas.png',base)));assert.deepEqual([atlas.width,atlas.height],[128,128]);
  for(const name of Object.keys(meta.sprites)){const img=readPng(await readFile(new URL(`${name}.png`,base)));assert.deepEqual([img.width,img.height],[32,32],name);assert.deepEqual(spriteProblems(cell(img),{background:'any'}),[],name);}
  const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');assert.ok(sw.includes('./assets/pixel/terrain-v1/atlas.png'));assert.ok(sw.includes('./src/themes.js'));assert.ok(sw.includes('./src/traces.js'));
});
