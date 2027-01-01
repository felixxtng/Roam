// Run with node scripts/check-global.cjs. All fixtures are synthetic.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const read=name=>fs.readFileSync(path.join(__dirname,"../dist",name),"utf8");
const app=read("app.js"),sky=read("sky.js");
const state={dest:{code:"SG",lat:1.29},start:"2028-02-28",end:"2028-03-01"};
const runtime={state,TextDecoder,L:{GridLayer:{extend(){}}}};
vm.createContext(runtime);
vm.runInContext(app.slice(app.indexOf("const days="),app.indexOf("const origin="))+
 app.slice(app.indexOf("const deg="),app.indexOf("function travel("))+
 sky.slice(sky.indexOf("const snowAreas="),sky.indexOf("const Sky="))+
 read("world.js").replace("return {create,nearby,cityPicks","return {venues,create,nearby,cityPicks")+
 ";this.venues=WorldMap.venues;this.dates=days;this.label=season;",runtime);
assert.equal(runtime.dates().join(","),"2028-02-28,2028-02-29,2028-03-01");
assert.equal(runtime.label("2027-12-03"),"Monsoon");
for(const [lat,lon,months] of [
 [1.29,103.85,[]],[22.32,114.17,[]],[-33.87,151.21,[]],[25.2,55.27,[]],
 [-37.81,144.96,[6,7,8]],[35.68,139.69,[1,2]],[43.06,141.35,[1,2,3,4,11,12]],
 [37.57,126.98,[1,2,12]],[40.71,-74,[1,2,3,12]]
])for(let m=1;m<=12;m++){
 const date="2027-"+String(m).padStart(2,"0")+"-01";
 assert.equal(runtime.winterScene(date,{lat,lon}),months.includes(m),[lat,lon,date].join(" "))
}
const point={layer:"poi",osm:23,extent:4096,type:1,name:"門","name:en":"Gate",
 class:"attraction",geometry:Uint8Array.from([9,128,32,128,32])};
const rows=runtime.venues([point,{...point,layer:"place"},{...point,name:"Café","name:en":"",class:"cafe",osm:24}],0,0,0);
assert.equal(rows.length,2);
assert.equal(rows[0].lat,0);assert.equal(rows[0].lon,0);
assert.equal(rows[0].cat,"Sights");assert.equal(rows[1].cat,"Cafés");
assert.ok(rows[0].tag.includes("門"));assert.notEqual(rows[0].id,rows[1].id);
assert.equal(runtime.venues([{...point,class:"bus_stop",name:"Before Gardens by the Bay","name:en":""}],0,0,0)[0].landmark,false);
assert.doesNotMatch(read("index.html"),/id="(?:mapType|globeBtn|globeSurface|destCountry|originLabel)"|vendor\/victoria.jpg/);
console.log("Passed global venue, date, snow and bundled UI checks");
