/* staff.js — স্টাফ (কর্মচারী): শুধু বিক্রয় (নগদ/বাকি), বাকি আদায় (কাস্টমার) ও নতুন কাস্টমার যোগ।
   বাকি সব মেনু/বাটন দেখা যাবে, কিন্তু ক্লিক করলে "No Access" দেখাবে। মালিকের জন্য কিছুই বদলায় না। */
const isStaff=()=>!!ME&&ME.role!=='owner';
const STAFF_PAGES=['pos:sale','due','parties','shortcuts','install','logout'];
let _staffT=0;
function staffDeny(store,rec){
  try{if(rec&&rec.del&&S[store]&&S[store].get(rec.id)===rec)delete rec.del}catch(e){} // আটকানো ডিলিটের চিহ্ন ফেরত
  const n=Date.now();if(n-_staffT<700)return;_staffT=n;
  try{toast('🚫 No Access — এই কাজের অনুমতি নেই','e')}catch(e){}
}
/* ১) ডেটা স্তরের পাহারা: স্টাফ শুধু নতুন বিক্রয় / কাস্টমার থেকে আদায় / নতুন কাস্টমার সেভ করতে পারে */
const staffOK=(store,rec)=>{
  if(!rec||rec.del||(S[store]&&S[store].has(rec.id)))return false;
  if(store==='docs')return rec.type==='sale';
  if(store==='money')return rec.kind==='payment_in';
  if(store==='parties')return rec.type==='customer';
  return false;
};
{
  const _sv=save,_sm=saveMany,_fd=fixDupNos;
  save=async function(store,rec){
    if(isStaff()&&!staffOK(store,rec)){staffDeny(store,rec);return rec}
    return _sv.apply(this,arguments);
  };
  saveMany=async function(store,recs){
    if(isStaff()){staffDeny(store,null);return}
    return _sm.apply(this,arguments);
  };
  fixDupNos=function(){if(isStaff())return Promise.resolve(0);return _fd.apply(this,arguments)};
}
/* ২) পেজ */
{
  const _go=go;
  /* ভেতর থেকে (রিজিউম/সিঙ্ক/লিংক) বন্ধ পেজে যেতে চাইলে চুপচাপ বিক্রয় পেজে */
  go=function(r,a){
    if(isStaff()&&!['logout','install','shortcuts','due','parties'].includes(r)){
      if(POS&&(POS.type!=='sale'||POS.editId||POS.fromOrder))POS=null;
      return _go('pos:sale',{});
    }
    return _go(r,a);
  };
  const _nd=newDoc;
  newDoc=function(type){if(isStaff()&&type!=='sale'){staffDeny();return}return _nd.apply(this,arguments)};
  /* স্টাফ শুধু কাস্টমার ট্যাব দেখবে */
  const _d=SCR.due,_p=SCR.parties;
  SCR.due=function(){if(isStaff())DT='customer';return _d.apply(this,arguments)};
  SCR.parties=function(){if(isStaff())PT='customer';return _p.apply(this,arguments)};
}
/* মেনুতে ক্লিক: বন্ধ পেজে গেলে No Access (অন্য মেনু আগের মতোই দেখা যায়) */
{
  const dr=document.getElementById('drawer');
  if(dr)dr.addEventListener('click',e=>{
    if(!isStaff())return;const m=e.target.closest('.mi');if(!m)return;
    if(STAFF_PAGES.includes(m.dataset.r))return;
    e.stopImmediatePropagation();e.preventDefault();closeDrawer();staffDeny();
  },true);
  const mn=document.getElementById('main');
  if(mn)mn.addEventListener('click',e=>{
    if(!isStaff())return;const t=e.target;
    const blk=t.closest('#cart input[data-f="price"],#s_disc')||((CUR.r==='parties'||CUR.r==='due')&&t.closest('[data-e],[data-led],[data-t="supplier"]'));
    if(blk){e.stopImmediatePropagation();e.preventDefault();staffDeny()}
  },true);
}
/* ৩) বিক্রয় পেজ: দাম বদল ও ছাড় বন্ধ; পণ্য যোগ/এডিট, সাপ্লায়ার, বিদ্যমান পার্টি এডিট বন্ধ */
{
  const _pf=productForm,_pt=partyForm,_py=payForm;
  productForm=function(){if(isStaff()){staffDeny();return}return _pf.apply(this,arguments)};
  partyForm=function(p,t){if(isStaff()&&(p||(t&&t!=='customer'))){staffDeny();return}return _pt.apply(this,arguments)};
  payForm=function(p){if(isStaff()&&(!p||p.type==='supplier')){staffDeny();return}return _py.apply(this,arguments)};

  const _pp=paintPOS;
  paintPOS=function(){_pp.apply(this,arguments);if(isStaff()&&POS){POS.dv=0;POS.dm='amt'}};
  const _pc=paintCart;
  paintCart=function(){
    _pc.apply(this,arguments);
    if(!isStaff())return;
    document.querySelectorAll('#cart input[data-f="price"]').forEach(i=>{i.readOnly=true;i.title='দাম বদলানো যাবে না'});
  };
  const _ps=paintSum;
  paintSum=function(){
    _ps.apply(this,arguments);
    if(!isStaff()||!POS)return;
    POS.dv=0;POS.dm='amt';
    const d=$('#s_disc');if(d){d.readOnly=true;d.value='';d.title='ছাড় দেওয়া যাবে না'}
    const m=$('#s_dm');if(m)m.style.display='none';
  };
  const _ap=posSave;
  posSave=function(print){
    if(isStaff()&&POS){
      if(POS.type!=='sale'||POS.editId){staffDeny();return Promise.resolve()}
      POS.dv=0;POS.dm='amt';
      POS.items.forEach(it=>{it.manual=false;autoPrice(it)}); // দাম সবসময় নির্ধারিত খুচরা/পাইকারী
    }
    return _ap.call(this,print);
  };
  const _sc=scanCode;
  scanCode=function(code,cam){
    if(isStaff()&&!findByBarcode(code)){
      try{beep(false)}catch(e){}
      if(cam)return '✗ এই বারকোডের পণ্য নেই: '+code;
      toast('পণ্য পাওয়া যায়নি: '+code,'e');return '';
    }
    return _sc.apply(this,arguments);
  };
}
