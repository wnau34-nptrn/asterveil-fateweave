import { storageCap } from '../core/world/storage';
import { forgeTaskStatus } from './forge-task-status';
import { icon } from './icons';
import { preloadForgeStrike } from './forge-strike';
import { equipmentEffects } from './character-view';
import { salvageReason } from '../core/world/profile';
import type { EncounterDefinition, HeroDefinition } from '../core/battle/types';
import { enhancementInvestment, itemStats, salvageValue, affixPool, GEAR_SPECIALS, RARITIES } from '../core/world/equipment';
import { bankFits } from '../core/world/caps';
import { crystalRecipe, transferCandidate, transferReason, weaponBlueprint, weaponCraftCost, weaponCraftReason, enhancementCostTo, findItem, fuseMaterials, fuseReason, fusionRefund, itemLevelCap, itemLevelCost, raiseItemLevel, rerollReason, smeltMax, smeltReason } from '../core/world/forge';
import type { LobbyFeature, Gear, Item, MapDefinition, Profile } from '../core/world/types';
import { levelOf, starred } from '../core/world/world';
import { filteredEquipment, gearFilters, newGearFilters, changeGearFilter } from './gear-inventory';
import { characterStats, characterSkillMetric } from './character-metrics';
import { gearArt, itemArt } from './equip-art';
import { heroText, itemLines, itemName, rarityText, slotText, statName, specialText, setText } from './th';

interface ForgeHost {
  transfer(uid:number,index:number,donor:number,sourceIndex:number):void; craft(hero:string,level:number,crystal?:boolean):void; quest?():string; enhance(uid:number,target:number):void; fuse(uid:number,donors:number[]):void; level(uid:number,target:number):void; reroll(uid:number,index:number):void;
  salvage(uids:number[]):void; lock(uid:number):void; smelt(dust:number):void;
}
type Tab='develop'|'craft'|'recycle'|'smelt';
type Mode='enhance'|'level'|'fuse'|'reroll'|'transfer';
type DevelopmentMode=Mode;
type Service='craft'|'recycle'|'smelt';
interface ServiceOrder { tab:Service; before:Profile; fingerprint:string; uid:number; uids:number[]; hero:string; level:number; amount:number; crystal?:boolean; }
const tabs:Record<Tab,string>={develop:'พัฒนา',craft:'สร้างอาวุธ',recycle:'รีไซเคิล',smelt:'หลอมแร่'};
const modes:Record<Mode,string>={enhance:'ตีบวก',level:'เพิ่ม Lv',fuse:'หลอมสี',reroll:'ปรับค่า',transfer:'ถ่ายโอน'};
const forgeTasks:readonly {id:Mode|'craft'|'recycle'|'smelt';tab:Tab;mode?:Mode;label:string;description:string;glyph:Parameters<typeof icon>[0];feature?:LobbyFeature}[]=[
  {id:'enhance',tab:'develop',mode:'enhance',label:'ตีบวกอุปกรณ์',description:'เพิ่มขั้น + เพื่อเสริมพลังของชิ้นเดิม',glyph:'enhance'},
  {id:'level',tab:'develop',mode:'level',label:'เพิ่มเลเวลอุปกรณ์',description:'เพิ่ม Lv ทีละ 1 ภายในเพดานที่ปลดล็อก',glyph:'up',feature:'level'},
  {id:'fuse',tab:'develop',mode:'fuse',label:'เลื่อนความหายาก',description:'ใช้ของสีเดียวกันเป็นวัตถุดิบ · วัตถุดิบหายไป',glyph:'fuse',feature:'fuse'},
  {id:'reroll',tab:'develop',mode:'reroll',label:'สุ่มคุณสมบัติ',description:'สุ่มเปลี่ยนคุณสมบัติรอง 1 ช่อง',glyph:'reroll',feature:'fuse'},
  {id:'transfer',tab:'develop',mode:'transfer',label:'ถ่ายโอนคุณสมบัติ',description:'คัดลอกจากของต้นทาง · ของต้นทางหายไป',glyph:'forge',feature:'transfer'},
  {id:'craft',tab:'craft',label:'สร้างอาวุธ',description:'เลือกอาชีพและ Lv เพื่อสร้างอาวุธพร้อมใช้',glyph:'attack',feature:'craft'},
  {id:'recycle',tab:'recycle',label:'รีไซเคิลอุปกรณ์',description:'ทำลายชิ้นในคลังและรับวัตถุดิบคืน',glyph:'act-reset'},
  {id:'smelt',tab:'smelt',label:'แปรรูปแร่เป็นฝุ่น',description:'แลกแร่เป็นฝุ่นดาวตามอัตราของช่าง',glyph:'dust'},
];
// Presentation state only. Every destructive action needs a review against the same profile object.
// Random crafts expose possible outcomes, never invoke the RNG to produce a readonly forecast.
export class ForgeWorkbench {
  private tab:Tab='develop'; private mode:Mode='enhance'; private uid:number|undefined;
  private donors:number[]|undefined; private craftHero='';private craftLevel=1;private craftCrystal=false;private donorUid=0;private sourceIndex=0;
  // Owner 2026-12-04: enhance / level reach a goal in one commit (+1, +5 or as far as the bank pays); remembered per visit.
  private goal:'one'|'five'|'max'='one';
  // Recycling several pieces at once (owner 2026-12-04): the picked batch, in tap order.
  private recycleUids:number[]=[];
  private picker=true; private target=0; private index=0; private owner='all'; private hero='';
  private impactOpen=false; private filtersOpen=false;
  private filters=newGearFilters(); private source:Profile|undefined; private review=false;
  private staleReview=false; private detailsOpen=false; private readyScroll=0;
  private choosingTask=true;private taskReturn:{tab:Tab;mode:Mode;picker:boolean}|undefined;
  private success:{mode:DevelopmentMode;uid:number;from:number;to:number;ore:number;dust:number;before:Profile;after:Profile;index:number;sourceIndex:number;donors:number[]}|undefined;
  private serviceReview:ServiceOrder|undefined;
  private servicePending:ServiceOrder|undefined;
  private serviceSuccess:(ServiceOrder&{after:Profile;resultUid?:number;persisted:boolean})|undefined;
  constructor(private readonly map:MapDefinition,private readonly heroes:readonly HeroDefinition[],private readonly data:EncounterDefinition,private readonly host:ForgeHost){}
  remember(root:HTMLElement):void {const impact=root.querySelector<HTMLDetailsElement>('details.forge-impact'),filters=root.querySelector<HTMLDetailsElement>('.gear-extra-filters');if(impact)this.impactOpen=impact.open;if(filters)this.filtersOpen=filters.open;const details=root.querySelector<HTMLDetailsElement>('.forge-secondary-details');if(details)this.detailsOpen=details.open;const body=root.querySelector('.forge-enhancement-content');if(body&&!this.review)this.readyScroll=body.scrollTop;}
  open(uid?:number):void {this.visited=uid!==undefined||this.visited;this.donors=undefined;this.donorUid=0;this.uid=uid;this.picker=uid===undefined;this.tab='develop';this.mode='enhance';this.target=0;this.review=false;this.success=undefined;this.serviceSuccess=undefined;this.serviceReview=undefined;this.servicePending=undefined;this.staleReview=false;this.detailsOpen=false;this.readyScroll=0;this.choosingTask=uid===undefined;this.taskReturn=undefined;}
  // Owner 2026-12-04 (proposal item 4): reopening the forge from the camp returns to the last task (and its item, if it
  // still exists) instead of the task list; the first visit of a session still starts at the task list.
  private visited=false;
  resume():void{if(!this.visited){this.openTasks();return;}this.serviceSuccess=undefined;this.serviceReview=undefined;this.servicePending=undefined;this.review=false;this.success=undefined;this.staleReview=false;this.choosingTask=false;this.taskReturn=undefined;this.picker=this.tab==='develop'||this.tab==='recycle'?this.uid===undefined&&!this.recycleUids.length:this.picker;}
  openTasks():void{this.serviceSuccess=undefined;this.serviceReview=undefined;this.servicePending=undefined;this.choosingTask=true;this.taskReturn=undefined;this.review=false;this.success=undefined;}
  cancelReview():boolean{const was=this.review;this.review=false;this.serviceReview=undefined;return was;}
  get enhancementView():boolean{return this.developmentView&&this.mode==='enhance';}
  private get itemPicker():boolean{return this.tab==='develop'?this.picker||!this.uid:this.tab==='recycle'&&(this.picker||!this.uid&&!this.recycleUids.length);}
  // What a recycle order destroys: the ticked batch, or the one piece opened from the list.
  private get recycleList():number[]{return this.recycleUids.length&&!this.uid?[...this.recycleUids]:this.uid?[this.uid]:[];}
  private get smeltAmount():number{return Math.max(1,Math.floor(this.target)||1);}
  private tick(p:Profile,item:Item):string{const on=this.recycleUids.includes(item.uid),why=salvageReason(p,this.map,[item.uid]);return `<button id="forge-select-${item.uid}" data-forge="toggle" data-uid="${item.uid}" class="forge-tick" aria-pressed="${on}" aria-label="เลือก #${item.uid} ${itemName(item)} เพื่อรีไซเคิลพร้อมกัน${why?' · รีไซเคิลไม่ได้ (ล็อกหรือสวมอยู่)':''}"${why?' disabled':''}>${on?'✓':''}</button>`;}
  private batchBar(p:Profile):string{const n=this.recycleUids.length,all=this.recyclable(p).length;return `<div class="forge-batch-bar"><button id="forge-select-all" data-forge="${n?'select-none':'select-all'}" class="secondary"${!n&&!all?' disabled':''}>${n?'ล้างที่เลือก':`เลือกทั้งหมดที่รีไซเคิลได้ (${all})`}</button><button id="forge-recycle-many" data-forge="recycle-many" class="primary"${n?'':' disabled'}>${icon('act-reset')}รีไซเคิล ${n} ชิ้น</button></div><p class="camp-note">แตะช่องสี่เหลี่ยมเพื่อเลือกหลายชิ้น · แตะชื่อเพื่อดูทีละชิ้น · ของล็อก/สวมอยู่เลือกไม่ได้</p>`;}
  private recyclable(p:Profile):Item[]{return p.items.filter(i=>!salvageReason(p,this.map,[i.uid]));}
  private get developmentView():boolean{return !this.choosingTask&&this.tab==='develop'&&!this.itemPicker&&this.uid!==undefined;}
  private get reviewFocus():string{if(this.tab!=='develop')return 'forge-'+this.tab;return this.mode==='reroll'?'forge-reroll-'+this.index:'forge-'+this.mode;}
  get taskNavigation():boolean{return !this.choosingTask;}
  get scroll():number{return this.review?0:this.readyScroll;}
  backFromEnhancement():string|undefined{
    if(this.choosingTask&&this.taskReturn){const previous=this.taskReturn;this.tab=previous.tab;this.mode=previous.mode;this.picker=previous.picker;this.choosingTask=false;this.taskReturn=undefined;return 'forge-open-tasks';}
    if(!this.choosingTask&&this.cancelReview())return this.reviewFocus;
    if(!this.choosingTask&&this.itemPicker){if(this.uid){this.picker=false;return 'forge-change-item';}this.choosingTask=true;return this.tab==='develop'?'forge-mode-'+this.mode:'forge-tab-'+this.tab;}
    return;
  }
  get heading():string{
    if(this.choosingTask)return 'เลือกงานโรงตีเหล็ก';
    if(this.serviceSuccess)return 'ผล'+(this.serviceSuccess.tab==='craft'?'การสร้างอาวุธ':this.serviceSuccess.tab==='recycle'?'การรีไซเคิล':'การหลอมแร่');
    if(this.itemPicker)return this.tab==='recycle'?'เลือกอุปกรณ์รีไซเคิล':'เลือกอุปกรณ์ · '+(this.mode==='level'?'เพิ่มเลเวล':modes[this.mode]);
    if(this.tab!=='develop')return (this.review?'ตรวจรายการ':'')+(this.tab==='craft'?'สร้างอาวุธ':this.tab==='recycle'?'รีไซเคิลอุปกรณ์':'หลอมแร่เป็นฝุ่น');
    if(this.mode==='fuse')return this.success?'ผลเลื่อนความหายาก':this.review?'ตรวจรายการเลื่อนสี':'เลื่อนความหายาก';
    if(this.mode==='reroll')return (this.success?'ผลการ':this.review?'ตรวจรายการ':'')+'สุ่มคุณสมบัติ';
    if(this.mode==='transfer')return this.success?'ผลการถ่ายโอน':this.review?'ตรวจรายการถ่ายโอน':'ถ่ายโอนคุณสมบัติ';
    return this.mode==='level'?(this.success?'ผลการเพิ่มเลเวล':this.review?'ตรวจรายการเพิ่มเลเวล':'เพิ่มเลเวลอุปกรณ์'):'ตีบวกอุปกรณ์';
  }
  // Only committed forged events from the shell produce success feedback.
  enhanced(p:Profile,uid:number):void {
    this.developed(p,uid,'enhance');
  }
  leveled(p:Profile,uid:number):void{this.developed(p,uid,'level');}
  fused(p:Profile,uid:number):void{this.developed(p,uid,'fuse');}
  rerolled(p:Profile,uid:number):void{this.developed(p,uid,'reroll');}
  transferred(p:Profile,uid:number):void{this.developed(p,uid,'transfer');}
  private developed(p:Profile,uid:number,mode:DevelopmentMode):void{
    const before=this.source&&findItem(this.source,uid)?.item,after=findItem(p,uid)?.item;
    if(!this.developmentView||this.mode!==mode||this.uid!==uid||!before||!after||!this.source)return;
    this.success={mode,uid,from:mode==='level'?before.level:before.plus??0,to:mode==='level'?after.level:after.plus??0,ore:this.source.bank.ore-p.bank.ore,dust:this.source.bank.dust-p.bank.dust,before:this.source,after:p,index:this.index,sourceIndex:this.sourceIndex,donors:mode==='transfer'?[this.donorUid]:[...this.donors??[]]};this.readyScroll=0;this.staleReview=false;
  }
  // Called by the shell only after the matching event and persistence, using its canonical Profile.
  serviced(p:Profile,tab:Service,eventValue:number,persisted=true):void {
    const order=this.servicePending;if(!order||order.tab!==tab||this.tab!==tab)return;
    const resultUid=tab==='craft'?eventValue:undefined;
    if(tab==='craft'&&(!resultUid||!p.items.some(i=>i.uid===resultUid)))return;
    if(tab==='smelt'&&(eventValue!==order.amount||p.smelted-order.before.smelted!==eventValue))return;
    if(tab==='recycle'&&(eventValue!==order.uids.length||order.uids.some(uid=>findItem(p,uid))))return;
    this.serviceSuccess={...order,after:p,resultUid,persisted};this.servicePending=undefined;this.readyScroll=0;this.staleReview=false;
  }
  private serviceOrder(p:Profile):ServiceOrder {
    return {tab:this.tab as Service,before:p,fingerprint:JSON.stringify(p),uid:this.uid??0,uids:this.recycleList,hero:this.craftHero,level:this.craftLevel,amount:this.smeltAmount,...(this.craftCrystal?{crystal:true}:{})};
  }
  get selected():number|undefined{return this.uid;}
  click(b:HTMLButtonElement,p:Profile):string|undefined {
    const action=b.dataset.forge;if(!action||b.disabled)return;
    if(action==='strike'){
      // Bind the visible one-step cost to this exact profile/item/target. A detached or repeated
      // button cannot spend again, even if the shell synchronously renders the next step.
      if(!this.enhancementView||this.review||this.source!==p||Number(b.dataset.uid)!==this.uid)return;
      const item=findItem(p,this.uid!)?.item,target=Number(b.dataset.target),cost=item&&enhancementCostTo(this.map,item,target);
      if(!item||target<=(item.plus??0)||target!==this.target||!cost||p.bank.ore<cost.ore||p.bank.dust<cost.dust)return;
      b.disabled=true;this.host.enhance(this.uid!,target);return 'forge-success';
    }
    if(action==='goal'&&(b.dataset.goal==='one'||b.dataset.goal==='five'||b.dataset.goal==='max')){this.goal=b.dataset.goal;this.review=false;this.staleReview=false;if(this.mode==='level')this.success=undefined;return 'forge-goal-'+this.goal;}
    if(action==='smelt-amount'){this.target=Math.max(1,b.dataset.amount==='max'?smeltMax(p,this.map):Number(b.dataset.amount)||1);return 'forge-smelt-'+b.dataset.amount;}
    if(action==='toggle'){const id=Number(b.dataset.uid);this.recycleUids=this.recycleUids.includes(id)?this.recycleUids.filter(i=>i!==id):[...this.recycleUids,id];return 'forge-select-'+id;}
    if(action==='select-all'){this.recycleUids=this.recyclable(p).map(i=>i.uid);return 'forge-select-all';}
    if(action==='select-none'){this.recycleUids=[];return 'forge-select-all';}
    if(action==='recycle-many'&&this.recycleUids.length){this.uid=undefined;this.picker=false;return 'forge-recycle';}
    // A one-tap smelt already sent (or done) cannot be sent again by a repeat tap before the shell redraws.
    if(action==='review'&&this.tab==='smelt'&&(this.servicePending||this.serviceSuccess))return;
    if(action==='confirm'&&!this.review&&(this.success||this.serviceSuccess))return;
    if(action==='next-preview'){if(this.serviceSuccess?.tab==='recycle'){this.uid=undefined;this.picker=true;this.recycleUids=[];}this.serviceSuccess=undefined;this.success=undefined;this.review=false;this.readyScroll=0;return 'lobby-sheet-title';}
    if(action!=='confirm'){this.servicePending=undefined;this.serviceReview=undefined;this.serviceSuccess=undefined;this.review=false;this.staleReview=false;this.success=undefined;}
    if(action==='tasks'){this.taskReturn={tab:this.tab,mode:this.mode,picker:this.picker};this.choosingTask=true;return 'lobby-sheet-title';}
    if(action==='task'){
      const task=forgeTasks.find(t=>t.id===b.dataset.task);if(!task)return;
      this.visited=true;this.tab=task.tab;if(task.mode)this.mode=task.mode;this.choosingTask=false;this.taskReturn=undefined;this.picker=this.uid===undefined;this.target=0;this.detailsOpen=false;this.readyScroll=0;this.donors=undefined;this.donorUid=0;
      return task.tab==='craft'?'forge-craft-hero':task.tab==='smelt'?'forge-target':this.picker?'lobby-sheet-title':'forge-change-item';
    }
    if(action==='tab'&&Object.hasOwn(tabs,b.dataset.tab!)){this.target=0;this.tab=b.dataset.tab as Tab;this.picker=this.picker||this.uid===undefined;return 'forge-tab-'+this.tab;}
    if(action==='pick'){if(this.tab==='recycle')this.recycleUids=[];this.donors=undefined;this.donorUid=0;this.sourceIndex=0;this.uid=Number(b.dataset.uid);this.impactOpen=false;this.detailsOpen=false;this.readyScroll=0;this.picker=false;this.target=0;this.index=0;this.hero=findItem(p,this.uid)?.owner??'';return 'forge-change-item';}
    if(action==='picker'){this.picker=true;return this.tab==='develop'?'lobby-sheet-title':'forge-owner-filter';}
    if(action==='resume'&&this.uid&&findItem(p,this.uid)){this.picker=false;return 'forge-change-item';}
    if(action==='mode'&&Object.hasOwn(modes,b.dataset.mode!)){this.mode=b.dataset.mode as Mode;this.target=0;return 'forge-mode-'+this.mode;}
    if(action==='donor'){const id=Number(b.dataset.uid);this.donors??=[];this.donors=this.donors.includes(id)?this.donors.filter(i=>i!==id):[...this.donors,id];return 'forge-donor-'+id;}
    if(action==='recommend'){this.donors=fuseMaterials(p,this.map,this.uid!).map(i=>i.uid);return 'forge-recommend';}
    if(action==='lock'&&this.uid){this.host.lock(this.uid);return 'forge-lock';}
    if(action==='reset'){this.filters=newGearFilters();this.owner='all';return 'forge-gear-filter-set';}
    if(action==='cancel')return this.reviewFocus;
    // Smelting is fixed-rate and destroys nothing: its button confirms at once (owner 2026-12-04); the others review first.
    const smeltNow=action==='review'&&this.tab==='smelt';
    if(action==='review'){this.review=true;if(this.tab!=='develop')this.serviceReview=this.serviceOrder(p);if(!smeltNow)return 'forge-confirm';}
    if((action==='confirm'||smeltNow)&&(!this.review||this.source!==p)){this.review=false;this.staleReview=true;return this.reviewFocus;}
    if((action==='confirm'||smeltNow)&&this.review&&this.source===p){
      this.review=false;
      if(this.tab!=='develop'){
        const order=this.serviceReview;this.serviceReview=undefined;
        if(!order||order.fingerprint!==JSON.stringify(p)||order.tab!==this.tab||order.uid!==(this.uid??0)||order.hero!==this.craftHero||order.level!==this.craftLevel||!!order.crystal!==this.craftCrystal||order.amount!==this.smeltAmount||order.uids.join()!==this.recycleList.join()){this.staleReview=true;return this.reviewFocus;}
        const reason=order.tab==='craft'?weaponCraftReason(p,this.map,order.hero,order.level):order.tab==='recycle'?salvageReason(p,this.map,order.uids):this.smeltCapacityReason(p,order.amount)||smeltReason(p,this.map,order.amount);
        if(reason){this.staleReview=true;return this.reviewFocus;}
        this.servicePending=order;
        if(order.tab==='craft'){if(order.crystal)this.host.craft(order.hero,order.level,true);else this.host.craft(order.hero,order.level);}
        else if(order.tab==='recycle')this.host.salvage([...order.uids]);
        else this.host.smelt(order.amount);
        return 'forge-success';
      }
      if(this.uid&&findItem(p,this.uid)){
        if(this.mode==='enhance'){
          const item=findItem(p,this.uid)!.item,cost=enhancementCostTo(this.map,item,this.target);
          if(!cost||this.target<=(item.plus??0)||p.bank.ore<cost.ore||p.bank.dust<cost.dust)return 'forge-enhance';
          this.host.enhance(this.uid,this.target);return 'forge-success';
        }
        else if(this.mode==='level'){
          const item=findItem(p,this.uid)!.item,cost=itemLevelCost(this.map,item,this.target);
          if(!cost||this.target<=item.level||this.target>itemLevelCap(p,this.map)||p.bank.ore<cost.ore||p.bank.dust<cost.dust)return 'forge-level';
          this.host.level(this.uid,this.target);return 'forge-success';
        }
        else if(this.mode==='fuse'){
          if(fuseReason(p,this.map,this.uid,this.donors??[]))return this.reviewFocus;
          this.host.fuse(this.uid,[...this.donors??[]]);return 'forge-success';
        }
        else if(this.mode==='transfer'){
          if(transferReason(p,this.map,this.uid,this.index,this.donorUid,this.sourceIndex))return this.reviewFocus;
          this.host.transfer(this.uid,this.index,this.donorUid,this.sourceIndex);return 'forge-success';
        }
        else {
          if(rerollReason(p,this.map,this.uid,this.index))return this.reviewFocus;
          this.host.reroll(this.uid,this.index);return 'forge-success';
        }
      }
      return 'forge-change-item';
    }
    return 'forge-change-item';
  }
  change(c:HTMLSelectElement|HTMLInputElement):string {
    this.review=false;this.serviceReview=undefined;this.staleReview=false;
    if(c.id==='forge-preview-hero'){this.hero=c.value;return c.id;}
    this.success=undefined;this.serviceSuccess=undefined;
    if(c.dataset.gearFilter)changeGearFilter(this.filters,c);
    else if(c.id==='forge-owner-filter')this.owner=c.value;
    else if(c.id==='forge-target')this.target=Number(c.value);
    else if(c.id==='forge-affix')this.index=Number(c.value);
    else if(c.id==='forge-transfer-donor'){this.donorUid=Number(c.value);this.sourceIndex=0;}
    else if(c.id==='forge-transfer-source')this.sourceIndex=Number(c.value);
    else if(c.id==='forge-craft-hero')this.craftHero=c.value;
    else if(c.id==='forge-craft-level')this.craftLevel=Number(c.value);
    else if(c.id==='forge-craft-recipe')this.craftCrystal=c.value==='crystal';
    return c.id;
  }
  // Lobby systems by chapter (A3): `open` says which forge modes and tabs are open yet.
  render(p:Profile,open:(f:LobbyFeature)=>boolean=()=>true):string {
    preloadForgeStrike();
    if(this.success&&this.success.after!==p)this.success=undefined;
    if(this.serviceSuccess&&this.serviceSuccess.after!==p)this.serviceSuccess=undefined;
    const modeFeature:Partial<Record<Mode,LobbyFeature>>={level:'level',fuse:'fuse',reroll:'fuse',transfer:'transfer'};
    const modeOpen=(m:Mode)=>{const f=modeFeature[m];return !f||open(f);};
    if(!modeOpen(this.mode))this.mode='enhance';if(this.tab==='craft'&&!open('craft'))this.tab='develop';
    if(this.source!==p){if(this.review)this.staleReview=true;this.review=false;this.serviceReview=undefined;this.donors=undefined;this.donorUid=0;this.source=p;}
    if(this.serviceSuccess)return this.servicePage(p);
    if(this.uid&&!findItem(p,this.uid)){this.uid=undefined;this.picker=true;}
    if(this.recycleUids.length&&!this.serviceSuccess)this.recycleUids=this.recycleUids.filter(uid=>p.items.some(i=>i.uid===uid));
    const bank=`<div class="forge-bank" aria-label="ทรัพยากร แร่ดาว ${p.bank.ore} ฝุ่นดาว ${p.bank.dust} เศษกลาง ${p.bank.shard}"><span class="ui-pill">${itemArt('ore')}แร่ ${p.bank.ore}</span><span class="ui-pill">${itemArt('dust')}ฝุ่น ${p.bank.dust}</span><span class="ui-pill">${itemArt('shard')}เศษกลาง ${p.bank.shard}</span></div>`;
    if(this.choosingTask)return this.launcher(p,open,bank);
    if(this.itemPicker)return `<section class="forge-workbench forge-launcher forge-picker" data-tab="${this.tab}" data-mode="${this.mode}"><div id="forge-body" role="region" aria-label="เลือกอุปกรณ์">${bank}${this.items(p)}</div>${this.frameTrim()}</section>`;
    if(this.developmentView){
      const {item,owner}=findItem(p,this.uid!)!;
      return this.mode==='transfer'?this.transfer(p,item,owner):this.mode==='fuse'||this.mode==='reroll'?this.randomDevelopmentPage(p,item,owner):this.enhancementPage(p,item,owner);
    }
    return this.servicePage(p);
  }
  private frameTrim():string{return `<div class="forge-frame-trim" aria-hidden="true">${['tl','tr','bl','br'].map(c=>`<i class="corner ${c}"></i>`).join('')}<i class="edge-h top"></i><i class="edge-h bottom"></i><i class="edge-v left"></i><i class="edge-v right"></i></div>`;}
  private launcher(p:Profile,open:(f:LobbyFeature)=>boolean,bank:string):string {
    const chosen=this.uid?findItem(p,this.uid):undefined;
    const selected=chosen?`<section class="forge-launcher-item" aria-label="อุปกรณ์ที่เลือก">${gearArt(chosen.item)}<div><small>ชิ้นที่เลือกไว้สำหรับงานพัฒนา</small><b>${itemName(chosen.item)}</b><small>Lv${chosen.item.level} · +${chosen.item.plus??0} · ${chosen.owner?`สวมอยู่: ${heroText[chosen.owner]!.name}`:'ในคลัง'}</small></div></section>`:'';
    return `<section class="forge-workbench forge-launcher" data-task-launcher="true"><div id="forge-body" role="region" aria-label="งานโรงตีเหล็ก"><p class="forge-launcher-copy">เลือกสิ่งที่ต้องการทำ · การเปิดดูยังไม่ใช้ทรัพยากร</p>${selected}${bank}<div class="forge-task-grid">${forgeTasks.map(task=>{
      const enabled=!task.feature||open(task.feature),id=task.mode?'forge-mode-'+task.mode:'forge-tab-'+task.tab;
      // UX audit P1-5: a state chip from the forge's own rule checks (can do now / what is missing / nothing to work on).
      const state=enabled?forgeTaskStatus(p,this.map,task.id):{state:'locked',text:'ยังไม่ปลดล็อก'};
      return `<button id="${id}" data-forge="task" data-task="${task.id}" class="forge-task-card" data-primary="${task.id==='enhance'||task.id==='level'}"${state?` data-state="${state.state}"`:''}${enabled?'':' disabled'}>${icon(task.glyph)}<span><b>${task.label}</b><small>${task.description}</small>${state?`<small class="forge-task-state">${state.text}</small>`:''}</span></button>`;
    }).join('')}</div>${this.host.quest?`<details class="forge-quests"><summary>งานของช่างตีเหล็ก</summary>${this.host.quest()}</details>`:''}</div>${this.frameTrim()}</section>`;
  }
  private items(p:Profile):string {
    const all=[...p.items.map(item=>({key:'owned:'+item.uid,item,label:'ในคลัง',owner:''})),...Object.entries(p.members).flatMap(([owner,m])=>Object.values(m.gear??{}).map(item=>({key:'owned:'+item!.uid,item:item!,label:'สวมอยู่: '+heroText[owner]!.name,owner})))];
    const entries=filteredEquipment(all,this.filters).filter(e=>{const owner=all.find(v=>v.key===e.key)!.owner;return (this.owner==='all'||(this.owner==='bag'?!owner:owner===this.owner))&&(this.tab!=='recycle'||!owner);});
    return `${this.uid&&findItem(p,this.uid)?'<button id="forge-resume" data-forge="resume" class="secondary">← กลับชิ้นที่เลือก</button>':''}${this.tab==='develop'&&this.host.quest?`<details class="forge-quests"><summary>งานของช่างตีเหล็ก</summary>${this.host.quest()}</details>`:''}<h3>${this.tab==='recycle'?'เลือกชิ้นที่จะรีไซเคิล':this.mode==='level'?'เลือกอุปกรณ์เพื่อเพิ่มเลเวล':'เลือกอุปกรณ์ที่จะพัฒนา'}</h3><p class="camp-note">${this.tab==='recycle'?'ชิ้นที่เลือกจะหายไป รวมพลังบอสถ้ามี · ตรวจยอดคืนก่อนยืนยัน · ของสวมอยู่ต้องถอดก่อน':'แตะชิ้นที่ต้องการสำหรับงานนี้ · ยังไม่ใช้ทรัพยากร · เปลี่ยนงานได้โดยคงชิ้นที่เลือก'}</p><label class="forge-label">ตำแหน่งอุปกรณ์<select id="forge-owner-filter"><option value="all"${this.owner==='all'?' selected':''}>ทั้งหมด</option><option value="bag"${this.owner==='bag'?' selected':''}>ในคลัง</option>${p.company.map(id=>`<option value="${id}"${this.owner===id?' selected':''}>สวมอยู่: ${heroText[id]!.name}</option>`).join('')}</select></label>${gearFilters(this.filters,'forge-').replace('<details class="gear-extra-filters">',`<details class="gear-extra-filters"${this.filtersOpen?' open':''}>`)}<p class="camp-note">${entries.length}/${all.length} ชิ้น · รูปกุญแจระบุของที่ล็อก</p>${this.tab==='recycle'?this.batchBar(p):''}<ul class="forge-list${this.tab==='recycle'?' forge-list-batch':''}">${entries.map(e=>`<li data-rarity="${e.item.rarity}">${this.tab==='recycle'?this.tick(p,e.item):''}<button id="forge-item-${e.item.uid}" data-forge="pick" data-uid="${e.item.uid}" class="forge-pick" aria-pressed="${this.uid===e.item.uid}">${gearArt(e.item)}<b>${itemName(e.item)} Lv${e.item.level} +${e.item.plus??0}${e.item.locked?' · 🔒':''}</b><small>${e.label} · ${itemLines(this.map.equipment,e.item).join(' · ')}</small></button></li>`).join('')}</ul>${entries.length?'':'<p class="camp-note">ไม่พบของตามตัวกรอง</p>'}`;
  }
  private enhancementPage(p:Profile,item:Item,owner:string|undefined):string {
    const leveling=this.mode==='level',operation=leveling?'เพิ่มเลเวล':'ตีบวก';
    const step=(value:number)=>leveling?`Lv${value}`:`+${value}`;
    const current=leveling?item.level:item.plus??0,cap=leveling?itemLevelCap(p,this.map):this.map.equipment.forge.plusCap[item.rarity]!;
    this.target=this.goalTarget(p,item,leveling,current,cap);
    const lastStrike=!leveling&&this.success?.uid===item.uid&&this.success.mode==='enhance'?this.success:undefined;
    const receipt=leveling&&this.success?.uid===item.uid&&this.success.mode===this.mode?this.success:undefined;
    const before=receipt?findItem(receipt.before,item.uid)!.item:item;
    const cost=current>=cap?undefined:leveling?itemLevelCost(this.map,item,this.target):enhancementCostTo(this.map,item,this.target);
    const next=receipt?item:!cost?item:leveling?{...item,level:this.target}:{...item,plus:this.target};
    const previewProfile=receipt?.before??p,paid=enhancementInvestment(this.map,item),levelPaid=item.levelInvestment??{ore:0,dust:0};
    const reasons=cost?[p.bank.ore<cost.ore?`แร่ดาวขาด ${cost.ore-p.bank.ore}`:'',p.bank.dust<cost.dust?`ฝุ่นดาวขาด ${cost.dust-p.bank.dust}`:''].filter(Boolean):[];
    if(leveling&&cost&&!reasons.length&&raiseItemLevel(p,this.map,item.uid,this.target).event.type==='blocked')reasons.push('ไม่สามารถเพิ่มเลเวลได้ · ตรวจข้อมูลอุปกรณ์ใหม่');
    const completed=lastStrike??receipt;
    const result=completed?`<p id="forge-success" class="forge-success" role="status" tabindex="-1">${icon('check')}${operation}สำเร็จ ${step(completed.from)} → ${step(completed.to)}<small>ใช้แร่ ${completed.ore} · ฝุ่น ${completed.dust} · คงเหลือ แร่ ${p.bank.ore} · ฝุ่น ${p.bank.dust}</small></p>`:'';
    const resource=(label:string,glyph:'ore'|'dust',used:number,available:number,committed=false)=>`<div class="forge-resource${!committed&&available<used?' shortage':''}"><b>${itemArt(glyph)}${label} · ${committed?'ใช้แล้ว':'ใช้'} ${used}</b><span>${committed?'เหลือ':'มี'} ${available}${!committed&&available<used?` · ขาด ${used-available}`:''}</span></div>`;
    const resources=receipt?resource('แร่','ore',receipt.ore,p.bank.ore,true)+resource('ฝุ่น','dust',receipt.dust,p.bank.dust,true):cost?resource('แร่','ore',cost.ore,p.bank.ore)+resource('ฝุ่น','dust',cost.dust,p.bank.dust):'<div class="forge-resource"><b>ถึงเพดาน</b><span>ไม่มีขั้นถัดไป</span></div><div class="forge-resource"><b>ไม่ใช้วัสดุ</b><span>ในสถานะนี้</span></div>';
    const status=receipt?'ยอดคงเหลือหลังยืนยัน':!cost?'เลือกอุปกรณ์ชิ้นอื่นเพื่อพัฒนาต่อ':reasons.length?reasons.join(' · '):this.review?'ยังไม่ใช้ทรัพยากร · ตรวจรายการก่อนยืนยัน':`คงเหลือ แร่ ${p.bank.ore-cost.ore} · ฝุ่น ${p.bank.dust-cost.dust}`;
    const strike=`<button id="forge-enhance" data-forge="strike" data-uid="${item.uid}" data-target="${this.target}" class="primary"${reasons.length?' disabled':''}>${icon('enhance')}ตีบวก ${step(this.target)}</button>`;
    const actions=!leveling&&cost?strike:receipt?'<button id="forge-next-preview" data-forge="next-preview" class="primary">ดูขั้นถัดไป</button>':!cost?'<button id="forge-change-item-cap" data-forge="picker" class="primary">เลือกอุปกรณ์อื่น</button>':this.review?`<button id="forge-cancel" data-forge="cancel" class="secondary">กลับไปแก้ไข</button><button id="forge-confirm" data-forge="confirm" class="primary"${reasons.length?' disabled':''}>${icon(leveling?'up':'enhance')}ยืนยัน${operation} ${step(this.target)}</button>`:`<button id="${leveling?'forge-level':'forge-enhance'}" data-forge="review" class="primary"${reasons.length?' disabled':''}>${icon(leveling?'up':'enhance')}ตรวจรายการ${operation} ${step(this.target)}</button>`;
    const footer=`<div class="forge-footer forge-enhancement-dock"><div class="forge-cost-summary"><div id="forge-cost" class="forge-resources">${resources}</div><p class="forge-cost-status${reasons.length&&!receipt?' forge-reason':''}" role="status">${status}</p></div><div class="forge-footer-buttons">${actions}</div></div>`;
    const tools=this.review||receipt?`<small>${this.review?'ตรวจชิ้นที่เลือก':'ผลที่ยืนยันแล้ว'}</small>`:`<div class="forge-item-tools"><button id="forge-change-item" data-forge="picker" class="secondary">เปลี่ยนอุปกรณ์</button><button id="forge-lock" data-forge="lock" class="secondary" aria-label="${item.locked?'ปลดล็อก':'ล็อก'}อุปกรณ์" aria-pressed="${!!item.locked}">${icon(item.locked?'act-unlock':'act-lock')}</button></div>`;
    const itemDetails=this.itemComparison(before,next);
    const eligible=p.company.filter(id=>item.slot!=='weapon'||item.hero===id),trial=owner??(eligible.includes(this.hero)?this.hero:eligible[0]);
    const heroDetails=trial?`${owner?'':`<label class="forge-label">ทดลองผลกับ<select id="forge-preview-hero">${eligible.map(id=>`<option value="${id}"${id===trial?' selected':''}>${heroText[id]!.name}</option>`).join('')}</select></label>`}${this.heroImpact(previewProfile,trial,{...previewProfile.members[trial]!.gear,[item.slot]:before},{...previewProfile.members[trial]!.gear,[item.slot]:next},owner?'เทียบเมื่อใช้ชิ้นนี้ก่อน–หลังพัฒนา':'ทดลองผลเมื่อสวมชิ้นนี้ · ยังไม่ได้สวมใส่',false,true)}`:'';
    const summary=owner?this.heroSummary(previewProfile,owner,before,next):this.comparisonSummary('ผลต่ออุปกรณ์',Object.entries(itemStats(this.map.equipment,before)).map(([id,value])=>({name:statName[id as keyof ReturnType<typeof itemStats>],value,unit:''})),Object.entries(itemStats(this.map.equipment,next)).map(([id,value])=>({name:statName[id as keyof ReturnType<typeof itemStats>],value,unit:''})));
    const unlocks=this.map.equipment.forge.itemLevel.unlocks;
    const levelRules=leveling?`<section class="forge-level-rules"><h4>เพดานและสิ่งที่คงเดิม</h4><p>เพดานถาวร Lv${cap} · ชนะหัวหน้าทุ่ง → Lv${unlocks[0]!.cap} · หัวหน้าพงหนาม → Lv${unlocks[1]!.cap} · โกเลมหรือจบแนวรอยแยก → Lv${unlocks[2]!.cap} · บันทึกเมื่อกลับค่าย</p><p>เพิ่มได้หลาย Lv ในครั้งเดียว · เซ็ต สี คุณภาพ คุณสมบัติ และ + คงเดิม · คืนทุนเพิ่มเลเวล 100% เมื่อรีไซเคิลหรือใช้เป็นวัตถุดิบหลอม</p></section>`:'';

    return `<section class="forge-workbench forge-enhancement${leveling?' forge-level':''}" data-review="${this.review}" data-receipt="${!!receipt}" data-tab="develop" data-mode="${this.mode}"><div id="forge-body" role="region" aria-label="${operation}อุปกรณ์"><div class="forge-enhancement-content">${result}${this.staleReview?'<p class="forge-reason forge-stale" role="status">ข้อมูลเปลี่ยนแล้ว · ตรวจรายการใหม่ก่อนยืนยัน</p>':''}<div class="forge-item-head" data-rarity="${item.rarity}"><div class="forge-art-tile">${gearArt(item)}<span>${step(current)}</span></div><div><b>${itemName(item)}</b><small>${slotText[item.slot]} · Lv${item.level} · ${rarityText[item.rarity]} · +${item.plus??0}</small><small>${owner?`สวมอยู่: ${heroText[owner]!.name}`:'ในคลัง · ไม่มีผู้สวม'}</small>${tools}</div></div><section class="forge-step"><h3>${receipt?`${step(receipt.from)} → ${step(receipt.to)}`:current>=cap?`${step(current)} · ${leveling?'ถึงเพดาน':'ขั้นสูงสุด'}`:`${step(current)} → ${step(this.target)}`}</h3>${leveling?`<small class="forge-level-cap">เพดานที่ปลดล็อก Lv${cap}</small>`:''}<p><span class="forge-step-caption">${receipt?'สำเร็จแล้ว · ตรวจผลก่อนทำขั้นต่อไป':cost?`สำเร็จแน่นอน · ${this.target-current} ${leveling?'Lv':'ขั้น'}ในครั้งเดียว`:leveling?'ถึงหรือสูงกว่าเพดานที่ปลดล็อกแล้ว':'ถึงเพดานของอุปกรณ์ชิ้นนี้'}</span></p></section>${this.review||receipt?'':this.goalPicker(p,item,leveling,current,cap)}${!cost&&!receipt?`<section class="forge-hero-preview"><h4>${leveling?'ถึงเพดานที่ปลดล็อกแล้ว':'ขั้นสูงสุดแล้ว'}</h4><p>เลือกอุปกรณ์ชิ้นอื่นเพื่อพัฒนาต่อ</p></section>`:summary}<details class="forge-secondary-details"${this.detailsOpen?' open':''}><summary>รายละเอียดและการคืนทุน</summary>${levelRules}${itemDetails}${heroDetails}<section class="forge-investment"><h4>การคืนทุน</h4><p>คุณสมบัติรองคงเดิม · ทุนตีบวกที่คืนได้ตอนรีไซเคิล: แร่ ${paid.ore} · ฝุ่น ${paid.dust}</p><p>ทุนเพิ่มเลเวลที่คืนได้: แร่ ${levelPaid.ore} · ฝุ่น ${levelPaid.dust}</p></section></details></div>${footer}</div>${this.frameTrim()}</section>`;
  }
  private comparisonSummary(title:string,before:readonly {name:string;value:number;unit:string}[],after:readonly {name:string;value:number;unit:string}[]):string {
    const changed=before.flatMap(v=>{const n=after.find(a=>a.name===v.name);return n&&n.value!==v.value?[{v,n}]:[];});
    return `<section class="forge-hero-preview"><h4>${title}</h4>${changed.length?`<table class="comparison-table"><caption class="sr-only">ค่าก่อนและหลังพัฒนา</caption><thead><tr><th>ค่า</th><th>ก่อน</th><th>หลัง</th><th>ต่าง</th></tr></thead><tbody>${changed.map(({v,n})=>`<tr><th>${v.name}</th><td data-label="ก่อน">${v.value}${v.unit}</td><td data-label="หลัง">${n.value}${n.unit}</td><td data-label="ต่าง" class="${n.value>v.value?'gain':'loss'}">${n.value>v.value?'+':''}${n.value-v.value}${v.unit}</td></tr>`).join('')}</tbody></table>`:'<p>ค่าสถานะรวมเท่าเดิมในขั้นนี้</p>'}<small>ค่าพื้นฐานก่อนเงื่อนไขต่อสู้</small></section>`;
  }
  private heroProjection(p:Profile,id:string,gear:Gear,newGear:Gear) {
    const m=p.members[id]!,base=this.heroes.find(h=>h.id===id)!,lv=levelOf(this.map,p);
    const h=starred(base,m.stars,this.map,lv,m.talents,gear,m),n=starred(base,m.stars,this.map,lv,m.talents,newGear,m);
    const state={members:{...p.members,[id]:{...m,gear}},roster:p.party,hp:{[id]:h.maxHp},campXp:p.campXp},newState={...state,members:{...p.members,[id]:{...m,gear:newGear}},hp:{[id]:n.maxHp}};
    return {h,n,state,newState,old:characterStats(state,this.map,h,this.data),proposed:characterStats(newState,this.map,n,this.data)};
  }
  private heroSummary(p:Profile,id:string,before:Item,next:Item):string {
    const {old,proposed}=this.heroProjection(p,id,{...p.members[id]!.gear,[before.slot]:before},{...p.members[id]!.gear,[next.slot]:next});
    return this.comparisonSummary(`ผลต่อ${heroText[id]!.name}`,old,proposed);
  }
  private itemComparison(item:Item,next:Item):string {
    const before=itemStats(this.map.equipment,item),after=itemStats(this.map.equipment,next);
    return `<section class="forge-result compare-card"><h4>ค่าอุปกรณ์ก่อน–หลัง</h4><table class="comparison-table forge-stat-preview"><thead><tr><th>ค่า</th><th>ก่อน</th><th>หลัง</th><th>ต่าง</th></tr></thead><tbody>${[...new Set([...Object.keys(before),...Object.keys(after)])].map(key=>{const id=key as keyof typeof before,v=before[id]??0,n=after[id]??0;return `<tr><th>${statName[id]}</th><td data-label="ก่อน">${v}</td><td data-label="หลัง">${n}</td><td data-label="ต่าง" class="${n>v?'gain':n<v?'loss':''}">${n>v?'+':''}${n-v||'–'}</td></tr>`;}).join('')}</tbody></table></section>`;
  }
  private statPreview(p:Profile,item:Item,next:Item,owner?:string,compact=false):string {
    const before=itemStats(this.map.equipment,item),after=itemStats(this.map.equipment,next);
    const diff=(k:keyof typeof before)=>(after[k]??0)-(before[k]??0);
    let html=`<section class="forge-result compare-card"><h4>ผลลัพธ์</h4><table class="comparison-table forge-stat-preview"><caption>ค่าอุปกรณ์ก่อน–หลัง</caption><thead><tr><th>ค่า</th><th>ปัจจุบัน</th><th>หลังพัฒนา</th><th>ต่าง</th></tr></thead><tbody>${[...new Set([...Object.keys(before),...Object.keys(after)])].map(k=>{const stat=k as keyof typeof before,d=diff(stat);return `<tr${d?'':' class="same"'}><th>${statName[stat]}</th><td data-label="ก่อน">${before[stat]??0}</td><td data-label="หลัง">${after[stat]??0}</td><td data-label="ต่าง" class="${d>0?'gain':d<0?'loss':''}">${d>0?'▲ '+d:d<0?'▼ '+-d:'–'}</td></tr>`;}).join('')}</tbody></table></section>`;
    const ids=p.company.filter(id=>item.slot!=='weapon'||item.hero===id),id=owner??(ids.includes(this.hero)?this.hero:ids[0]);if(!id)return html;
    if(!owner)html+=`<label class="forge-label">ทดลองผลกับ<select id="forge-preview-hero">${ids.map(c=>`<option value="${c}"${c===id?' selected':''}>${heroText[c]!.name}</option>`).join('')}</select></label>`;
    const impact=this.heroImpact(p,id,{...p.members[id]!.gear,[item.slot]:item},{...p.members[id]!.gear,[item.slot]:next},'เทียบเมื่อใช้ชิ้นนี้ก่อน–หลังพัฒนา',compact);
    return compact?impact+`<details class="forge-item-stats"><summary>ค่าอุปกรณ์ก่อน–หลัง</summary>${html}</details>`:html+impact;
  }
  private heroImpact(p:Profile,id:string,gear:Gear,newGear:Gear,caption:string,compact=false,expanded=false):string {
    const {h,n,state,newState,old,proposed}=this.heroProjection(p,id,gear,newGear);
    const summary=compact?`<section class="forge-hero-preview"><h4>ผลต่อ${heroText[id]!.name}</h4><table class="comparison-table"><caption class="sr-only">ค่าสถานะก่อนและหลังตีบวก</caption><thead><tr><th>ค่า</th><th>ก่อน</th><th>หลัง</th><th>ต่าง</th></tr></thead><tbody>${old.filter((v,i)=>v.value!==proposed[i]!.value).map(v=>{const next=proposed.find(n=>n.id===v.id)!;return `<tr><th>${v.name}</th><td>${v.value}${v.unit}</td><td>${next.value}${v.unit}</td><td class="${next.value>v.value?'gain':'loss'}">${next.value>v.value?'▲ +':'▼ '}${next.value-v.value}${v.unit}</td></tr>`;}).join('')||'<tr><td colspan="4">ค่าสถานะรวมเท่าเดิมในขั้นนี้</td></tr>'}</tbody></table><small>ค่าพื้นฐานก่อนเงื่อนไขต่อสู้ · เทียบเมื่อใช้ชิ้นนี้</small></section>`:'';
    const effects=this.tab==='craft'?`<h4>เซ็ตและพลังพิเศษก่อน–หลัง</h4><p class="camp-note">ผลตามเงื่อนไขไม่รวมในพลังพื้นฐานด้านบน</p><div class="comparison-effects"><section><h4>สวมอยู่</h4><ul>${equipmentEffects(state,this.map,h)}</ul></section><section><h4>ถ้าใส่อาวุธนี้</h4><ul>${equipmentEffects(newState,this.map,n)}</ul></section></div>`:'';
    return summary+`${expanded?'<section class="forge-impact"><h4>ผลต่อ'+heroText[id]!.name+'และสกิล</h4>':`<details class="forge-impact"${this.impactOpen?' open':''}><summary>ผลต่อ${heroText[id]!.name}และสกิล</summary>`}<p class="camp-note">${caption} · ค่ายแสดงเลือดพร้อมออกเดินทาง · พลังพื้นฐานก่อนเงื่อนไขต่อสู้</p><table class="comparison-table"><thead><tr><th>ค่า</th><th>ก่อน</th><th>หลัง</th></tr></thead><tbody>${old.map((v,i)=>`<tr><th>${v.name}</th><td>${v.value}${v.unit}</td><td>${proposed[i]!.value}${v.unit}</td></tr>`).join('')}</tbody></table><ul class="forge-skills">${h.actions.map(a=>{const v=characterSkillMetric(a,h,this.data),w=characterSkillMetric(a,n,this.data);return `<li>${this.data.skills[a].name}: ${v.value===undefined?'ผลพิเศษ · ค่าพลังคงเดิม':`${v.label} ${v.value} → ${w.value}`}${v.secondary?` · ${v.secondary.label} ${v.secondary.value} → ${w.secondary!.value}`:''}</li>`;}).join('')}</ul>${effects}${expanded?'</section>':'</details>'}`;
  }
  // Describe candidates and committed results only; never run fuse/reroll to forecast RNG.
  private randomDevelopmentPage(p:Profile,item:Item,owner?:string):string {
    const fusing=this.mode==='fuse',operation=fusing?'เลื่อนความหายาก':'สุ่มคุณสมบัติ';
    const receipt=this.success?.uid===item.uid&&this.success.mode===this.mode?this.success:undefined;
    const before=receipt?findItem(receipt.before,item.uid)!.item:item,source=receipt?.before??p;
    if(!receipt&&fusing)this.donors??=fuseMaterials(p,this.map,item.uid).map(i=>i.uid);
    if(this.index>=item.affixes.length)this.index=0;
    const index=receipt?.index??this.index,ids=receipt?.donors??this.donors??[],mats=source.items.filter(i=>ids.includes(i.uid));
    const refund=fusing?(receipt?{ore:p.bank.ore-source.bank.ore,dust:p.bank.dust-source.bank.dust}:fusionRefund(source,this.map,ids)):{ore:0,dust:0};
    const fee=fusing?0:receipt?source.bank.shard-p.bank.shard:this.map.equipment.forge.rerollShards;
    const reason=fusing?fuseReason(p,this.map,item.uid,ids):rerollReason(p,this.map,item.uid,index);
    const blocker=reason==='maxed'?(fusing?'ความหายากสูงสุดแล้ว':'ไม่มีคุณสมบัติใหม่ใน pool'):reason==='full'?'ยอดคืนเกินเพดานคลัง':reason==='shard'?'เศษกลางไม่พอ':reason?(fusing?'เลือกวัตถุดิบที่ใช้ได้ให้ครบ':'ไม่มีช่องคุณสมบัติที่สุ่มได้'):'';
    const pool=affixPool(this.map.equipment,before.slot,before.hero).filter(a=>!before.affixes.includes(a));
    const added=fusing?Math.max(0,Math.min(pool.length,(this.map.equipment.affixCount[before.rarity+1]??before.affixes.length)-before.affixes.length)):1;
    const legendary=fusing&&before.rarity+1===RARITIES-1;
    const step=fusing?`${rarityText[before.rarity]} → ${rarityText[receipt?item.rarity:before.rarity+1]??'ขั้นสูงสุด'}`:`ช่อง ${index+1} · ${before.affixes[index]?statName[before.affixes[index]!]:'ไม่มีคุณสมบัติรอง'}`;
    const result=receipt?`<p id="forge-success" class="forge-success" role="status" tabindex="-1">${icon('check')}${operation}สำเร็จ<small>บันทึกผลแล้ว · ชิ้นหลัก #${item.uid} คงอยู่</small></p><section class="forge-hero-preview forge-actual-result"><h4>ผลจริงก่อน → หลัง</h4><p>${step}</p><ul>${item.affixes.map((a,i)=>`<li>ช่อง ${i+1}: ${before.affixes[i]?`${statName[before.affixes[i]!]} ${before.q?.affixes[i]??100}%`:'ไม่มี'} → ${statName[a]} ${item.q?.affixes[i]??100}%</li>`).join('')}</ul>${item.special?`<p>พลังตำนาน: ${specialText[item.special]}</p>`:''}${this.itemComparison(before,item)}</section>`:'';
    const tools=this.review||receipt?'':`<div class="forge-item-tools"><button id="forge-change-item" data-forge="picker" class="secondary">เปลี่ยนอุปกรณ์</button><button id="forge-lock" data-forge="lock" class="secondary" aria-pressed="${!!item.locked}">${icon(item.locked?'act-unlock':'act-lock')}${item.locked?'ปลดล็อก':'ล็อก'}</button></div>`;
    const main=`<div class="forge-item-head" data-rarity="${item.rarity}"><div class="forge-art-tile">${gearArt(item)}<span>Lv${item.level}</span></div><div><small class="forge-main-label">ชิ้นหลัก · คงอยู่</small><b>#${item.uid} ${itemName(item)}</b><small>${slotText[item.slot]} · Lv${item.level} · ${rarityText[item.rarity]} · +${item.plus??0}</small><small>${owner?`สวมอยู่: ${heroText[owner]!.name}`:'ในคลัง · ไม่มีผู้สวม'} · ${item.locked?'ล็อกแล้ว':'ไม่ล็อก'}</small>${tools}</div></div>`;
    const candidates=p.items.filter(i=>!i.boss&&i.uid!==item.uid&&i.slot===item.slot&&i.rarity===item.rarity);
    const materials=fusing?`<section class="forge-materials"><h4>${receipt?'ใช้วัตถุดิบแล้ว':this.review?'ชิ้นที่จะหายทั้งชิ้น':'เลือกวัตถุดิบ'} ${mats.length}/${this.map.equipment.forge.fuseCount-1}</h4><p class="forge-mats">${receipt?'หายจากคลังแล้ว':'จะทำลาย'}: ${mats.map(i=>'#'+i.uid).join(' · ')||'ยังไม่เลือกวัตถุดิบ'}</p>${this.review||receipt?`<ul class="forge-donor-cards">${mats.map(i=>`<li>${this.donorCard(i)}</li>`).join('')}</ul>`:`<p class="camp-note">ช่องและสีเดียวกัน · อยู่ในคลัง · ของล็อกใช้ไม่ได้</p><button id="forge-recommend" data-forge="recommend" class="secondary">เลือกวัตถุดิบแนะนำ · ไม่ลงทุน</button><ul class="forge-donor-cards forge-donors">${candidates.map(i=>`<li><button id="forge-donor-${i.uid}" data-forge="donor" data-uid="${i.uid}" aria-pressed="${ids.includes(i.uid)}"${i.locked||(!ids.includes(i.uid)&&ids.length>=this.map.equipment.forge.fuseCount-1)?' disabled':''}>${this.donorCard(i,ids.includes(i.uid))}</button></li>`).join('')}</ul>${candidates.length?'':'<p class="forge-reason">ไม่มีวัตถุดิบที่ตรงช่องและสีในคลัง</p>'}`}</section>`:'';
    const affixChoice=!fusing&&before.affixes.length?`<section class="forge-affix-choice"><h4>${this.review||receipt?'ช่องที่เลือก':'เลือกช่องที่จะสุ่ม'}</h4>${this.review||receipt?`<p>ช่อง ${index+1}: ${statName[before.affixes[index]!]} · ${before.q?.affixes[index]??100}%</p>`:`<label class="forge-label" for="forge-affix">คุณสมบัติที่จะเปลี่ยน</label><select id="forge-affix">${item.affixes.map((a,i)=>`<option value="${i}"${i===index?' selected':''}>ช่อง ${i+1}: ${statName[a]} · ${item.q?.affixes[i]??100}%</option>`).join('')}</select><ul>${item.affixes.map((a,i)=>`<li>ช่อง ${i+1}: ${statName[a]} ${item.q?.affixes[i]??100}% · ${i===index?'จะสุ่มใหม่':'คงเดิม'}</li>`).join('')}</ul>`}</section>`:'';
    const randomInfo=receipt?'':`<section class="forge-random-info"><h4>ผลสุ่มแสดงหลังยืนยัน</h4><p>${fusing?`เพิ่มคุณสมบัติใหม่ ${added} ช่อง`:'สุ่มชนิดใหม่ 1 ช่อง · ช่องอื่นคงเดิม'}${added&&pool.length?` · คุณภาพ ${this.map.equipment.quality.join('–')}%`:''}</p>${added&&pool.length?`<details><summary>ดูคุณสมบัติที่มีโอกาสออก</summary><p>${pool.map(a=>statName[a]).join(' · ')}</p></details>`:''}${legendary?`<details><summary>พลังตำนานที่มีโอกาสออก</summary><ul>${GEAR_SPECIALS.map(s=>`<li>${specialText[s]}</li>`).join('')}</ul></details>`:''}<p class="camp-note">${fusing?'Lv, +, อาชีพ, เซ็ต, คุณภาพและคุณสมบัติเดิม รวมทุนชิ้นหลักคงเดิม':'ผลใหม่แทนช่องที่เลือกทันที · ไม่มีเก็บผลเดิมหรือย้อนคืน'}</p></section>`;
    const paid=enhancementInvestment(this.map,item),levelPaid=item.levelInvestment??{ore:0,dust:0};
    const details=`<details class="forge-secondary-details"${this.detailsOpen?' open':''}><summary>รายละเอียดและการคืนทุน</summary><p>ทุนชิ้นหลักคงเดิม · ตีบวก แร่ ${paid.ore} · ฝุ่น ${paid.dust} · เพิ่ม Lv แร่ ${levelPaid.ore} · ฝุ่น ${levelPaid.dust}</p><p>${fusing?'ไม่มีค่าบริการ · คืนเฉพาะทุนตีบวกและเพิ่ม Lv ของ donor จากระบบจริง ไม่คืนมูลค่าตัวอุปกรณ์':'ค่าบริการสุ่มไม่คืนตอนรีไซเคิล · ไม่มีทุนคืนจากการสุ่ม'}</p><ul>${itemLines(this.map.equipment,item).map(s=>`<li>${s}</li>`).join('')}</ul></details>`;
    const resources=([['แร่',source.bank.ore,0,refund.ore,p.bank.ore],['ฝุ่น',source.bank.dust,0,refund.dust,p.bank.dust],['เศษกลาง',source.bank.shard,fee,0,p.bank.shard]] as const).filter((_,i)=>fusing?i<2:i===2);
    const ledger=this.ledger(resources,!!receipt);
    const actions=receipt?'<button id="forge-next-preview" data-forge="next-preview" class="primary">ดูขั้นถัดไป</button>':this.review?`<button id="forge-cancel" data-forge="cancel" class="secondary">กลับไปแก้ไข</button><button id="forge-confirm" data-forge="confirm" class="primary"${blocker?' disabled':''}>ยืนยัน${operation}${fusing?` · ใช้ ${mats.length} ชิ้น`:''}</button>`:`<button id="${this.reviewFocus}" data-forge="review" class="primary"${blocker?' disabled':''}>${icon(fusing?'fuse':'reroll')}ตรวจรายการ${operation}</button>`;
    const footer=`<div class="forge-footer forge-enhancement-dock"><div class="forge-cost-summary">${ledger}<p class="forge-cost-status${blocker&&!receipt?' forge-reason':''}" role="status">${receipt?(fusing?`คืนทุนพัฒนา แร่ ${refund.ore} · ฝุ่น ${refund.dust}`:`ใช้เศษกลาง ${fee} · คงเหลือ ${p.bank.shard}`):blocker||(this.review?'ยังไม่ใช้วัสดุ · ตรวจรายการก่อนยืนยัน':fusing?'ชิ้นหลักคงอยู่ · วัตถุดิบที่เลือกจะหายไป':'ยังไม่สุ่ม · ยังไม่ใช้เศษกลาง')}</p></div><div class="forge-footer-buttons">${actions}</div></div>`;
    return `<section class="forge-workbench forge-enhancement forge-random-development" data-review="${this.review}" data-receipt="${!!receipt}" data-tab="develop" data-mode="${this.mode}"><div id="forge-body" role="region" aria-label="${operation}"><div class="forge-enhancement-content">${result}${this.staleReview?'<p class="forge-reason forge-stale" role="status">ข้อมูลเปลี่ยนแล้ว · ตรวจรายการใหม่ก่อนยืนยัน</p>':''}${main}<section class="forge-step"><h3>${step}</h3><p><span class="forge-step-caption">${receipt?'สำเร็จแล้ว · ตรวจผลก่อนทำขั้นต่อไป':fusing?'เลื่อนความหายากแน่นอน · ชิ้นหลักคงอยู่':'เปลี่ยนเฉพาะช่องที่เลือก'}</span></p></section>${affixChoice}${materials}${randomInfo}${details}</div>${footer}</div>${this.frameTrim()}</section>`;
  }
  private donorCard(item:Item,selected?:boolean):string {
    const paid=enhancementInvestment(this.map,item),level=item.levelInvestment??{ore:0,dust:0};
    return `${gearArt(item)}<span><b>${selected===undefined?'':selected?'✓ ':''}#${item.uid} ${itemName(item)}</b><small>Lv${item.level} · +${item.plus??0} · ${rarityText[item.rarity]} · ในคลัง · ${item.locked?'ล็อกแล้ว':'ไม่ล็อก'}</small><small>ทุนตีบวก: แร่ ${paid.ore} · ฝุ่น ${paid.dust}</small><small>ทุน Lv: แร่ ${level.ore} · ฝุ่น ${level.dust}</small>${item.transferSlot!==undefined?`<small>ผูกถ่ายโอนช่อง ${item.transferSlot+1}</small>`:''}</span>`;
  }
  private transfer(p:Profile,item:Item,owner?:string):string {
    const receipt=this.success?.mode==='transfer'&&this.success.uid===item.uid?this.success:undefined;
    const source=receipt?.before??p,before=receipt?findItem(source,item.uid)!.item:item;
    if(!receipt){if(item.transferSlot!==undefined)this.index=item.transferSlot;else if(this.index>=item.affixes.length)this.index=0;}
    const index=receipt?.index??this.index,sourceIndex=receipt?.sourceIndex??this.sourceIndex;
    const donorUid=receipt?.donors[0]??this.donorUid,donor=source.items.find(i=>i.uid===donorUid);
    const next=receipt?item:donor?transferCandidate(this.map,item,index,donor,sourceIndex):undefined;
    const fee=this.map.equipment.forge.transfer;
    const refund=receipt?{ore:p.bank.ore-source.bank.ore+fee.ore,dust:p.bank.dust-source.bank.dust+fee.dust}:donor?fusionRefund(source,this.map,[donor.uid]):{ore:0,dust:0};
    const reason=receipt?'':transferReason(p,this.map,item.uid,index,donorUid,sourceIndex);
    const rows=[['แร่',source.bank.ore,fee.ore,refund.ore,p.bank.ore],['ฝุ่น',source.bank.dust,fee.dust,refund.dust,p.bank.dust],['เศษกลาง',source.bank.shard,fee.shard,0,p.bank.shard]] as const;
    const blockers:string[]=[];
    if(!receipt){
      if(reason==='materials')blockers.push(!item.affixes.length?'ไม่มีช่องคุณสมบัติรองให้ถ่ายโอน':'เลือกต้นทางและคุณสมบัติที่ใช้ได้ · ห้ามซ้ำช่องอื่นหรือชนิดและคุณภาพเดิม');
      for(const [name,have,cost] of rows)if(have<cost)blockers.push(`${name}ขาด ${cost-have} สำหรับจ่ายล่วงหน้า`);
      if(reason==='full')blockers.push('ยอดคืนเกินเพดานคลัง');
    }
    const blocked=blockers.length>0;
    const pool=p.items.filter(i=>!i.boss&&i.uid!==item.uid&&i.slot===item.slot&&(item.slot!=='weapon'||i.hero===item.hero)&&i.affixes.length);
    const tools=this.review||receipt?'':`<div class="forge-item-tools"><button id="forge-change-item" data-forge="picker" class="secondary">เปลี่ยนชิ้นรับ</button><button id="forge-lock" data-forge="lock" class="secondary" aria-label="${item.locked?'ปลดล็อก':'ล็อก'}อุปกรณ์" aria-pressed="${!!item.locked}">${icon(item.locked?'act-unlock':'act-lock')}</button></div>`;
    const main=`<div class="forge-item-head" data-rarity="${item.rarity}"><div class="forge-art-tile">${gearArt(item)}<span>Lv${item.level}</span></div><div><small class="forge-main-label">ชิ้นรับ · คงอยู่</small><b>#${item.uid} ${itemName(item)}</b><small>${slotText[item.slot]} · Lv${item.level} · ${rarityText[item.rarity]} · +${item.plus??0}</small><small>${owner?`สวมอยู่: ${heroText[owner]!.name}`:'ในคลัง · ไม่มีผู้สวม'} · ${item.locked?'ล็อกอุปกรณ์แล้ว':'ไม่ล็อกอุปกรณ์'}</small>${tools}</div></div>`;
    const binding=before.transferSlot!==undefined?`ผูกช่อง ${before.transferSlot+1} แล้ว · ครั้งต่อไปถ่ายโอนได้เฉพาะช่องนี้`:before.affixes.length?`${receipt?'ผูก':'ครั้งแรกจะผูก'}ช่อง ${index+1} ถาวร · ครั้งต่อไปเปลี่ยนได้เฉพาะช่องนี้`:'ไม่มีช่องคุณสมบัติรองให้ถ่ายโอน';
    const bindNotice=`<p class="forge-binding">${icon('forge')}${binding}<small>การผูกช่องถ่ายโอนเป็นคนละสถานะกับการล็อกอุปกรณ์</small></p>`;

    const slots=`<section class="forge-transfer-stage"><h4>${this.review||receipt?'ช่องของชิ้นรับที่เลือก':'1 · เลือกช่องชิ้นรับ'}</h4>${this.review||receipt?`<p>ช่อง ${index+1}: ${before.affixes[index]?`${statName[before.affixes[index]!]} ${before.q?.affixes[index]??100}%`:'ไม่มีคุณสมบัติรอง'}</p>`:item.affixes.length?`<label class="forge-label" for="forge-affix">คุณสมบัติเดิมของชิ้นรับ</label><select id="forge-affix">${item.affixes.map((a,i)=>`<option value="${i}"${i===index?' selected':''}${item.transferSlot!==undefined&&item.transferSlot!==i?' disabled':''}>ช่อง ${i+1} · ${statName[a]} · ${item.q?.affixes[i]??100}%${item.transferSlot===i?' · ผูกแล้ว':''}</option>`).join('')}</select>`:'<p>เลือกอุปกรณ์ที่มีคุณสมบัติรองก่อน</p>'}</section>`;
    const donorSelect=this.review||receipt?'':`<label class="forge-label" for="forge-transfer-donor">ต้นทางในคลัง · ช่องอุปกรณ์เดียวกัน${item.slot==='weapon'?' · อาชีพเดียวกัน':''}</label><select id="forge-transfer-donor"><option value="0">เลือกชิ้นที่จะใช้หมด</option>${pool.map(i=>`<option value="${i.uid}"${i.uid===donorUid?' selected':''}${i.locked?' disabled':''}>#${i.uid} ${itemName(i)} Lv${i.level} +${i.plus??0}${i.locked?' · ล็อกแล้ว':''}</option>`).join('')}</select>${pool.length?'':'<p class="forge-reason">ไม่มีต้นทางที่ตรงช่องอุปกรณ์ในคลัง</p>'}`;
    const losses=donor?[donor.set?`เซ็ต${setText[donor.set]}`:'',donor.special?`พลังตำนาน: ${specialText[donor.special]}`:''].filter(Boolean).join(' · '):'';
    const donorPanel=`<section class="forge-transfer-stage forge-transfer-donor-card"><h4>${receipt?'ต้นทางที่ใช้ไปแล้ว':this.review?'ชิ้นต้นทาง · หายทั้งชิ้น':'2 · เลือกชิ้นต้นทาง'}</h4>${donorSelect}${donor?`<ul class="forge-donor-cards"><li>${this.donorCard(donor)}</li></ul><p class="forge-transfer-material">${receipt?`ใช้ #${donor.uid} แล้ว · หายจากคลังทั้งชิ้น`:`จะทำลาย #${donor.uid} ทั้งชิ้น · ใช้ ${donor.affixes[sourceIndex]?statName[donor.affixes[sourceIndex]!]:'คุณสมบัติที่เลือก'} ${donor.q?.affixes[sourceIndex]??100}%`}</p>${losses?`<p class="forge-source-loss">${losses} ของต้นทางจะไม่ถูกคัดลอก</p>`:''}`:'<p>เลือกต้นทางเพื่อดูภาพ ทุน และคุณสมบัติก่อนใช้หมด</p>'}</section>`;
    const sourceSelect=this.review||receipt||!donor?'':`<section class="forge-transfer-stage"><h4>3 · เลือกคุณสมบัติที่จะคัดลอก</h4><label class="forge-label" for="forge-transfer-source">ชนิดและคุณภาพจากต้นทาง #${donor.uid}</label><select id="forge-transfer-source">${donor.affixes.map((a,i)=>`<option value="${i}"${i===sourceIndex?' selected':''}${transferCandidate(this.map,item,index,donor,i)?'':' disabled'}>${statName[a]} · ${donor.q?.affixes[i]??100}%${transferCandidate(this.map,item,index,donor,i)?'':' · ใช้กับช่องนี้ไม่ได้'}</option>`).join('')}</select><p class="camp-note">คัดลอกชนิดและคุณภาพ % · ไม่คัดลอก Lv หรือค่าตัวเลขของต้นทาง</p></section>`;
    const change=next&&before.affixes[index]?`<section class="forge-transfer-result${receipt?' forge-actual-result':''}"><h4>${receipt?'ผลจริงก่อน → หลัง':'คุณสมบัติที่จะเปลี่ยน'}</h4><p class="forge-transfer-change">ช่อง ${index+1}: ${statName[before.affixes[index]!]} ${before.q?.affixes[index]??100}% → ${statName[next.affixes[index]!]} ${next.q?.affixes[index]??100}%</p><small>ค่าคำนวณด้วย Lv${before.level} ของชิ้นรับ · ช่องอื่นคงเดิม</small></section>`:'';
    const preview=next?this.statPreview(source,before,next,owner):'';
    const paid=enhancementInvestment(this.map,item),level=item.levelInvestment??{ore:0,dust:0};
    const details=`<details class="forge-secondary-details"${this.detailsOpen?' open':''}><summary>รายละเอียดและการคืนทุน</summary><p>ชิ้นรับคง Lv, +, สี, เซ็ต, คุณภาพหลัก, พลังตำนาน และทุนเดิม</p><p>ทุนชิ้นรับ · ตีบวก แร่ ${paid.ore} · ฝุ่น ${paid.dust} · เพิ่ม Lv แร่ ${level.ore} · ฝุ่น ${level.dust}</p><p>คืนเฉพาะทุนตีบวกและเพิ่ม Lv ของต้นทาง 100% ไม่คืนมูลค่าตัวอุปกรณ์ · ค่าบริการถ่ายโอนไม่คืนตอนรีไซเคิล</p><p>การสุ่มคุณสมบัติยังใช้ได้และไม่ย้ายช่องถ่ายโอนที่ผูกไว้</p><ul>${itemLines(this.map.equipment,item).map(s=>`<li>${s}</li>`).join('')}</ul></details>`;
    const success=receipt?`<p id="forge-success" class="forge-success" role="status" tabindex="-1">${icon('check')}ถ่ายโอนสำเร็จ<small>บันทึกผลแล้ว · ชิ้นรับ #${item.uid} คงอยู่ · ใช้ต้นทาง #${donorUid}</small></p>`:'';
    const cost=`<div class="forge-cost-summary">${this.ledger(rows,!!receipt)}<p class="forge-transfer-fee">${receipt?'จ่ายค่าบริการแล้ว · คืนทุนพัฒนาแล้ว':'ค่าบริการจ่ายล่วงหน้า · คืนทุนหลังทำ'}</p><p class="forge-cost-status${blocked?' forge-reason':''}" role="status">${receipt?`ยอดบันทึกจริง · แร่ ${p.bank.ore} · ฝุ่น ${p.bank.dust} · เศษกลาง ${p.bank.shard}`:blockers.join(' · ')||'ต้องมีค่าบริการครบก่อนรับทุนคืน'}</p></div>`;
    const actions=receipt?'<button id="forge-next-preview" data-forge="next-preview" class="primary">ดูขั้นถัดไป</button>':this.review?`<button id="forge-cancel" data-forge="cancel" class="secondary">กลับไปแก้ไข</button><button id="forge-confirm" data-forge="confirm" class="primary"${blocked?' disabled':''}>ยืนยันถ่ายโอน · ใช้ต้นทาง</button>`:`<button id="forge-transfer" data-forge="review" class="primary"${blocked?' disabled':''}>${icon('forge')}ตรวจรายการถ่ายโอน</button>`;
    const footer=`<div class="forge-footer forge-enhancement-dock">${cost}<div class="forge-footer-buttons">${actions}</div></div>`;
    const content=receipt?`${success}${change}${main}${donorPanel}${bindNotice}`:this.review?`${main}${donorPanel}${change}${bindNotice}`:`${main}${bindNotice}${slots}${donorPanel}${sourceSelect}${change}`;
    return `<section class="forge-workbench forge-enhancement forge-transfer-page" data-tab="develop" data-mode="transfer" data-review="${this.review}" data-receipt="${!!receipt}"><div id="forge-body" role="region" aria-label="ถ่ายโอนคุณสมบัติ"><div class="forge-enhancement-content">${this.staleReview?'<p class="forge-reason forge-stale" role="status">ข้อมูลเปลี่ยนแล้ว · ตรวจรายการใหม่ก่อนยืนยัน</p>':''}${content}${preview}${details}</div>${footer}</div>${this.frameTrim()}</section>`;
  }
  private ledger(rows:readonly (readonly [string,number,number,number,number])[],receipt:boolean):string {
    return `<table id="forge-cost" class="forge-ledger"><caption>${receipt?'ยอดที่บันทึกแล้ว':'ทรัพยากรก่อนยืนยัน'}</caption><thead><tr><th>หน่วย</th><th>มี</th><th>ใช้</th><th>คืนทุน</th><th>หลังทำ</th></tr></thead><tbody>${rows.map(([label,bank,cost,back,actual])=>`<tr><th>${label}</th><td>${bank}</td><td>${cost}</td><td>${back}</td><td>${receipt?actual:bank-cost+back}</td></tr>`).join('')}</tbody></table>`;
  }
  private servicePage(p:Profile):string {
    const receipt=this.serviceSuccess,tab=receipt?.tab??this.tab as Service,source=receipt?.before??p;
    const operation=tab==='craft'?'สร้างอาวุธ':tab==='recycle'?'รีไซเคิล':'หลอมแร่';
    let content:string,used={ore:0,dust:0},received={ore:0,dust:0};
    const blockers:string[]=[];
    if(tab==='craft'){
      if(!p.company.includes(this.craftHero))this.craftHero=p.company[0]!;
      const cap=itemLevelCap(p,this.map);if(this.craftLevel>cap||this.craftLevel<1)this.craftLevel=1;
      if(!crystalRecipe(p,this.map))this.craftCrystal=false;
      const hero=receipt?.hero??this.craftHero,level=receipt?.level??this.craftLevel,crystal=receipt?!!receipt.crystal:this.craftCrystal;
      const item=receipt?p.items.find(i=>i.uid===receipt.resultUid)!:weaponBlueprint(this.map,hero,level,0,crystal);
      used=weaponCraftCost(this.map,level,crystal)!;
      const reason=weaponCraftReason(p,this.map,hero,level,crystal),reasons:Record<string,string>={recipe:'ยังไม่ได้สูตรอาวุธผลึก',unknown:'ไม่พบอาชีพนี้',level:'Lv เกินเพดานที่ปลดล็อก',pending:'จัดการของรอรับในกระเป๋าก่อน',bag:'คลังเต็ม · จัดของหรือขยายคลังก่อน',full:'ไม่สามารถเพิ่มอุปกรณ์ได้'};
      if(!receipt){if(reasons[reason])blockers.push(reasons[reason]!);blockers.push(...this.shortages(p,used));}
      const selectors=this.review||receipt?`<p class="forge-order">สูตรที่เลือก · ${crystal?'อาวุธผลึก · ':''}${heroText[hero]!.role} · ${heroText[hero]!.name} · Lv${level} · 1 ชิ้น</p>`:`<div class="forge-craft-selectors">${crystalRecipe(p,this.map)?`<label class="forge-label">สูตร<select id="forge-craft-recipe"><option value="plain"${crystal?'':' selected'}>อาวุธพื้นฐาน</option><option value="crystal"${crystal?' selected':''}>อาวุธผลึก</option></select></label>`:''}<label class="forge-label">อาชีพที่มีในค่าย<select id="forge-craft-hero">${p.company.map(id=>`<option value="${id}"${id===hero?' selected':''}>${heroText[id]!.role} · ${heroText[id]!.name}</option>`).join('')}</select></label><label class="forge-label">Lv อาวุธ · เพดาน ${cap}<select id="forge-craft-level">${Array.from({length:cap},(_,n)=>n+1).map(n=>`<option value="${n}"${n===level?' selected':''}>Lv${n}</option>`).join('')}</select></label></div>`;
      const member=source.members[hero]!;
      content=`${selectors}<div class="forge-item-head" data-rarity="${item.rarity}"><div class="forge-art-tile">${gearArt(item)}</div><div><small>${receipt?(receipt.persisted?'อาวุธที่บันทึกจริง':'อาวุธในรอบนี้ · ยังไม่บันทึก'):'ผลที่รับประกัน · ไม่สุ่ม'}</small><b>${receipt?'#'+item.uid+' ':''}${itemName(item)}</b><small>Lv${item.level} · ${rarityText[item.rarity]} · คุณภาพ ${item.q?.main??100}%</small><small>ไม่มีเซ็ต · ได้รับ 1 ชิ้นเข้าคลัง · ไม่สวมให้อัตโนมัติ</small></div></div><p class="forge-order">คลัง ${p.items.length}/${storageCap(p,this.map)} ชิ้น · ของรอรับ ${p.overflow?.length??0} ชิ้น</p>${!receipt&&(reason==='pending'||reason==='bag')?'<button id="forge-manage-storage" data-lobby="forge-storage" class="secondary">จัดการคลัง / ของรอรับ</button>':''}<details class="forge-secondary-details"${this.detailsOpen?' open':''}><summary>ค่าสถานะ ผลต่อผู้สวม และการคืนทุน</summary><ul>${itemLines(this.map.equipment,item).map(line=>`<li>${line}</li>`).join('')}</ul>${this.heroImpact(source,hero,member.gear??{},{...member.gear,weapon:item},'เทียบกับอาวุธที่สวมอยู่ตอนนี้ · ยังไม่ได้สวม')}<p>ค่าผลิตไม่ใช่ทุนพัฒนา: รีไซเคิลคืนเฉพาะมูลค่าพื้นฐาน แร่ ${this.map.equipment.salvage[item.rarity]!.ore} · ฝุ่น ${this.map.equipment.salvage[item.rarity]!.dust} และทุนตีบวก/เพิ่ม Lv ที่จ่ายภายหลังจริง</p><p>การสร้างไม่นับความคืบหน้ารับประกันฟาร์ม</p></details>`;
    }else if(tab==='recycle'&&(receipt?.uids??this.recycleList).length>1){
      const uids=receipt?.uids??this.recycleList,items=uids.map(uid=>findItem(source,uid)!.item);
      for(const item of items){const v=salvageValue(this.map,item);received.ore+=v.ore;received.dust+=v.dust;}
      if(receipt)received={ore:p.bank.ore-source.bank.ore,dust:p.bank.dust-source.bank.dust};
      const reason=salvageReason(p,this.map,uids);
      if(!receipt&&reason)blockers.push(reason==='full'?'ใช้ทรัพยากรในคลังก่อน ยอดคืนเกินเพดานที่เก็บได้':'บางชิ้นรีไซเคิลไม่ได้แล้ว · เลือกใหม่');
      const lost=items.filter(i=>i.boss||i.set||i.special).length;
      const back=this.review||receipt?'':'<button id="forge-change-item" data-forge="picker" class="secondary">แก้รายการที่เลือก</button>';
      content=`<p class="forge-loss">${receipt?'ทำลายแล้ว':'จะทำลาย'} ${items.length} ชิ้นทั้งชิ้น${lost?` · มี ${lost} ชิ้นที่มีเซ็ต/พลังพิเศษ/ของบอส`:''}</p>${back}<ul class="forge-batch">${items.map(item=>{const v=salvageValue(this.map,item);return `<li data-rarity="${item.rarity}">${gearArt(item)}<span><b>#${item.uid} ${itemName(item)}</b><small>Lv${item.level} · +${item.plus??0} · ${rarityText[item.rarity]} · คืน แร่ ${v.ore} · ฝุ่น ${v.dust}</small></span></li>`;}).join('')}</ul><section class="forge-service-panel"><h4>วัสดุที่ได้รับรวม · ผลแน่นอน</h4><p>แร่ ${received.ore} · ฝุ่น ${received.dust} (มูลค่าพื้นฐาน + คืนทุนตีบวกและเพิ่ม Lv 100%)</p></section>`;
    }else if(tab==='recycle'){
      const found=findItem(source,receipt?.uids[0]??this.recycleList[0]!)!,item=found.item;
      const base=this.map.equipment.salvage[item.rarity]!,paid=enhancementInvestment(this.map,item),level=item.levelInvestment??{ore:0,dust:0};
      received=receipt?{ore:p.bank.ore-source.bank.ore,dust:p.bank.dust-source.bank.dust}:salvageValue(this.map,item);
      const reason=salvageReason(p,this.map,[item.uid]);
      if(!receipt&&reason)blockers.push(item.locked?'ปลดล็อกอุปกรณ์ก่อนรีไซเคิล':found.owner?'ถอดอุปกรณ์ในหน้าตัวละครก่อนรีไซเคิล':reason==='full'?'ใช้ทรัพยากรในคลังก่อน ยอดคืนเกินเพดานที่เก็บได้':'ไม่พบอุปกรณ์ที่รีไซเคิลได้');
      const tools=this.review||receipt?'':`<div class="forge-item-tools"><button id="forge-change-item" data-forge="picker" class="secondary">เปลี่ยนอุปกรณ์</button><button id="forge-lock" data-forge="lock" class="secondary" aria-label="${item.locked?'ปลดล็อก':'ล็อก'}อุปกรณ์" aria-pressed="${!!item.locked}">${icon(item.locked?'act-unlock':'act-lock')}</button></div>`;
      content=`<div class="forge-item-head forge-destroy-item" data-rarity="${item.rarity}"><div class="forge-art-tile">${gearArt(item)}</div><div><small class="forge-loss">${receipt?'ทำลายแล้ว · หายจากคลังทั้งชิ้น':'ชิ้นนี้จะถูกทำลายทั้งชิ้น'}</small><b>#${item.uid} ${itemName(item)}</b><small>${slotText[item.slot]} · Lv${item.level} · +${item.plus??0} · ${rarityText[item.rarity]}</small><small>${found.owner?'สวมอยู่: '+heroText[found.owner]!.name:'ในคลัง'} · ${item.locked?'ล็อกแล้ว':'ไม่ล็อก'}</small>${tools}</div></div><section class="forge-service-panel"><h4>วัสดุที่ได้รับ · ผลแน่นอน</h4><dl class="forge-refund"><dt>มูลค่าพื้นฐาน</dt><dd>แร่ ${base.ore} · ฝุ่น ${base.dust}</dd><dt>คืนทุนตีบวก 100%</dt><dd>แร่ ${paid.ore} · ฝุ่น ${paid.dust}</dd><dt>คืนทุนเพิ่ม Lv 100%</dt><dd>แร่ ${level.ore} · ฝุ่น ${level.dust}</dd><dt>รวมที่จะได้รับ</dt><dd>แร่ ${received.ore} · ฝุ่น ${received.dust}</dd></dl></section><p class="forge-loss">${item.boss?'อุปกรณ์บอสและพลังบอสจะหายไป · ':''}${item.set?'เซ็ต '+setText[item.set]+' จะหายไป · ':''}${item.special?'พลัง '+specialText[item.special]+' จะหายไป · ':''}คุณสมบัติและช่องถ่ายโอนของชิ้นนี้หายทั้งหมด</p><details class="forge-secondary-details"${this.detailsOpen?' open':''}><summary>คุณสมบัติที่เสียและข้อจำกัดคืนทุน</summary><ul>${itemLines(this.map.equipment,item).map(line=>`<li>${line}</li>`).join('')}</ul><p>${!item.investment&&(item.plus??0)>0?'ของเดิม: เครดิตจากระดับ + ที่ยังอยู่ · ':''}ไม่คืนของที่เคยใช้หลอม ค่าผลิต ค่าสุ่มคุณสมบัติ และค่าบริการถ่ายโอน · ไม่ปลดล็อกหรือถอดของให้อัตโนมัติ</p></details>`;
    }else{
      const max=smeltMax(source,this.map),rate=this.map.equipment.forge.smeltOre;
      const amount=receipt?.amount??this.smeltAmount;
      used.ore=amount*rate;received.dust=amount;
      if(!receipt){blockers.push(...this.shortages(p,used));const capacity=this.smeltCapacityReason(p,amount);if(capacity)blockers.push(capacity);}
      const preset=(id:string,label:string,value:number)=>`<button id="forge-smelt-${id}" data-forge="smelt-amount" data-amount="${id}" class="forge-goal" aria-pressed="${!receipt&&amount===value}"${value<1?' disabled':''}><b>${label}</b><small>ฝุ่น ${Math.max(1,value)} · แร่ ${Math.max(1,value)*rate}</small></button>`;
      content=`<section class="forge-service-panel forge-exchange"><div>${itemArt('ore')}<b>แร่ ${rate}</b><span aria-hidden="true">→</span>${itemArt('dust')}<b>ฝุ่น 1</b></div><p>ผลแน่นอน · แร่เป็นฝุ่นเท่านั้น · ไม่มีโควตา</p></section>${receipt?`<p class="forge-order">จำนวนที่หลอมแล้ว · ฝุ่น ${amount} หน่วย · ใช้แร่ ${used.ore}</p>`:`<div class="forge-goals" role="group" aria-label="จำนวนฝุ่นที่จะได้รับ">${preset('1','1',1)}${preset('10','10',Math.min(10,max)>=10?10:0)}${preset('max','ทั้งหมด',max)}</div><label class="forge-label">จำนวนฝุ่นที่จะได้รับ · แลกได้สูงสุด ${max}<input id="forge-target" type="number" inputmode="numeric" min="1" max="${Math.max(1,max)}" step="1" value="${amount}"></label>`}<small class="camp-note">ไม่มีแลกย้อนกลับ · แร่ใช้อัปดาวและงานช่างด้วย</small>`;
    }
    if(receipt){used={ore:Math.max(0,source.bank.ore-p.bank.ore),dust:Math.max(0,source.bank.dust-p.bank.dust)};received={ore:Math.max(0,p.bank.ore-source.bank.ore),dust:Math.max(0,p.bank.dust-source.bank.dust)};}
    const rows=(['ore','dust'] as const).map((key,i)=>`<tr><th>${i?'ฝุ่น':'แร่'}</th><td data-label="มี">${source.bank[key]}</td><td data-label="ใช้">${used[key]}</td><td data-label="ได้รับ">${received[key]}</td><td data-label="หลังทำ">${receipt?p.bank[key]:p.bank[key]-used[key]+received[key]}</td></tr>`).join('');
    const cost=`<div class="forge-cost-summary"><table id="forge-cost" class="forge-service-ledger"><caption>${receipt?(receipt.persisted?'ยอดที่บันทึกจริง':'ยอดในรอบนี้ · ยังไม่บันทึก'):'ทรัพยากร · มี / ใช้ / ได้รับ / หลังทำ'}</caption><thead><tr><th>หน่วย</th><th>มี</th><th>ใช้</th><th>ได้รับ</th><th>หลังทำ</th></tr></thead><tbody>${rows}</tbody></table><p class="forge-cost-status${blockers.length?' forge-reason':''}" role="status">${receipt?`${receipt.persisted?'ยอดบันทึกจริง':'ยังบันทึกไม่ได้ · ยอดในรอบนี้'} · แร่ ${p.bank.ore} · ฝุ่น ${p.bank.dust}`:blockers.join(' · ')||(this.review?'ยังไม่ใช้วัสดุ · ตรวจรายการก่อนยืนยัน':tab==='recycle'?'ทำลายเฉพาะชิ้นที่เลือก · ไม่มีสุ่มผล':tab==='craft'?'ได้รับ 1 ชิ้นเข้าคลัง · ไม่สวมให้อัตโนมัติ':'กดปุ่มเพื่อหลอมทันที')}</p></div>`;
    const many=this.recycleList.length,label=tab==='craft'?'สร้างอาวุธ 1 ชิ้น':tab==='recycle'?(many>1?`ทำลาย ${many} ชิ้น`:'ทำลายอุปกรณ์ #'+this.recycleList[0]):'หลอมฝุ่น '+this.smeltAmount+' หน่วย';
    const actions=receipt?`<button id="forge-next-preview" data-forge="next-preview" class="primary">${tab==='recycle'?'เลือกชิ้นถัดไป':'ดูขั้นถัดไป'}</button>`:this.review?`<button id="forge-cancel" data-forge="cancel" class="secondary">กลับไปแก้ไข</button><button id="forge-confirm" data-forge="confirm" class="primary"${blockers.length?' disabled':''}>ยืนยัน${label}</button>`:`<button id="forge-${tab}" data-forge="review" class="primary"${blockers.length?' disabled':''}>${icon(tab==='craft'?'attack':tab==='recycle'?'act-reset':'dust')}${tab==='smelt'?label:'ตรวจรายการ'+operation}</button>`;
    const result=receipt?`<p id="forge-success" class="forge-success" role="status" tabindex="-1">${icon(receipt.persisted?'check':'danger')}${receipt.persisted?operation+'สำเร็จ':'ทำรายการแล้ว แต่บันทึกบนเครื่องไม่สำเร็จ'}<small>${receipt.persisted?'บันทึกผลแล้ว':'ผลอยู่ในรอบนี้เท่านั้น · ไม่ต้องยืนยันซ้ำ'} · ${tab==='craft'?'อาวุธ #'+receipt.resultUid+' อยู่ในคลัง':tab==='recycle'?(receipt.uids.length>1?`ทำลาย ${receipt.uids.length} ชิ้นแล้ว`:'ทำลาย #'+receipt.uids[0]+' แล้ว'):'ได้รับฝุ่น '+receipt.amount+' หน่วย'}</small></p>`:'';
    return `<section class="forge-workbench forge-enhancement forge-service-page forge-${tab}" data-tab="${tab}" data-review="${this.review}" data-receipt="${!!receipt}" data-persisted="${receipt?.persisted??false}"><div id="forge-body" role="region" aria-label="${operation}"><div class="forge-enhancement-content">${result}${this.staleReview?'<p class="forge-reason forge-stale" role="status">ข้อมูลเปลี่ยนแล้ว · ตรวจรายการใหม่ก่อนยืนยัน</p>':''}${content}</div><div class="forge-footer forge-enhancement-dock">${cost}<div class="forge-footer-buttons">${actions}</div></div></div>${this.frameTrim()}</section>`;
  }
  // The goal's target: one step, five steps, or the furthest step the bank pays for (at least one step, so a shortage
  // still shows what the next step needs). Costs come from the same rule helpers the commit uses.
  private goalTarget(p:Profile,item:Item,leveling:boolean,current:number,cap:number):number {
    const one=Math.min(cap,current+1);if(this.goal==='one'||current>=cap)return one;
    if(this.goal==='five')return Math.min(cap,current+5);
    const pays=(t:number)=>{const c=leveling?itemLevelCost(this.map,item,t):enhancementCostTo(this.map,item,t);return !!c&&p.bank.ore>=c.ore&&p.bank.dust>=c.dust;};
    let best=one;for(let t=one+1;t<=cap&&pays(t);t++)best=t;return best;
  }
  private goalPicker(p:Profile,item:Item,leveling:boolean,current:number,cap:number):string {
    if(current>=cap)return '';
    const step=(v:number)=>leveling?`Lv${v}`:`+${v}`,keep=this.goal;
    const options=(['one','five','max'] as const).map(g=>{this.goal=g;const t=this.goalTarget(p,item,leveling,current,cap);this.goal=keep;
      return `<button id="forge-goal-${g}" data-forge="goal" data-goal="${g}" class="forge-goal" aria-pressed="${g===keep}"><b>${g==='one'?'ทีละขั้น':g==='five'?'5 ขั้น':'สูงสุด'}</b><small>ถึง ${step(t)}</small></button>`;}).join('');
    return `<div class="forge-goals" role="group" aria-label="เป้าหมาย${leveling?'เพิ่มเลเวล':'ตีบวก'} · สูงสุด = ไกลที่สุดที่แร่และฝุ่นพอ">${options}</div>`;
  }
  private smeltCapacityReason(p:Profile,amount:number):string {
    // The same ceiling smeltReason refuses as 'full' (core/world/caps.ts); shown even while the quota or ore also block.
    return !bankFits(p.bank,{dust:amount})?'ฝุ่นดาวหลังหลอมเกินเพดานคลัง · ใช้ฝุ่นก่อน':'';
  }
  private shortages(p:Profile,cost:{ore:number;dust:number}):string[]{
    return [p.bank.ore<cost.ore?`แร่ดาวขาด ${cost.ore-p.bank.ore}`:'',p.bank.dust<cost.dust?`ฝุ่นดาวขาด ${cost.dust-p.bank.dust}`:''].filter(Boolean);
  }
}
