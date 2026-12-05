import type {BattleEvent,TurnStage} from '../../core/battle/types';
import type {FxContext} from './bolt-fx';
import art from './saint-dance-art.json';

// C12 Batch 1 VFX (ART-VFX-SAINT-DANCE-001 R1): Saint (Metta/Thiran) and Dancer (Lalin/Wila).
// Presentation only: every layer is planned from events the resolver actually emitted for the hero's own cast. Nothing is invented.
//  - Saint moves are strikes: `damage`/`dodge` on the real foes, then a thread from the struck foe(s) to each ally who really
//    received a `Damage becomes an ally’s life.` heal. No heal event, no thread. A dodge gets no body contact (the generic dodge cue stays).
//    The art notes picture Communion/Sharewound as ally-to-ally; the resolver makes both a foe strike with a conversion, so they are routed as that.
//  - Dancer moves (save v48 rework) paint only where their real events land: cadence on the ally it shielded or quickened, duet and deep
//    beat on the buffed ally, Rounddance a ring per shielded ally, closing step on each foe hit. Echofoot is the one trail strike.
export const SAINT_DANCE_ATLAS='saint-dance-fx';
export const saintDanceAtlasUrls=():[string,string]=>[`${import.meta.env.BASE_URL}assets/fx/saint_dance_fx.webp`,`${import.meta.env.BASE_URL}assets/fx/saint_dance_fx.json`];
export const saintSkills=['saintstrike','communion','saintarc','vowstrike','sharewound','lastlight'] as const;
export const danceSkills=['cadence','duet','rounddance','deepbeat','echofoot','closingstep'] as const;
// P03 Martial (Kael): until a Martial VFX family is painted, his fists reuse the Saint strike paintings on the real struck
// foes only (no heal, so no thread). Claude's art decision under the owner's 2026-11-04 delegation.
export const martialSkills=['gatherfist','releasefist','flowfist','circlefist','storedfist','perfectfist'] as const;
const MARTIAL_ALIAS:Record<typeof martialSkills[number],typeof saintSkills[number]>={gatherfist:'saintstrike',flowfist:'saintstrike',storedfist:'saintstrike',releasefist:'vowstrike',circlefist:'saintarc',perfectfist:'lastlight'};
const strikeKind=(skill:string):typeof saintSkills[number]|undefined=>(saintSkills as readonly string[]).includes(skill)?skill as typeof saintSkills[number]:(MARTIAL_ALIAS as Record<string,typeof saintSkills[number]>)[skill];
export const sdSkills=[...saintSkills,...danceSkills] as const;
export type SdSkill=typeof sdSkills[number];
export const isSdSkill=(action:string|undefined):action is SdSkill=>sdSkills.some(s=>s===action);
export type SdFxSkill=SdSkill|typeof martialSkills[number];
// Every skill this module paints (Saint/Dancer plus the borrowed Martial strikes).
export const isSdFx=(action:string|undefined):action is SdFxSkill=>isSdSkill(action)||martialSkills.some(s=>s===action);
export type SdSpot='hand'|'waist'|'feet';
export interface SdTarget {id:string;spot:SdSpot}
type Outcome='hit'|'blocked'|'dodged';
// stand: one layer on one anchor; link: thread/ribbon from the centroid of `from` to `at`.
export interface SdPiece {frame:string;mode:'stand'|'link';at:SdTarget;from?:SdTarget[];outcome:Outcome;/** raise the anchors by this fraction of a unit (low leg effects) */lift?:number;/** fraction of the span a link reaches */reach?:number;event?:BattleEvent}
export interface SdPlan {skill:SdFxSkill;casterId:string;prepare:SdTarget;peaks:SdPiece[];settles:SdPiece[];/** resolver events fully covered by the painted layers (no generic ring/slash on them) */events:BattleEvent[]}
export interface SdPoint {x:number;y:number;size:number;side:1|-1}
export type SdLookup=(id:string,spot:SdSpot)=>SdPoint|undefined;
export interface SdContexts {front:FxContext;back:FxContext}

export const SAINT_HEAL='Damage becomes an ally’s life.';
export const SHARE_HEAL='The wound is shared.';
const outcomeOf=(e:BattleEvent):Outcome=>e.type==='dodge'?'dodged':e.type==='damage'&&!e.amount?'blocked':'hit';
const CONTACT:Record<typeof saintSkills[number],string>={saintstrike:'saintstrike_peak',communion:'saintstrike_peak',sharewound:'saintstrike_peak',saintarc:'saintarc_peak',vowstrike:'vowstrike_peak',lastlight:'lastlight_peak'};
const LINK:Record<typeof saintSkills[number],string>={saintstrike:'saintstrike_settle',communion:'communion_settle',sharewound:'communion_settle',saintarc:'saintstrike_settle',vowstrike:'saintstrike_settle',lastlight:'saintstrike_settle'};

export function sdPlan(turn:TurnStage):SdPlan|undefined{
  if(turn.side!=='hero'||!isSdFx(turn.action)||turn.events.some(e=>e.type==='cancel'))return;
  const skill=turn.action,id=turn.actorId,own=turn.events.filter(e=>e.sourceId===id);
  const waist=(who:string):SdTarget=>({id:who,spot:'waist'}),feet=(who:string):SdTarget=>({id:who,spot:'feet'}),prepare:SdTarget={id,spot:'hand'};
  const hits=own.filter(e=>!!e.targetId&&(e.type==='damage'||e.type==='dodge'));
  // Saint rework (OD-66): shared wound is no hit. Corin's own HP loss keeps its generic cue; one thread runs from her to
  // the ally the resolver really healed.
  if(skill==='sharewound'){
    const gift=own.find(e=>e.type==='heal'&&e.text===SHARE_HEAL&&!!e.targetId);if(!gift)return;
    const paid=own.filter(e=>e.type==='damage'&&e.targetId===id);
    return {skill,casterId:id,prepare,peaks:[],settles:[{frame:LINK.sharewound,mode:'link',from:[waist(id)],at:waist(gift.targetId!),outcome:'hit',event:gift}],events:[...paid,gift]};
  }
  const kind=strikeKind(skill);
  if(kind){
    if(!hits.length)return;
    const struck=hits.filter(e=>e.type==='damage'),heals=own.filter(e=>e.type==='heal'&&e.text===SAINT_HEAL&&!!e.targetId);
    const sources=struck.map(e=>waist(e.targetId!));
    const peaks:SdPiece[]=struck.map(e=>({frame:CONTACT[kind],mode:'stand',at:waist(e.targetId!),outcome:outcomeOf(e),event:e}));
    const settles:SdPiece[]=struck.length&&kind==='vowstrike'?struck.map(e=>({frame:'vowstrike_settle',mode:'stand' as const,at:waist(e.targetId!),outcome:outcomeOf(e)})):[];
    if(struck.length)for(const h of heals)settles.push({frame:LINK[kind],mode:'link',from:sources,at:waist(h.targetId!),outcome:'hit',event:h});
    // OD-66: last light's ward lands on the allies the resolver really warded (one thread each, unless a heal thread is there).
    const wards=skill==='lastlight'?own.filter(e=>e.type==='buff'&&!!e.targetId):[];
    for(const w of wards)if(!heals.some(h=>h.targetId===w.targetId))settles.push({frame:LINK.lastlight,mode:'link',from:struck.length?sources:[waist(id)],at:waist(w.targetId!),outcome:'hit',event:w});
    return {skill,casterId:id,prepare,peaks,settles,events:[...struck,...(struck.length?heals:[]),...wards]};
  }
  // Dancer rework (save v48): each dance paints where its own real events land: cadence on the ally it shielded or
  // quickened, duet/deep beat on the ally given the buff, round dance on each shielded ally, closing step on each foe hit.
  const kinds:Record<string,readonly string[]>={cadence:['cooldown','barrier'],duet:['buff'],rounddance:['barrier'],deepbeat:['buff'],closingstep:['damage']};
  const cool=own.filter(e=>(kinds[skill]??[]).includes(e.type)&&!!e.targetId),who=[...new Set(cool.map(e=>e.targetId!))];
  if(skill==='echofoot'){
    if(!hits.length)return;
    const first=hits[0]!,dodged=first.type==='dodge';
    // One trail to the real foe; the spark lands only if the resolver emitted damage. A dodged echo stops short.
    const lift=.13,peaks:SdPiece[]=[{frame:'echofoot_peak',mode:'link',from:[feet(id)],at:feet(first.targetId!),outcome:outcomeOf(first),lift,reach:dodged?.62:1}];
    const settles:SdPiece[]=dodged?[]:[{frame:'echofoot_settle',mode:'link',from:[feet(id)],at:feet(first.targetId!),outcome:outcomeOf(first),lift,event:first}];
    return {skill,casterId:id,prepare:{id,spot:'feet'},peaks,settles,events:hits.filter(e=>e.type==='damage')};
  }
  if(!who.length)return;
  // The dancer's own beat gain/spend is shown by the prepare on the caster, so its generic cue is covered too.
  const events=[...cool,...own.filter(e=>e.type==='beat')];
  if(skill==='cadence')return {skill,casterId:id,prepare,peaks:who.map(w=>({frame:'cadence_peak',mode:'stand' as const,at:waist(w),outcome:'hit' as const})),settles:who.map(w=>({frame:'cadence_settle',mode:'stand' as const,at:waist(w),outcome:'hit' as const})),events};
  if(skill==='duet'){
    // A recipient other than the caster gets a ribbon from the caster; a caster-only recovery stays a still gather.
    const ribbon=(frame:string):SdPiece[]=>who.map(w=>w===id?{frame,mode:'stand',at:waist(w),outcome:'hit'}:{frame,mode:'link',from:[waist(id)],at:waist(w),outcome:'hit'});
    return {skill,casterId:id,prepare,peaks:ribbon('duet_peak'),settles:ribbon('duet_settle'),events};
  }
  if(skill==='rounddance'){
    // One ring at the soles of each ally who really recovered: the formation is two columns of up to three slots, so a single ring cannot enclose the team.
    // The `peak` painting is clipped by its source cell on both sides, so the clean `settle` ring serves as the whole cue.
    return {skill,casterId:id,prepare,peaks:who.map(w=>({frame:'rounddance_settle',mode:'stand' as const,at:feet(w),outcome:'hit' as const})),settles:[],events};
  }
  const name=skill==='deepbeat'?'deepbeat':'closingstep';
  return {skill,casterId:id,prepare,peaks:who.map(w=>({frame:`${name}_peak`,mode:'stand' as const,at:feet(w),outcome:'hit' as const})),settles:who.map(w=>({frame:`${name}_settle`,mode:'stand' as const,at:feet(w),outcome:'hit' as const})),events};
}

// Canvas widths (px of the 256px texture at a 390px game / 111px unit slot) from the art handoff. Links use `thick` (their height) instead.
const widths:Record<string,number>={
  saintstrike_prepare:42,communion_prepare:42,saintarc_prepare:46,vowstrike_prepare:46,sharewound_prepare:42,lastlight_prepare:50,
  cadence_prepare:38,duet_prepare:38,rounddance_prepare:40,deepbeat_prepare:34,echofoot_prepare:40,closingstep_prepare:38,
  saintstrike_peak:66,saintarc_peak:50,vowstrike_peak:82,vowstrike_settle:62,lastlight_peak:96,
  rounddance_settle:128,cadence_peak:76,cadence_settle:58,deepbeat_peak:70,deepbeat_settle:54,closingstep_peak:80,closingstep_settle:60};
const thick:Record<string,number>={saintstrike_settle:60,communion_settle:56,duet_peak:76,duet_settle:70,echofoot_peak:44,echofoot_settle:60};
// Floor rings sit behind the unit (back context) with a thin foreground rim, so they never cover faces or HP labels. Upright swirls/blooms (cadence, closing step)
// would vanish entirely behind an opaque sprite, so they stay in front, anchored below the face (waist/soles).
const BACK=new Set(['rounddance_settle','deepbeat_peak','deepbeat_settle']);
const RIM=new Set(['rounddance_settle','deepbeat_peak','deepbeat_settle']),RIM_ALPHA=.55;
// W8: Rounddance/Deepbeat read faint over the floor. Their foreground rim glows (additive, stronger) instead of a plain fainter copy.
const RIM_GLOW:Record<string,number>={rounddance_settle:.9,deepbeat_peak:.85,deepbeat_settle:.85};
const ADD=1; // Phaser.BlendModes.ADD
// W8: Duet's looped ribbon smeared when one painting spanned a long link (a top-slot dancer to a bottom-slot ally). A link longer
// than MAX_STRETCH of the painting's natural length is drawn as consecutive copies, each stretched at most that much; short links are unchanged.
const SEGMENTED=new Set(['duet_peak','duet_settle']),MAX_STRETCH=1.8,MAX_SEGMENTS=4;
// Rings behind the legs are drawn wider than the art suggestion so they stay readable around the soles.
const FLOOR_SCALE:Record<string,number>={rounddance_settle:1,deepbeat_peak:1.5,deepbeat_settle:1.5,closingstep_peak:1.15,closingstep_settle:1.15};
// Lastlight's burst is brief (art note: roughly the first tenth of the existing window); everything else holds through peak.
const BRIEF=new Set(['lastlight_peak']);
const REACH=240/256; // the painted content spans 8..248 of the 256px canvas
export const sdLayer=(frame:string):'front'|'back'=>BACK.has(frame)?'back':'front';

type Phase='prepare'|'peak'|'settle';
const centroid=(pts:(SdPoint|undefined)[]):SdPoint|undefined=>{
  const p=pts.filter((q):q is SdPoint=>!!q);if(!p.length)return;
  return {x:p.reduce((s,q)=>s+q.x,0)/p.length,y:p.reduce((s,q)=>s+q.y,0)/p.length,size:p[0]!.size,side:p[0]!.side};
};
function paint(ctxs:SdContexts,piece:SdPiece,phase:Phase,lookup:SdLookup):Phaser.GameObjects.Image|undefined{
  const frame=piece.frame,ctx=ctxs[sdLayer(frame)],pivot=(art as Record<string,number[]>)[frame]!;
  const at=(t:SdTarget)=>{const p=lookup(t.id,t.spot);return p&&piece.lift?{...p,y:p.y-piece.lift*p.size}:p;};
  const first=at(piece.at);if(!first)return;
  const img=ctx.scene.add.image(first.x,first.y,SAINT_DANCE_ATLAS,frame).setOrigin(pivot[0],pivot[1]);
  img.setData('sdFrame',frame).setData('sdPhase',phase).setData('songT',1).setData('sdScale',1);
  if(phase==='prepare')img.setData('songPrepare',true);
  let rim:Phaser.GameObjects.Image|undefined;
  const extra:Phaser.GameObjects.Image[]=[];
  const segment=(i:number)=>{
    while(extra.length<i){
      const seg=ctx.scene.add.image(first.x,first.y,SAINT_DANCE_ATLAS,frame).setOrigin(pivot[0],pivot[1]);
      seg.setData('sdSegment',true);ctx.add(seg);extra.push(seg);
    }
    return extra[i-1]!;
  };
  const follow=()=>{
    if(!img.active)return;
    const quiet=ctx.quiet?.9:1,local=(img.getData('songLocal') as (()=>{x:number;y:number})|undefined)?.(),pop=img.getData('sdScale') as number;
    const end=at(piece.at);if(!end)return;
    let x=end.x,y=end.y;
    if(piece.mode==='link'){
      const begin=centroid((piece.from??[]).map(at));if(!begin)return;
      const t=(img.getData('songT') as number)*(piece.reach??1),dx=end.x-begin.x,dy=end.y-begin.y,dist=Math.hypot(dx,dy),len=Math.max(14,dist*t),left=dx<0;
      const s=end.size/111,natural=img.width*REACH*(thick[frame]??60)/256*s;
      const count=SEGMENTED.has(frame)?Math.min(MAX_SEGMENTS,Math.max(1,Math.ceil(len/(natural*MAX_STRETCH)))):1,part=len/count;
      const sx=part/(img.width*REACH),sy=Math.min(Math.max(sx*.5,50/256*s),(thick[frame]??60)/256*s*1.9);
      const ux=dist?dx/dist:1,uy=dist?dy/dist:0;
      x=begin.x+ux*part/2;y=begin.y+uy*part/2;
      // Art points right; mirror for leftward travel and follow the real direction.
      const rotation=left?Math.atan2(-dy,-dx):Math.atan2(dy,dx);
      img.setScale(left?-sx:sx,sy*quiet).setRotation(rotation);
      for(let i=1;i<=Math.max(count-1,extra.length);i++){
        const seg=segment(i);seg.setVisible(i<count);
        seg.setPosition(begin.x+ux*part*(i+.5),begin.y+uy*part*(i+.5)).setScale(img.scaleX,img.scaleY).setRotation(rotation);
      }
    }else{
      const w=(widths[frame]??60)*(FLOOR_SCALE[frame]??1)*end.size/111/img.width*quiet;
      img.setScale(w*pop);
    }
    // Back layers live inside their unit's body: positions are then relative to the body origin.
    img.setPosition(x-(local?.x??0),y-(local?.y??0));
    if(rim?.active)rim.setPosition(x,y).setScale(img.scaleX,img.scaleY).setRotation(img.rotation).setAlpha(img.alpha*(RIM_GLOW[frame]??RIM_ALPHA));
  };
  if(SEGMENTED.has(frame)){
    // Copies share the painting's fade and tint; they never outlive it.
    const sync=()=>{if(!img.active){ctx.scene.events.off('postupdate',sync);return;}for(const seg of extra)if(seg.active){seg.alpha=img.alpha;seg.tintTopLeft=img.tintTopLeft;}};
    ctx.scene.events.on('postupdate',sync);img.once('destroy',()=>{ctx.scene.events.off('postupdate',sync);for(const seg of extra)seg.destroy();});
  }
  // Rings sit behind the sprite, so a fainter copy in front keeps a thin rim across the legs (art note: rear paint + narrow foreground rim).
  if(RIM.has(frame)&&!ctx.reduced&&ctxs.front!==ctx){
    rim=ctxs.front.scene.add.image(first.x,first.y,SAINT_DANCE_ATLAS,frame).setOrigin(pivot[0],pivot[1]);
    rim.setData('songRim',true);if(RIM_GLOW[frame])rim.setBlendMode(ADD);ctxs.front.add(rim);img.once('destroy',()=>rim?.destroy());
  }
  if(!ctx.reduced)img.setData('songFollow',follow);follow();ctx.add(img);
  if(piece.outcome==='blocked'&&phase!=='prepare')img.setTint(0x8addf5);
  return img;
}
export function sdPrepare(ctxs:SdContexts,turn:TurnStage,lookup:SdLookup,contactMs:number):boolean{
  const ctx=ctxs.front,plan=sdPlan(turn);if(!plan)return false;
  if(ctx.reduced)return true;
  const img=paint(ctxs,{frame:`${strikeKind(plan.skill)??plan.skill}_prepare`,mode:'stand',at:plan.prepare,outcome:'hit'},'prepare',lookup);if(!img)return true;
  img.setAlpha(.2);
  ctx.scene.tweens.add({targets:img,alpha:ctx.quiet?.56:.86,duration:Math.max(1,contactMs),onComplete:()=>img.destroy()});
  return true;
}
// Peak layers at the contact instant, settle layers (threads, ribbons, fragments) after; all fade inside the existing contact window.
export function sdContact(ctxs:SdContexts,plan:SdPlan,lookup:SdLookup,life:number):void{
  const ctx=ctxs.front,quiet=ctx.quiet,reduced=ctx.reduced,opacity=reduced?.76:quiet?.74:.98;
  const d=Math.max(1,Math.min(life,520));
  const make=(pieces:SdPiece[],phase:Phase)=>pieces.flatMap(p=>{
    const img=paint(ctxs,p,phase,lookup);if(!img)return [];
    const dim=p.outcome==='dodged'?.6:p.outcome==='blocked'?.7:1;
    return [{img,p,dim}];
  });
  const peaks=make(plan.peaks,'peak');
  for(const k of peaks)k.img.setAlpha(opacity*k.dim);
  if(reduced){
    // Still layers at their destination: peaks plus the heal/ribbon links that explain a real recipient. No travel, no pop.
    const stills=[...peaks,...make(plan.settles.filter(s=>s.mode==='link'),'settle')];
    for(const k of stills){k.img.setAlpha(opacity*k.dim);ctx.scene.tweens.add({targets:k.img,alpha:0,delay:Math.round(d*.45),duration:d,onComplete:()=>k.img.destroy()});}
    return;
  }
  const settles=make(plan.settles,'settle');
  for(const k of [...peaks,...settles]){
    // Links grow out from their source; contact layers pop in.
    if(k.p.mode==='link')k.img.setData('songT',0);else k.img.setData('sdScale',.8);
    if(k.img.getData('songFollow'))(k.img.getData('songFollow') as ()=>void)();
  }
  for(const k of settles)k.img.setAlpha(0);
  const all=[...peaks,...settles];if(!all.length)return;
  ctx.scene.tweens.add({targets:all[0]!.img,alpha:0,duration:d,onUpdate:t=>{
    const p=t.progress;
    for(const k of peaks)if(k.img.active){
      const brief=BRIEF.has(k.p.frame),linked=k.p.mode==='link';
      k.img.setData('sdScale',.8+.2*Math.min(1,p/.25));
      if(linked)k.img.setData('songT',Math.min(1,p/.5));
      const hold=brief?.12:settles.length?.45:.55,span=brief?.2:settles.length?.4:.45;
      k.img.alpha=opacity*k.dim*Math.max(0,1-Math.max(0,p-hold)/span);
    }
    for(const k of settles)if(k.img.active){
      if(k.p.mode==='link')k.img.setData('songT',Math.min(1,Math.max(0,(p-.12)/.5)));
      k.img.alpha=opacity*k.dim*Math.min(1,Math.max(0,(k.p.mode==='link'?p-.08:p-.3)/.2))*Math.max(0,1-Math.max(0,p-.8)/.2);
    }
  },onComplete:()=>{for(const k of all)k.img.destroy();}});
}
