// IANA zone.tab reference locations for older city records without timezone IDs.
const zonePoints=[["AD",42.5,1.517,"Europe/Andorra"],["AE",25.3,55.3,"Asia/Dubai"],["AF",34.517,69.2,"Asia/Kabul"],["AG",17.05,-61.8,"America/Antigua"],["AI",18.2,-63.067,"America/Anguilla"],["AL",41.333,19.833,"Europe/Tirane"],["AM",40.183,44.5,"Asia/Yerevan"],["AO",-8.8,13.233,"Africa/Luanda"],["AQ",-77.833,166.6,"Antarctica/McMurdo"],["AQ",-66.283,110.517,"Antarctica/Casey"],["AQ",-68.583,77.967,"Antarctica/Davis"],["AQ",-66.667,140.017,"Antarctica/DumontDUrville"],["AQ",-67.6,62.883,"Antarctica/Mawson"],["AQ",-64.8,-64.1,"Antarctica/Palmer"],["AQ",-67.567,-68.133,"Antarctica/Rothera"],["AQ",-69.006,39.59,"Antarctica/Syowa"],["AQ",-72.011,2.535,"Antarctica/Troll"],["AQ",-78.4,106.9,"Antarctica/Vostok"],["AR",-34.6,-58.45,"America/Argentina/Buenos_Aires"],["AR",-31.4,-64.183,"America/Argentina/Cordoba"],["AR",-24.783,-65.417,"America/Argentina/Salta"],["AR",-24.183,-65.3,"America/Argentina/Jujuy"],["AR",-26.817,-65.217,"America/Argentina/Tucuman"],["AR",-28.467,-65.783,"America/Argentina/Catamarca"],["AR",-29.433,-66.85,"America/Argentina/La_Rioja"],["AR",-31.533,-68.517,"America/Argentina/San_Juan"],["AR",-32.883,-68.817,"America/Argentina/Mendoza"],["AR",-33.317,-66.35,"America/Argentina/San_Luis"],["AR",-51.633,-69.217,"America/Argentina/Rio_Gallegos"],["AR",-54.8,-68.3,"America/Argentina/Ushuaia"],["AS",-14.267,-170.7,"Pacific/Pago_Pago"],["AT",48.217,16.333,"Europe/Vienna"],["AU",-31.55,159.083,"Australia/Lord_Howe"],["AU",-54.5,158.95,"Antarctica/Macquarie"],["AU",-42.883,147.317,"Australia/Hobart"],["AU",-37.817,144.967,"Australia/Melbourne"],["AU",-33.867,151.217,"Australia/Sydney"],["AU",-31.95,141.45,"Australia/Broken_Hill"],["AU",-27.467,153.033,"Australia/Brisbane"],["AU",-20.267,149.0,"Australia/Lindeman"],["AU",-34.917,138.583,"Australia/Adelaide"],["AU",-12.467,130.833,"Australia/Darwin"],["AU",-31.95,115.85,"Australia/Perth"],["AU",-31.717,128.867,"Australia/Eucla"],["AW",12.5,-69.967,"America/Aruba"],["AX",60.1,19.95,"Europe/Mariehamn"],["AZ",40.383,49.85,"Asia/Baku"],["BA",43.867,18.417,"Europe/Sarajevo"],["BB",13.1,-59.617,"America/Barbados"],["BD",23.717,90.417,"Asia/Dhaka"],["BE",50.833,4.333,"Europe/Brussels"],["BF",12.367,-1.517,"Africa/Ouagadougou"],["BG",42.683,23.317,"Europe/Sofia"],["BH",26.383,50.583,"Asia/Bahrain"],["BI",-3.383,29.367,"Africa/Bujumbura"],["BJ",6.483,2.617,"Africa/Porto-Novo"],["BL",17.883,-62.85,"America/St_Barthelemy"],["BM",32.283,-64.767,"Atlantic/Bermuda"],["BN",4.933,114.917,"Asia/Brunei"],["BO",-16.5,-68.15,"America/La_Paz"],["BQ",12.151,-68.277,"America/Kralendijk"],["BR",-3.85,-32.417,"America/Noronha"],["BR",-1.45,-48.483,"America/Belem"],["BR",-3.717,-38.5,"America/Fortaleza"],["BR",-8.05,-34.9,"America/Recife"],["BR",-7.2,-48.2,"America/Araguaina"],["BR",-9.667,-35.717,"America/Maceio"],["BR",-12.983,-38.517,"America/Bahia"],["BR",-23.533,-46.617,"America/Sao_Paulo"],["BR",-20.45,-54.617,"America/Campo_Grande"],["BR",-15.583,-56.083,"America/Cuiaba"],["BR",-2.433,-54.867,"America/Santarem"],["BR",-8.767,-63.9,"America/Porto_Velho"],["BR",2.817,-60.667,"America/Boa_Vista"],["BR",-3.133,-60.017,"America/Manaus"],["BR",-6.667,-69.867,"America/Eirunepe"],["BR",-9.967,-67.8,"America/Rio_Branco"],["BS",25.083,-77.35,"America/Nassau"],["BT",27.467,89.65,"Asia/Thimphu"],["BW",-24.65,25.917,"Africa/Gaborone"],["BY",53.9,27.567,"Europe/Minsk"],["BZ",17.5,-88.2,"America/Belize"],["CA",47.567,-52.717,"America/St_Johns"],["CA",44.65,-63.6,"America/Halifax"],["CA",46.2,-59.95,"America/Glace_Bay"],["CA",46.1,-64.783,"America/Moncton"],["CA",53.333,-60.417,"America/Goose_Bay"],["CA",51.417,-57.117,"America/Blanc-Sablon"],["CA",43.65,-79.383,"America/Toronto"],["CA",63.733,-68.467,"America/Iqaluit"],["CA",48.759,-91.622,"America/Atikokan"],["CA",49.883,-97.15,"America/Winnipeg"],["CA",74.696,-94.829,"America/Resolute"],["CA",62.817,-92.083,"America/Rankin_Inlet"],["CA",50.4,-104.65,"America/Regina"],["CA",50.283,-107.833,"America/Swift_Current"],["CA",53.55,-113.467,"America/Edmonton"],["CA",69.114,-105.053,"America/Cambridge_Bay"],["CA",68.35,-133.717,"America/Inuvik"],["CA",49.267,-123.117,"America/Vancouver"],["CA",49.1,-116.517,"America/Creston"],["CA",55.767,-120.233,"America/Dawson_Creek"],["CA",58.8,-122.7,"America/Fort_Nelson"],["CA",60.717,-135.05,"America/Whitehorse"],["CA",64.067,-139.417,"America/Dawson"],["CC",-12.167,96.917,"Indian/Cocos"],["CD",-4.3,15.3,"Africa/Kinshasa"],["CD",-11.667,27.467,"Africa/Lubumbashi"],["CF",4.367,18.583,"Africa/Bangui"],["CG",-4.267,15.283,"Africa/Brazzaville"],["CH",47.383,8.533,"Europe/Zurich"],["CI",5.317,-4.033,"Africa/Abidjan"],["CK",-21.233,-159.767,"Pacific/Rarotonga"],["CL",-33.45,-70.667,"America/Santiago"],["CL",-45.567,-72.067,"America/Coyhaique"],["CL",-53.15,-70.917,"America/Punta_Arenas"],["CL",-27.15,-109.433,"Pacific/Easter"],["CM",4.05,9.7,"Africa/Douala"],["CN",31.233,121.467,"Asia/Shanghai"],["CN",43.8,87.583,"Asia/Urumqi"],["CO",4.6,-74.083,"America/Bogota"],["CR",9.933,-84.083,"America/Costa_Rica"],["CU",23.133,-82.367,"America/Havana"],["CV",14.917,-23.517,"Atlantic/Cape_Verde"],["CW",12.183,-69.0,"America/Curacao"],["CX",-10.417,105.717,"Indian/Christmas"],["CY",35.167,33.367,"Asia/Nicosia"],["CY",35.117,33.95,"Asia/Famagusta"],["CZ",50.083,14.433,"Europe/Prague"],["DE",52.5,13.367,"Europe/Berlin"],["DE",47.7,8.683,"Europe/Busingen"],["DJ",11.6,43.15,"Africa/Djibouti"],["DK",55.667,12.583,"Europe/Copenhagen"],["DM",15.3,-61.4,"America/Dominica"],["DO",18.467,-69.9,"America/Santo_Domingo"],["DZ",36.783,3.05,"Africa/Algiers"],["EC",-2.167,-79.833,"America/Guayaquil"],["EC",-0.9,-89.6,"Pacific/Galapagos"],["EE",59.417,24.75,"Europe/Tallinn"],["EG",30.05,31.25,"Africa/Cairo"],["EH",27.15,-13.2,"Africa/El_Aaiun"],["ER",15.333,38.883,"Africa/Asmara"],["ES",40.4,-3.683,"Europe/Madrid"],["ES",35.883,-5.317,"Africa/Ceuta"],["ES",28.1,-15.4,"Atlantic/Canary"],["ET",9.033,38.7,"Africa/Addis_Ababa"],["FI",60.167,24.967,"Europe/Helsinki"],["FJ",-18.133,178.417,"Pacific/Fiji"],["FK",-51.7,-57.85,"Atlantic/Stanley"],["FM",7.417,151.783,"Pacific/Chuuk"],["FM",6.967,158.217,"Pacific/Pohnpei"],["FM",5.317,162.983,"Pacific/Kosrae"],["FO",62.017,-6.767,"Atlantic/Faroe"],["FR",48.867,2.333,"Europe/Paris"],["GA",0.383,9.45,"Africa/Libreville"],["GB",51.508,-0.125,"Europe/London"],["GD",12.05,-61.75,"America/Grenada"],["GE",41.717,44.817,"Asia/Tbilisi"],["GF",4.933,-52.333,"America/Cayenne"],["GG",49.455,-2.536,"Europe/Guernsey"],["GH",5.55,-0.217,"Africa/Accra"],["GI",36.133,-5.35,"Europe/Gibraltar"],["GL",64.183,-51.733,"America/Nuuk"],["GL",76.767,-18.667,"America/Danmarkshavn"],["GL",70.483,-21.967,"America/Scoresbysund"],["GL",76.567,-68.783,"America/Thule"],["GM",13.467,-16.65,"Africa/Banjul"],["GN",9.517,-13.717,"Africa/Conakry"],["GP",16.233,-61.533,"America/Guadeloupe"],["GQ",3.75,8.783,"Africa/Malabo"],["GR",37.967,23.717,"Europe/Athens"],["GS",-54.267,-36.533,"Atlantic/South_Georgia"],["GT",14.633,-90.517,"America/Guatemala"],["GU",13.467,144.75,"Pacific/Guam"],["GW",11.85,-15.583,"Africa/Bissau"],["GY",6.8,-58.167,"America/Guyana"],["HK",22.283,114.15,"Asia/Hong_Kong"],["HN",14.1,-87.217,"America/Tegucigalpa"],["HR",45.8,15.967,"Europe/Zagreb"],["HT",18.533,-72.333,"America/Port-au-Prince"],["HU",47.5,19.083,"Europe/Budapest"],["ID",-6.167,106.8,"Asia/Jakarta"],["ID",-0.033,109.333,"Asia/Pontianak"],["ID",-5.117,119.4,"Asia/Makassar"],["ID",-2.533,140.7,"Asia/Jayapura"],["IE",53.333,-6.25,"Europe/Dublin"],["IL",31.781,35.224,"Asia/Jerusalem"],["IM",54.15,-4.467,"Europe/Isle_of_Man"],["IN",22.533,88.367,"Asia/Kolkata"],["IO",-7.333,72.417,"Indian/Chagos"],["IQ",33.35,44.417,"Asia/Baghdad"],["IR",35.667,51.433,"Asia/Tehran"],["IS",64.15,-21.85,"Atlantic/Reykjavik"],["IT",41.9,12.483,"Europe/Rome"],["JE",49.184,-2.107,"Europe/Jersey"],["JM",17.968,-76.793,"America/Jamaica"],["JO",31.95,35.933,"Asia/Amman"],["JP",35.654,139.745,"Asia/Tokyo"],["KE",-1.283,36.817,"Africa/Nairobi"],["KG",42.9,74.6,"Asia/Bishkek"],["KH",11.55,104.917,"Asia/Phnom_Penh"],["KI",1.417,173.0,"Pacific/Tarawa"],["KI",-2.783,-171.717,"Pacific/Kanton"],["KI",1.867,-157.333,"Pacific/Kiritimati"],["KM",-11.683,43.267,"Indian/Comoro"],["KN",17.3,-62.717,"America/St_Kitts"],["KP",39.017,125.75,"Asia/Pyongyang"],["KR",37.55,126.967,"Asia/Seoul"],["KW",29.333,47.983,"Asia/Kuwait"],["KY",19.3,-81.383,"America/Cayman"],["KZ",43.25,76.95,"Asia/Almaty"],["KZ",44.8,65.467,"Asia/Qyzylorda"],["KZ",53.2,63.617,"Asia/Qostanay"],["KZ",50.283,57.167,"Asia/Aqtobe"],["KZ",44.517,50.267,"Asia/Aqtau"],["KZ",47.117,51.933,"Asia/Atyrau"],["KZ",51.217,51.35,"Asia/Oral"],["LA",17.967,102.6,"Asia/Vientiane"],["LB",33.883,35.5,"Asia/Beirut"],["LC",14.017,-61.0,"America/St_Lucia"],["LI",47.15,9.517,"Europe/Vaduz"],["LK",6.933,79.85,"Asia/Colombo"],["LR",6.3,-10.783,"Africa/Monrovia"],["LS",-29.467,27.5,"Africa/Maseru"],["LT",54.683,25.317,"Europe/Vilnius"],["LU",49.6,6.15,"Europe/Luxembourg"],["LV",56.95,24.1,"Europe/Riga"],["LY",32.9,13.183,"Africa/Tripoli"],["MA",33.65,-7.583,"Africa/Casablanca"],["MC",43.7,7.383,"Europe/Monaco"],["MD",47.0,28.833,"Europe/Chisinau"],["ME",42.433,19.267,"Europe/Podgorica"],["MF",18.067,-63.083,"America/Marigot"],["MG",-18.917,47.517,"Indian/Antananarivo"],["MH",7.15,171.2,"Pacific/Majuro"],["MH",9.083,167.333,"Pacific/Kwajalein"],["MK",41.983,21.433,"Europe/Skopje"],["ML",12.65,-8.0,"Africa/Bamako"],["MM",16.783,96.167,"Asia/Yangon"],["MN",47.917,106.883,"Asia/Ulaanbaatar"],["MN",48.017,91.65,"Asia/Hovd"],["MO",22.197,113.542,"Asia/Macau"],["MP",15.2,145.75,"Pacific/Saipan"],["MQ",14.6,-61.083,"America/Martinique"],["MR",18.1,-15.95,"Africa/Nouakchott"],["MS",16.717,-62.217,"America/Montserrat"],["MT",35.9,14.517,"Europe/Malta"],["MU",-20.167,57.5,"Indian/Mauritius"],["MV",4.167,73.5,"Indian/Maldives"],["MW",-15.783,35.0,"Africa/Blantyre"],["MX",19.4,-99.15,"America/Mexico_City"],["MX",21.083,-86.767,"America/Cancun"],["MX",20.967,-89.617,"America/Merida"],["MX",25.667,-100.317,"America/Monterrey"],["MX",25.833,-97.5,"America/Matamoros"],["MX",28.633,-106.083,"America/Chihuahua"],["MX",31.733,-106.483,"America/Ciudad_Juarez"],["MX",29.567,-104.417,"America/Ojinaga"],["MX",23.217,-106.417,"America/Mazatlan"],["MX",20.8,-105.25,"America/Bahia_Banderas"],["MX",29.067,-110.967,"America/Hermosillo"],["MX",32.533,-117.017,"America/Tijuana"],["MY",3.167,101.7,"Asia/Kuala_Lumpur"],["MY",1.55,110.333,"Asia/Kuching"],["MZ",-25.967,32.583,"Africa/Maputo"],["NA",-22.567,17.1,"Africa/Windhoek"],["NC",-22.267,166.45,"Pacific/Noumea"],["NE",13.517,2.117,"Africa/Niamey"],["NF",-29.05,167.967,"Pacific/Norfolk"],["NG",6.45,3.4,"Africa/Lagos"],["NI",12.15,-86.283,"America/Managua"],["NL",52.367,4.9,"Europe/Amsterdam"],["NO",59.917,10.75,"Europe/Oslo"],["NP",27.717,85.317,"Asia/Kathmandu"],["NR",-0.517,166.917,"Pacific/Nauru"],["NU",-19.017,-169.917,"Pacific/Niue"],["NZ",-36.867,174.767,"Pacific/Auckland"],["NZ",-43.95,-176.55,"Pacific/Chatham"],["OM",23.6,58.583,"Asia/Muscat"],["PA",8.967,-79.533,"America/Panama"],["PE",-12.05,-77.05,"America/Lima"],["PF",-17.533,-149.567,"Pacific/Tahiti"],["PF",-9.0,-139.5,"Pacific/Marquesas"],["PF",-23.133,-134.95,"Pacific/Gambier"],["PG",-9.5,147.167,"Pacific/Port_Moresby"],["PG",-6.217,155.567,"Pacific/Bougainville"],["PH",14.587,120.968,"Asia/Manila"],["PK",24.867,67.05,"Asia/Karachi"],["PL",52.25,21.0,"Europe/Warsaw"],["PM",47.05,-56.333,"America/Miquelon"],["PN",-25.067,-130.083,"Pacific/Pitcairn"],["PR",18.468,-66.106,"America/Puerto_Rico"],["PS",31.5,34.467,"Asia/Gaza"],["PS",31.533,35.095,"Asia/Hebron"],["PT",38.717,-9.133,"Europe/Lisbon"],["PT",32.633,-16.9,"Atlantic/Madeira"],["PT",37.733,-25.667,"Atlantic/Azores"],["PW",7.333,134.483,"Pacific/Palau"],["PY",-25.267,-57.667,"America/Asuncion"],["QA",25.283,51.533,"Asia/Qatar"],["RE",-20.867,55.467,"Indian/Reunion"],["RO",44.433,26.1,"Europe/Bucharest"],["RS",44.833,20.5,"Europe/Belgrade"],["RU",54.717,20.5,"Europe/Kaliningrad"],["RU",55.756,37.618,"Europe/Moscow"],["UA",44.95,34.1,"Europe/Simferopol"],["RU",58.6,49.65,"Europe/Kirov"],["RU",48.733,44.417,"Europe/Volgograd"],["RU",46.35,48.05,"Europe/Astrakhan"],["RU",51.567,46.033,"Europe/Saratov"],["RU",54.333,48.4,"Europe/Ulyanovsk"],["RU",53.2,50.15,"Europe/Samara"],["RU",56.85,60.6,"Asia/Yekaterinburg"],["RU",55.0,73.4,"Asia/Omsk"],["RU",55.033,82.917,"Asia/Novosibirsk"],["RU",53.367,83.75,"Asia/Barnaul"],["RU",56.5,84.967,"Asia/Tomsk"],["RU",53.75,87.117,"Asia/Novokuznetsk"],["RU",56.017,92.833,"Asia/Krasnoyarsk"],["RU",52.267,104.333,"Asia/Irkutsk"],["RU",52.05,113.467,"Asia/Chita"],["RU",62.0,129.667,"Asia/Yakutsk"],["RU",62.656,135.554,"Asia/Khandyga"],["RU",43.167,131.933,"Asia/Vladivostok"],["RU",64.56,143.227,"Asia/Ust-Nera"],["RU",59.567,150.8,"Asia/Magadan"],["RU",46.967,142.7,"Asia/Sakhalin"],["RU",67.467,153.717,"Asia/Srednekolymsk"],["RU",53.017,158.65,"Asia/Kamchatka"],["RU",64.75,177.483,"Asia/Anadyr"],["RW",-1.95,30.067,"Africa/Kigali"],["SA",24.633,46.717,"Asia/Riyadh"],["SB",-9.533,160.2,"Pacific/Guadalcanal"],["SC",-4.667,55.467,"Indian/Mahe"],["SD",15.6,32.533,"Africa/Khartoum"],["SE",59.333,18.05,"Europe/Stockholm"],["SG",1.283,103.85,"Asia/Singapore"],["SH",-15.917,-5.7,"Atlantic/St_Helena"],["SI",46.05,14.517,"Europe/Ljubljana"],["SJ",78.0,16.0,"Arctic/Longyearbyen"],["SK",48.15,17.117,"Europe/Bratislava"],["SL",8.5,-13.25,"Africa/Freetown"],["SM",43.917,12.467,"Europe/San_Marino"],["SN",14.667,-17.433,"Africa/Dakar"],["SO",2.067,45.367,"Africa/Mogadishu"],["SR",5.833,-55.167,"America/Paramaribo"],["SS",4.85,31.617,"Africa/Juba"],["ST",0.333,6.733,"Africa/Sao_Tome"],["SV",13.7,-89.2,"America/El_Salvador"],["SX",18.051,-63.047,"America/Lower_Princes"],["SY",33.5,36.3,"Asia/Damascus"],["SZ",-26.3,31.1,"Africa/Mbabane"],["TC",21.467,-71.133,"America/Grand_Turk"],["TD",12.117,15.05,"Africa/Ndjamena"],["TF",-49.353,70.218,"Indian/Kerguelen"],["TG",6.133,1.217,"Africa/Lome"],["TH",13.75,100.517,"Asia/Bangkok"],["TJ",38.583,68.8,"Asia/Dushanbe"],["TK",-9.367,-171.233,"Pacific/Fakaofo"],["TL",-8.55,125.583,"Asia/Dili"],["TM",37.95,58.383,"Asia/Ashgabat"],["TN",36.8,10.183,"Africa/Tunis"],["TO",-21.133,-175.2,"Pacific/Tongatapu"],["TR",41.017,28.967,"Europe/Istanbul"],["TT",10.65,-61.517,"America/Port_of_Spain"],["TV",-8.517,179.217,"Pacific/Funafuti"],["TW",25.05,121.5,"Asia/Taipei"],["TZ",-6.8,39.283,"Africa/Dar_es_Salaam"],["UA",50.433,30.517,"Europe/Kyiv"],["UG",0.317,32.417,"Africa/Kampala"],["UM",28.217,-177.367,"Pacific/Midway"],["UM",19.283,166.617,"Pacific/Wake"],["US",40.714,-74.006,"America/New_York"],["US",42.331,-83.046,"America/Detroit"],["US",38.254,-85.759,"America/Kentucky/Louisville"],["US",36.83,-84.849,"America/Kentucky/Monticello"],["US",39.768,-86.158,"America/Indiana/Indianapolis"],["US",38.677,-87.529,"America/Indiana/Vincennes"],["US",41.051,-86.603,"America/Indiana/Winamac"],["US",38.376,-86.345,"America/Indiana/Marengo"],["US",38.492,-87.279,"America/Indiana/Petersburg"],["US",38.748,-85.067,"America/Indiana/Vevay"],["US",41.85,-87.65,"America/Chicago"],["US",37.953,-86.761,"America/Indiana/Tell_City"],["US",41.296,-86.625,"America/Indiana/Knox"],["US",45.108,-87.614,"America/Menominee"],["US",47.116,-101.299,"America/North_Dakota/Center"],["US",46.845,-101.411,"America/North_Dakota/New_Salem"],["US",47.264,-101.778,"America/North_Dakota/Beulah"],["US",39.739,-104.984,"America/Denver"],["US",43.614,-116.203,"America/Boise"],["US",33.448,-112.073,"America/Phoenix"],["US",34.052,-118.243,"America/Los_Angeles"],["US",61.218,-149.9,"America/Anchorage"],["US",58.302,-134.42,"America/Juneau"],["US",57.176,-135.302,"America/Sitka"],["US",55.127,-131.576,"America/Metlakatla"],["US",59.547,-139.727,"America/Yakutat"],["US",64.501,-165.406,"America/Nome"],["US",51.88,-176.658,"America/Adak"],["US",21.307,-157.858,"Pacific/Honolulu"],["UY",-34.909,-56.213,"America/Montevideo"],["UZ",39.667,66.8,"Asia/Samarkand"],["UZ",41.333,69.3,"Asia/Tashkent"],["VA",41.902,12.453,"Europe/Vatican"],["VC",13.15,-61.233,"America/St_Vincent"],["VE",10.5,-66.933,"America/Caracas"],["VG",18.45,-64.617,"America/Tortola"],["VI",18.35,-64.933,"America/St_Thomas"],["VN",10.75,106.667,"Asia/Ho_Chi_Minh"],["VU",-17.667,168.417,"Pacific/Efate"],["WF",-13.3,-176.167,"Pacific/Wallis"],["WS",-13.833,-171.733,"Pacific/Apia"],["YE",12.75,45.2,"Asia/Aden"],["YT",-12.783,45.233,"Indian/Mayotte"],["ZA",-26.25,28.0,"Africa/Johannesburg"],["ZM",-15.417,28.283,"Africa/Lusaka"],["ZW",-17.833,31.05,"Africa/Harare"]];
function zoneForPlace(p){
 if(p.timezone)return p.timezone;
 if(Streets.inMel(p.lon,p.lat))return "Australia/Melbourne";
 const local=zonePoints.filter(([code])=>code===p.code);
 let min=Infinity,name="UTC";
 for(const [,lat,lon,zone] of local.length?local:zonePoints){
   const km=dist(p,{lat,lon});
   if(km<min){min=km;name=zone}
 }
 return name
}
// NOAA approximate solar equations. Use local noon for the DST offset of the trip date.
function solarDay(date,p){
 const day=Date.parse(date+"T00:00:00Z"),year=new Date(day).getUTCFullYear();
 const jan=Date.UTC(year,0,1),angle=2*Math.PI*(day-jan)/(Date.UTC(year+1,0,1)-jan);
 const c=Math.cos,s=Math.sin,rad=Math.PI/180;
 const eq=229.18*(.000075+.001868*c(angle)-.032077*s(angle)-.014615*c(2*angle)-.040849*s(2*angle));
 const decl=.006918-.399912*c(angle)+.070257*s(angle)-.006758*c(2*angle)+.000907*s(2*angle)-.002697*c(3*angle)+.00148*s(3*angle);
 let offset=Math.round(p.lon/15)*60;
 try{
   const fmt=new Intl.DateTimeFormat("en-GB",{timeZone:zoneForPlace(p),hourCycle:"h23",hour:"numeric",minute:"numeric",year:"numeric",month:"numeric",day:"numeric"});
   const now=day+(720-offset)*60000;
   const t=Object.fromEntries(fmt.formatToParts(now).map(o=>[o.type,+o.value]));
   offset=(Date.UTC(t.year,t.month-1,t.day,t.hour,t.minute)-now)/60000
 }catch{}
 const noon=720-4*p.lon-eq+offset;
 const a=s(p.lat*rad)*s(decl),b=c(p.lat*rad)*c(decl);
 const threshold=(s(-.833*rad)-a)/b;
 const sunset=Math.abs(threshold)<=1?Math.round(noon+Math.acos(threshold)*4/rad):null;
 return {sunset,altitude:min=>Math.asin(Math.min(1,Math.max(-1,a+b*c((min-noon)*rad/4))))/rad}
}
// Decorative seasonal windows, not live weather. Unknown locations stay clear.
// Match geographically so city aliases, translations and local stays work too.
const snowAreas=[
 // Centre latitude, longitude, radius (km), local months
 [43.06,141.35,55,[11,12,1,2,3,4]], [35.68,139.69,42,[1,2]],
 [37.57,126.98,55,[12,1,2]], [39.90,116.4,65,[12,1,2]],
 [47.92,106.92,60,[10,11,12,1,2,3,4]], [41.01,28.97,40,[1,2]],
 [51.51,-.13,50,[1,2]], [48.86,2.35,45,[1,2]], [52.52,13.4,55,[12,1,2]],
 [59.33,18.06,60,[11,12,1,2,3]], [60.17,24.94,60,[11,12,1,2,3]],
 [59.91,10.75,55,[11,12,1,2,3]], [64.15,-21.94,60,[11,12,1,2,3,4]],
 [40.71,-74,65,[12,1,2,3]], [42.36,-71.06,65,[12,1,2,3]],
 [41.88,-87.63,70,[11,12,1,2,3]], [43.65,-79.38,65,[11,12,1,2,3]],
 [49.28,-123.12,40,[12,1,2]], [47.61,-122.33,35,[12,1,2]],
 [61.22,-149.90,75,[10,11,12,1,2,3,4]],
 // Keep the original Melbourne winter theme for trips to Victoria's snowfields.
 [-37.81,144.96,50,[6,7,8]], [-37.15,146.45,26,[6,7,8,9]],
 [-36.86,147.28,24,[6,7,8,9]], [-37.5,145.88,10,[6,7,8]]
];
function winterScene(date,p){
 if(!p||Math.abs(p.lat)<25)return false;
 const month=Number(date.slice(5,7));
 return snowAreas.some(([lat,lon,radius,months])=>months.includes(month)&&Math.abs(lat-p.lat)<1&&dist(p,{lat,lon})<=radius)
}
const Sky=(()=>{
 const host=$("explore"),mapEl=$("map");
 const weather=document.createElement("div"),control=document.createElement("div");
 weather.id="weather";weather.setAttribute("aria-hidden","true");
 control.id="localTime";
 control.innerHTML='<span aria-hidden="true"></span><output></output><input aria-label="Preview local time" type="range" min="0" max="1439" step="1">';
 host.append(weather,control);
 const slider=control.querySelector("input"),time=control.querySelector("output"),orb=control.firstChild;
 const motion=matchMedia("(prefers-reduced-motion: reduce)");
 let current=540,frame,originDay,model,localDate,location,previous=-1;
 function snow(active){
   if(weather.childElementCount===0&&active){
     for(let i=0;i<65;i++){
       const f=document.createElement("i");
       const speed=14+Math.random()*19;
       f.style.cssText="left:"+Math.random()*100+"%;width:"+(2.3+Math.random()*2.8)+"px;animation-duration:"+speed+"s;animation-delay:"+(-Math.random()*speed)+"s;--drift:"+(Math.random()*110-55)+"px";
       weather.append(f)
     }
   }
   weather.classList.toggle("winter",active)
 }
 function draw(t){
   current=t;
   const minute=Math.round(t);
   if(previous===minute)return;
   previous=minute;
   const day=Math.floor(minute/1440),m=minute%1440;
   const date=new Date(originDay+day*86400000).toISOString().slice(0,10);
   if(date!==localDate){
     localDate=date;model=solarDay(date,location);
     snow(winterScene(date,location));
     control.title=model.sunset===null?"Local time":"Local time · Sunset ≈ "+clock(model.sunset);
   }
   const altitude=model.altitude(m);
   const u=Math.min(1,Math.max(0,(6-altitude)/15));
   const darkness=u*u*(3-2*u);
   const amber=Math.exp(-((altitude/5)**2));
   const night=darkness.toFixed(4);
   mapEl.style.setProperty("--night",night);
   weather.style.setProperty("--night",night);
   weather.classList.toggle("afterDark",darkness>.62);
   weather.style.setProperty("--dusk",amber.toFixed(3));
   orb.textContent=darkness>.65?"☾":"☀";
   time.textContent=clock(minute);
   slider.value=m;slider.setAttribute("aria-valuetext",clock(minute))
 }
 // Spend more of long playback intervals near the horizon, where the light changes fastest.
 function timeline(from,to){
   const span=to-from;
   if(Math.abs(span)<90||motion.matches)return f=>from+span*f;
   const weights=[0],steps=120;
   let dateOffset,sky;
   for(let i=0;i<steps;i++){
     const t=from+span*(i+.5)/steps,offset=Math.floor(t/1440);
     if(offset!==dateOffset){
       dateOffset=offset;
       const date=new Date(originDay+offset*86400000).toISOString().slice(0,10);
       sky=date===localDate?model:solarDay(date,location)
     }
     const angle=sky.altitude(t%1440);
     weights.push(weights[i]+1+Math.min(6,Math.abs(span)/90)*Math.exp(-(((angle+1.5)/6)**2)))
   }
   return f=>{
     const t=f*weights[steps];
     let i=1;
     while(i<steps&&weights[i]<t)i++;
     return from+span*(i-1+(t-weights[i-1])/(weights[i]-weights[i-1]))/steps
   }
 }
 function seek(target){
   cancelAnimationFrame(frame);
   if(motion.matches||Math.abs(target-current)<3){draw(target);return}
   const interpolate=timeline(current,target),start=performance.now();
   function tween(now){
     const f=Math.min(1,(now-start)/1550);
     draw(interpolate(f*f*(3-2*f)));
     if(f<1)frame=requestAnimationFrame(tween)
   }
   frame=requestAnimationFrame(tween)
 }
 function open(points){

   cancelAnimationFrame(frame);
   originDay=Date.parse(focusDate+"T00:00:00Z");
   const first=points[0];
   const origin=points.find(mapped);
   location=origin&&dist(origin,state.dest)>300?origin:state.dest;
   localDate=null;previous=-1;
   draw(first?.begin??minutes(state.depart?.[focusDate]||"09:00"))
 }
 slider.oninput=()=>{stopPlay();cancelAnimationFrame(frame);draw(+slider.value)};
 return {open,seek,set(t){cancelAnimationFrame(frame);draw(t)},leave(){
   cancelAnimationFrame(frame);snow(false);mapEl.style.removeProperty("--night")
 }}
})();
