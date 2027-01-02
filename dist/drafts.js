// Keep the original keys so existing browsers can use their saved trips.
const Drafts=(()=>{
 const schema=1,blocked=new Set();
 function load(key,defaults){
   try{
     const raw=localStorage.getItem(key);
     if(raw===null)return null;
     const draft=JSON.parse(raw);
     if(!draft?.dest||![undefined,0,schema].includes(draft.schemaVersion)||
       ["items","saved","custom","stays"].some(k=>k in draft&&!Array.isArray(draft[k])))
       throw new Error("Unsupported trip format");
     return {...structuredClone(defaults),...draft,schemaVersion:schema}
   }catch{
     blocked.add(key);
     throw new Error("Can't open this draft. Its saved copy has been left untouched.")
   }
 }
 function write(key,draft){
   if(blocked.has(key))return false;
   try{
     localStorage.setItem(key,JSON.stringify({...draft,schemaVersion:schema}));
     return true
   }catch{return false}
 }
 return {load,write}
})();
