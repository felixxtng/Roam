const MEL={name:"Melbourne",region:"Victoria, Australia",lat:-37.8136,lon:144.9631,currency:"AUD",country:"Australia"};
const MONASH={id:"monash",name:"Monash University · Clayton",lat:-37.9105,lon:145.1362,start:"2027-08-09",end:"2027-08-20",cost:0,notes:"Campus accommodation"};
const CAT={All:"◉",Winter:"❄",Nature:"♧",Wildlife:"♧",Culture:"▤",Food:"♨",Coast:"≈",Adventure:"△",City:"◆",Other:"•"};
const data=[
["buller","Mount Buller","Winter",-37.14623,146.44986,0,"Snow season · alpine village","Snow play, sightseeing and skiing. Snow conditions vary; resort transport, entry, equipment and lifts cost extra.","https://www.mtbuller.com.au/","buller","winter",["car","bus"],"Mount Buller, Victoria"],
["penguin","Phillip Island Penguin Parade","Wildlife",-38.50858,145.14808,34,"Little penguins · evening","Watch little penguins return to shore at dusk. Plan the return journey carefully; late public transport is limited.","https://www.penguins.org.au/attractions/penguin-parade","penguin","all",["car","bus"],"Little penguin"],
["steps","1000 Steps · Dandenong Ranges","Nature",-37.88077,145.31873,0,"Rainforest hike · winter favourite","Follow the steep Kokoda Track Memorial Walk from Ferntree Gully. Check weather and park alerts before visiting.","https://www.parks.vic.gov.au/places-to-see/parks/dandenong-ranges-national-park/things-to-do/1000-steps-walk","steps","winter",["train","bus","car"],"Dandenong Ranges"],
["puffing","Puffing Billy Railway","Adventure",-37.906715,145.357522,65,"Heritage steam train · forest","Ride a heritage steam railway through the Dandenong Ranges. Return fares depend on the journey and date.","https://puffingbilly.com.au/","puffing","all",["train","bus","car"],"Puffing Billy Railway"],
["ngv","National Gallery of Victoria","Culture",-37.82272,144.96867,0,"Art · excellent rainy-day option","Explore international art and design. General entry is free; special exhibitions may be ticketed.","https://www.ngv.vic.gov.au/plan-your-visit/","ngv","winter",["train","bus","tram","car"],"National Gallery of Victoria"],
["garden","Royal Botanic Gardens","Nature",-37.82949,144.97955,0,"Gardens · peaceful walks","Wander through landscaped gardens, lakes and walking paths. General admission is free.","https://www.rbg.vic.gov.au/melbourne/","garden","all",["train","bus","tram","car"],"Royal Botanic Gardens Victoria"],
["lake","Lake Mountain Alpine Resort","Winter",-37.49517,145.87829,0,"Snow play · ski trails","A winter snow destination near Marysville. Resort entry, parking, rentals and transfers may cost extra; check the snow report.","https://www.lakemountainresort.com.au/","lake","winter",["car"],"Lake Mountain (Victoria)"],
["market","Queen Victoria Market","Food",-37.80749,144.95771,0,"Markets · local food","Explore Melbourne's historic fresh food and produce market. Entry is free; food and shopping are extra.","https://qvm.com.au/","market","all",["train","bus","tram","car"],"Queen Victoria Market"],
["museum","Melbourne Museum","Culture",-37.80324,144.9717,18,"Natural history · indoor","Discover Victoria's history, science and Bunjilaka Aboriginal Cultural Centre. Special exhibitions cost extra.","https://museumsvictoria.com.au/melbournemuseum/tickets/","","winter",["train","bus","tram","car"],"Melbourne Museum"],
["brighton","Brighton Beach","Coast",-37.91756,144.98641,0,"Colourful bathing boxes · views","Visit the famous bathing boxes and walk along the bay. Winter is ideal for photos rather than swimming.","https://www.visitmelbourne.com/regions/melbourne/see-and-do/nature-and-wildlife/beaches-and-coastlines/brighton-beach","brighton","all",["train","bus","car"],"Brighton, Victoria"],
["st-kilda","St Kilda Beach","Coast",-37.867,144.973,0,"Bay views · foreshore","Walk the foreshore, enjoy the cafés and check the current access arrangements for the penguin viewing area.","https://www.visitmelbourne.com/regions/melbourne/destinations/st-kilda","st-kilda","all",["train","tram","bus","car"],"St Kilda, Victoria"],
["healesville","Healesville Sanctuary","Wildlife",-37.68428,145.53134,50,"Australian wildlife · bushland","Meet Australia's native animals at the sanctuary. Adult admission is an estimate; check the zoo website.","https://www.zoo.org.au/healesville/","healesville","all",["car","bus","train"],"Healesville Sanctuary"],
["library","State Library Victoria","Culture",-37.8098,144.9652,0,"Architecture · reading rooms","See the iconic domed La Trobe Reading Room. General entry is free.","https://www.slv.vic.gov.au/visit","library","winter",["train","tram","bus","car"],"State Library Victoria"],
["federation","Federation Square","City",-37.81777,144.96931,0,"City landmark · cultural precinct","Discover exhibitions, public spaces and events near Flinders Street Station.","https://fedsquare.com/","federation","all",["train","tram","bus","car"],"Federation Square"],
["road","Twelve Apostles","Coast",-38.664,143.104,0,"Great Ocean Road · viewpoints","See the limestone stacks on the rugged Shipwreck Coast. A long public transport journey; a car or organised tour is more practical.","https://www.parks.vic.gov.au/places-to-see/parks/port-campbell-national-park","road","all",["car","bus"],"The Twelve Apostles (Victoria)"],
["wilsons","Wilsons Promontory","Nature",-39.032,146.324,0,"Coastal hikes · wildlife","Discover dramatic granite headlands, beaches and walking trails. Check park conditions and transport.","https://www.parks.vic.gov.au/places-to-see/parks/wilsons-promontory-national-park","wilsons","all",["car"],"Wilsons Promontory National Park"],
["yarra","Yarra Valley","Food",-37.650,145.502,0,"Vineyards · local produce","Explore the valley's scenery, cellar doors and food producers. Tastings and experiences cost extra.","https://www.visityarravalley.com.au/","","all",["car","bus"],"Yarra Valley"],
["daylesford","Daylesford","Nature",-37.341,144.143,0,"Lakes · mineral springs","A relaxing country town with lakeside trails, cafés and nearby hot springs. Spa admission is extra.","https://www.visitmelbourne.com/regions/daylesford-and-the-macedon-ranges","","winter",["car","train","bus"],"Daylesford, Victoria"]
].map(([id,name,cat,lat,lon,price,tag,desc,url,photo,season,modes,wiki])=>({id,name,cat,lat,lon,price,tag,desc,url,photo,season,modes,wiki,currency:"AUD"}));

Object.assign(CAT,{"Cafés":"☕","Pop-ups":"◇","Events":"♫","Sights":"◎"});
for(const [id,name,cat,lat,lon,price,tag,url] of [
["church","Church of Secular Coffee","Cafés",-37.9119,145.1338,8,"Clayton campus · coffee estimate","www.monash.edu"],
["wholefoods","Wholefoods","Cafés",-37.9116,145.1325,10,"Campus Centre · check semester hours","msa.monash.edu"],
["vanilla","Vanilla Lounge","Cafés",-37.8993,145.0896,12,"Oakleigh · coffee and pastries","vanillalounge.com.au"],
["higher","Higher Ground","Cafés",-37.8157,144.9526,25,"City brunch · estimate","www.highergroundmelbourne.com.au"],
["dukes","Dukes Coffee Roasters","Cafés",-37.8169,144.9655,6,"Flinders Lane · coffee estimate","www.dukescoffee.com.au"],
["chad","Chadstone","Pop-ups",-37.8862,145.083,0,"Shopping centre · check pop-up lineup","www.chadstone.com.au"],
["central","Melbourne Central","Pop-ups",-37.8102,144.9628,0,"Retail activations · check lineup","www.melbournecentral.com.au"],
["emporium","Emporium Melbourne","Pop-ups",-37.8119,144.9635,0,"Fashion pop-ups · check lineup","www.emporiummelbourne.com.au"],
["stage","Monash Performing Arts Centres","Events",-37.9133,145.1335,null,"Check performance dates and tickets","www.monash.edu/performing-arts-centres"],
["forum","Forum Melbourne","Events",-37.8166,144.9694,null,"Live music · check programme","forummelbourne.com.au"],
["arts","Arts Centre Melbourne","Events",-37.8202,144.968, null,"Check show dates and prices","www.artscentremelbourne.com.au"],
["hosier","Hosier Lane","Sights",-37.8164,144.969,0,"Street art walk","www.visitmelbourne.com"],
["jells","Jells Park","Nature",-37.898,145.202,0,"Lake and parkland trails","www.parks.vic.gov.au"],
["muma","Monash University Museum of Art","Culture",-37.8771,145.044,0,"Caulfield campus · check exhibitions","www.monash.edu/muma"],
["reserve","Valley Reserve","Nature",-37.8803,145.1305,0,"Bushland walks","www.monash.vic.gov.au"],
["acmi","ACMI","Culture",-37.8176,144.969,0,"Screen culture · special exhibitions extra","www.acmi.net.au"],
["abbots","Abbotsford Convent","Events",-37.8028,145.0038,null,"Check markets and exhibitions","abbotsfordconvent.com.au"],
["prahran","Prahran Market","Food",-37.8465,144.992,0,"Fresh produce and food stalls","www.prahranmarket.com.au"]
])data.push({id,name,cat,lat,lon,price,tag,url:"https://"+url+"/",season:"all",currency:"AUD",modes:["bus","car"],desc:tag+". Check the venue website for your date. Prices are indicative."});

Object.assign(CAT,{Restaurants:"♨",Bars:"◒",Desserts:"◍",Shops:"◇",Stays:"⌂",Transport:"↗",Essentials:"+",Activities:"△"});
for(const p of data){
 if(p.id==="church"){p.lat=-37.91150;p.lon=145.13432}
 if(p.id==="wholefoods"){p.lat=-37.91176;p.lon=145.13323}
}
