const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const store=new Map();
const localStorage={getItem:key=>store.get(key)??null,setItem:(key,v)=>store.set(key,v)};
const drafts=vm.runInNewContext(fs.readFileSync(__dirname+"/../dist/drafts.js","utf8")+"\nDrafts",{localStorage,structuredClone});
for(const key of ["roam-v2","roam-trip:Tokyo|35|139"]){
 const defaults={items:[],saved:[],custom:[],stays:[]};
 assert.equal(drafts.load(key,defaults),null);
 const old={dest:{name:"Tokyo"},notes:"Keep",items:[{id:7}]};
 store.set(key,JSON.stringify(old));
 const v=drafts.load(key,defaults);
 assert.equal(v.schemaVersion,1);
 assert.equal(v.items[0].id,7);
 assert.equal(v.custom.length,0);
 assert(drafts.write(key,v));
 assert.equal(drafts.load(key,defaults).notes,"Keep");
 const newer=JSON.stringify({...old,schemaVersion:2});
 store.set(key,newer);
 assert.throws(()=>drafts.load(key,defaults));
 assert(!drafts.write(key,v));
 assert.equal(store.get(key),newer);
}
console.log("Passed active and city draft compatibility checks");
