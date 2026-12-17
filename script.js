"use strict";
/* VICFISH v4 */

const SUPABASE_URL = "https://ixbtakpbdoupuozqvfgr.supabase.co";
const SUPABASE_KEY = "sb_publishable_FAc_Q5HWg4cXfOhogceqwg_E9tMC47s";
const BUCKET = "catch-photos";
const LS_KEY = "vicfish_local_catches_v4";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const state = {
  species: [], waterways: [], rigs: [], catches: [],
  user: null, profile: null, sb: null, mode: "login",
  sf: "all", wf: "all", wr: "all", rf: "all", selected: null,
  file: null, previewUrl: null, photos: new Map(), locationPhotoRequest: 0,
  waterwaysReady: null, mapCatchCounts: new Map(),
  premiumActive: false, premiumCanManage: false, premiumLoading: false,
  premiumUserId: null, premiumRefreshAt: 0, premiumExpiresAt: 0,
  premiumExpiryTimer: null, premiumStatusText: "", premiumStatusState: ""
};

/* ---------- DATA ---------- */
const COD_RULE = "General closed season 1 September–30 November inclusive. Size and bag limits and exemptions depend on the waterway. Confirm with the VFA.";
const PROT_RULE = "Protected species. Do not target, take or possess. Release accidental catches carefully.";
const S = (name, sci, group, status, locs, methods, baits, tip, rule) => ({
  name, sci, group, status,
  locs: locs.split(","), methods: methods.split(","),
  baits: baits ? baits.split(",") : [], tip,
  rule: rule || "Check current VFA size, bag and seasonal rules for this species and waterway."
});

const SPECIES = [
  S("Murray Cod","Maccullochella peelii","freshwater","seasonal","Murray River,Goulburn River,Ovens River,Lake Eildon,Lake Eppalock","Large hardbodies,Spinnerbaits,Surface lures","Yabbies,Bardi grubs","Work lures tight to snags, rock bars and shaded banks. Dusk and night are productive for surface lures.",COD_RULE),
  S("Golden Perch","Macquaria ambigua","freshwater","check","Murray River,Goulburn River,Lake Eildon,Lake Eppalock,Lake Nagambie","Vibes,Spinnerbaits,Soft plastics","Worms,Yabbies","Also called callop or yellowbelly. Search depth changes and submerged timber."),
  S("Silver Perch","Bidyanus bidyanus","freshwater","check","Murray River,Goulburn River","Small soft plastics,Light bait rigs","Worms","Use light tackle around schools in deeper pools."),
  S("Macquarie Perch","Macquaria australasica","freshwater","protected","Yarra River,Goulburn River,Upper Murray catchment","Do not target","","Learn to identify it and release accidental catches.","Statewide bag limit is zero. Check the VFA for details."),
  S("Trout Cod","Maccullochella macquariensis","freshwater","protected","Murray River","Do not target","","Easily confused with Murray cod. Release immediately.",PROT_RULE),
  S("Australian Bass","Percalates novemaculeata","freshwater","check","Mitchell River,Tambo River,Gippsland rivers","Surface lures,Small hardbodies,Soft plastics","Worms","Cast small lures against snags and shaded banks."),
  S("Estuary Perch","Percalates colonorum","estuary","check","Yarra River,Maribyrnong River,Gippsland estuaries","Soft plastics,Small hardbodies,Vibes","Worms,Prawns","Work plastics around pylons, timber and current seams."),
  S("Redfin Perch","Perca fluviatilis","freshwater","check","Lilydale Lake,Sugarloaf Reservoir,Lake Eppalock,Lake Wendouree","Soft plastics,Blades,Vibes","Worms","Find schools around weed edges and vary lure depth."),
  S("Common Carp","Cyprinus carpio","freshwater","check","Murray River,Yarra River,Edgars Creek,Malcolm Creek","Running sinker rig,Float rig,Feeder rig","Corn,Worms,Bread","Look for muddy, feeding fish in shallow water."),
  S("Brown Trout","Salmo trutta","freshwater","check","Goulburn River,Rubicon River,Lake Purrumbete","Spinners,Hardbodies,Fly fishing","Worms","Match presentation to water clarity and flow. Trout rules vary by waterway."),
  S("Rainbow Trout","Oncorhynchus mykiss","freshwater","check","Lake Eildon,Lake Purrumbete,Goulburn River","Spoons,Spinners,Fly fishing","Worms","Adjust depth and retrieve speed to fish activity."),
  S("River Blackfish","Gadopsis marmoratus","freshwater","check","Goulburn River,Ovens River,Ford Creek","Small bait presentations","Worms","Fish shaded pools and woody cover in clear streams."),
  S("Short-finned Eel","Anguilla australis","freshwater","check","Yarra River,Merri Creek,Gippsland wetlands","Bait fishing","Worms","Often found near muddy banks and cover."),
  S("Australian Grayling","Prototroctes maraena","freshwater","protected","Gippsland coastal rivers","Do not target","","Protected native fish. Learn to recognise it.",PROT_RULE),
  S("Flathead","Platycephalus bassensis","saltwater","check","Port Phillip Bay,Western Port,Patterson River","Soft plastics,Paternoster rig,Running sinker rig","Prawns,Pilchards","Work plastics slowly across sand and channel edges."),
  S("Dusky Flathead","Platycephalus fuscus","estuary","check","Gippsland Lakes,Mallacoota Inlet","Soft plastics,Hardbodies","Prawns,Fish baits","Search drop-offs and shallow flats with the tide."),
  S("Yellow-eye Mullet","Aldrichetta forsteri","saltwater","check","Port Phillip Bay,Western Port,Gippsland Lakes","Float rig,Small bait rigs","Worms","Light tackle and small baits."),
  S("King George Whiting","Sillaginodes punctatus","saltwater","check","Port Phillip Bay,Western Port,Corio Bay","Running sinker rig,Paternoster rig","Worms,Squid strips","Fish sand patches next to seagrass with light sinkers."),
  S("Sand Whiting","Sillago ciliata","saltwater","check","Western Port,Port Phillip Bay","Running sinker rig","Worms,Prawns","Small baits over clean sand."),
  S("Black Bream","Acanthopagrus butcheri","estuary","check","Yarra River,Patterson River,Gippsland Lakes,Barwon River","Soft plastics,Crankbaits,Running sinker rig","Prawns,Worms","Light presentations around structure and current seams."),
  S("Snapper","Chrysophrys auratus","saltwater","check","Port Phillip Bay,Western Port,Portland","Paternoster rig,Running sinker rig,Soft plastics","Pilchards,Squid","Match sinker weight to depth and current. Fish reef and rubble."),
  S("Gummy Shark","Mustelus antarcticus","saltwater","check","Port Phillip Bay,Western Port,Bass Strait","Running sinker rig,Paternoster rig","Squid,Fish baits","Check shark-specific rules before keeping one."),
  S("Australian Salmon","Arripis trutta","saltwater","check","Ocean Grove,Barwon Heads,Portland","Metal slices,Poppers,Soft plastics","Pilchards","Watch for birds and surface activity."),
  S("Tailor","Pomatomus saltatrix","saltwater","check","Port Phillip Bay,Western Port,Gippsland coast","Metal slices,Hardbodies","Pilchards","Use bite-resistant leader."),
  S("Yellowtail Kingfish","Seriola lalandi","saltwater","check","Port Phillip Heads,Western Port,Portland,Apollo Bay","Stickbaits,Live-bait rigs,Metal jigs","Squid,Yellowtail Scad,Small baitfish","A fast, powerful pelagic fish. Look for bait schools around headlands and offshore structure; use heavy tackle and check current area-specific rules."),
  S("Australian Bonito","Sarda australis","saltwater","check","Port Phillip Heads,Western Port,Portland","Metal slices,Small hardbodies,Trolled lures","Pilchards,Small baitfish","A schooling speedster found around coastal headlands and offshore bait schools. Cast metals into surface activity and check current rules."),
  S("Blue Warehou","Seriolella brama","saltwater","check","Bass Strait,Portland,Western Port","Paternoster rig,Deep-water rigs","Squid,Pilchards","A southern offshore species found around deeper reefs and shelf waters. Confirm local availability and current rules."),
  S("Ocean Jacket","Nelusetta ayraudi","saltwater","check","Port Phillip Bay,Western Port,Portland","Paternoster rig,Light bait rigs","Squid,Prawns","A common inshore and reef species. Use small baits around structure and check current size and bag limits."),
  S("Blue Mackerel","Scomber australasicus","saltwater","check","Port Phillip Bay,Western Port,Portland","Metal slices,Trolled lures,Bait jigs","Pilchards,Small baitfish","A schooling pelagic fish that follows bait. Look for birds and surface activity, and use small metals or bait jigs."),
  S("John Dory","Zeus faber","saltwater","check","Port Phillip Bay,Western Port,Gippsland Lakes","Live-bait rigs,Paternoster rig","Small fish,Pilchards","A distinctive ambush predator found around deeper structure. Fish live bait or fresh strips near the bottom and check local rules."),
  S("Mulloway","Argyrosomus japonicus","estuary","check","Gippsland Lakes,Yarra River mouth,Portland","Large soft plastics,Hardbodies","Squid,Fish baits","Fish deep channels and river mouths."),
  S("Southern Calamari","Sepioteuthis australis","saltwater","check","Port Phillip Bay,Western Port,Queenscliff","Squid jigs","","Work jigs over seagrass and sandy edges.","Check current VFA rules for cephalopods."),
  S("Southern Garfish","Hyporhamphus melanochir","saltwater","check","Port Phillip Bay,Western Port","Float rig","Small baits","Light tackle near seagrass."),
  S("Leatherjacket","Meuschenia scaber","saltwater","check","Port Phillip Bay,Western Port","Light bait rigs","Worms,Prawns","Use small hooks and check bait often."),
  S("Elephant Fish","Callorhinchus milii","saltwater","check","Port Phillip Bay,Western Port","Bottom rigs","Squid,Fish baits","Identify carefully and check species rules."),
  S("Australian Herring","Arripis georgianus","saltwater","check","Portland,Apollo Bay,Port Phillip Bay","Small metal lures,Light bait rigs","Small fish baits,Pilchards","A schooling fish of surf beaches and bays. Look for schools and use small presentations."),
  S("Rock Ling","Genypterus tigerinus","saltwater","check","Portland,Bass Strait","Bottom rigs","Squid,Fish baits","A bottom-dwelling fish of offshore reef. Fish suitable structure and identify the species correctly."),
  S("Blue Grenadier","Macruronus novaezelandiae","saltwater","check","Bass Strait,Portland offshore","Deep-water rigs","Squid,Fish baits","A deep-water species found offshore. A specialised target, so check local conditions and rules."),
  S("Long-finned Eel","Anguilla reinhardtii","freshwater","check","Gippsland rivers,Yarra River,Latrobe River","Bait fishing","Worms,Fish baits","Look around submerged cover and deeper pools, especially at night."),
  S("Australian Smelt","Retropinna semoni","freshwater","check","Murray River,Goulburn River,Yarra River","Observation only","","A small native schooling fish and an important food for larger predators."),
  S("Atlantic Salmon","Salmo salar","freshwater","check","Lake Purrumbete,Lake Bullen Merri","Trolled lures,Spoons,Soft plastics","Worms","Stocked in a few deep western lakes. Troll or cast lures along drop-offs early and late in the day."),
  S("Chinook Salmon","Oncorhynchus tshawytscha","freshwater","check","Lake Purrumbete,Lake Bullen Merri","Trolled lures,Spoons,Soft plastics","Worms","Stocked in a few deep western lakes. Fish cool, deep water and troll at different depths."),
  S("Tench","Tinca tinca","freshwater","check","Lake Wendouree,Lake Burrumbeet","Float rig,Feeder rig","Worms,Corn,Bread","A bottom-feeding introduced fish of weedy lakes. Use light gear and fish at dawn and dusk."),
  S("Goldfish","Carassius auratus","freshwater","check","Merri Creek,Edgars Creek,Lake Wendouree","Float rig","Bread,Worms","Common in urban waters. Small hooks and bread work. Never release unwanted fish."),
  S("Eastern Gambusia","Gambusia holbrooki","freshwater","check","Urban creeks,Wetlands","Observation only","","A tiny introduced pest fish. Never move fish between waterways."),
  S("Freshwater Catfish","Tandanus tandanus","freshwater","check","Murray River,Goulburn River","Bait fishing","Worms,Yabbies","Rare in Victoria. Confirm the rules before keeping any.","Rare in Victoria and may be protected in many waters. Check the current VFA rules."),
  S("Two-spined Blackfish","Gadopsis bispinosus","freshwater","check","Ovens River,Kiewa River","Small bait presentations","Worms","A cool-water native of upper rivers. Fish shaded pools and woody cover."),
  S("Common Galaxias","Galaxias maculatus","freshwater","check","Gippsland coastal streams,Yarra River","Observation only","","A small native fish common in coastal streams."),
  S("Mountain Galaxias","Galaxias olidus","freshwater","check","Delatite River,Victorian alpine streams","Observation only","","A small native fish of cool streams and headwaters."),
  S("Southern Pygmy Perch","Nannoperca australis","freshwater","check","Wetlands,Coastal streams","Observation only","","A small native fish of weedy wetlands. Protect its habitat."),
  S("Carp Gudgeon","Hypseleotris klunzingeri","freshwater","check","Murray River,Wetlands","Observation only","","A tiny native fish found among weed in slow water."),
  S("Flathead Gudgeon","Philypnodon grandiceps","freshwater","check","Yarra River,Urban creeks","Observation only","","A small native bottom-dweller often seen in urban creeks."),
  S("Murray River Rainbowfish","Melanotaenia fluviatilis","freshwater","check","Murray River,Goulburn River","Observation only","","A colourful small native fish. Avoid disturbing populations."),
  S("Yabby","Cherax destructor","freshwater","check","Murray River,Lake Eppalock,Lake Wendouree","Drop nets,Opera house traps","Meat scraps,Pellets","Rules on traps and nets vary by waterway. Check the VFA gear rules before you set anything."),
  S("Murray Crayfish","Euastacus armatus","freshwater","check","Murray River,Goulburn River","Do not target","","A slow-growing native crayfish. Strict rules apply.","Heavily restricted. Check the current VFA rules before taking any."),
  S("Thresher Shark","Alopias vulpinus","saltwater","check","Portland,Bass Strait,Port Phillip Heads","Livebait rigs,Large bait rigs,Trolled baits","Whole fish baits,Squid","A powerful offshore shark with a very long tail. Use heavy tackle and a strong trace, and follow all shark rules."),
  S("School Shark","Galeorhinus galeus","saltwater","check","Port Phillip Bay,Western Port,Bass Strait","Running sinker rig,Paternoster rig","Pilchards,Squid,Fish baits","Often fished like gummy shark. Check the shark-specific rules before keeping one."),
  S("Bronze Whaler","Carcharhinus brachyurus","saltwater","check","Portland,Port Phillip Heads,Western Port","Livebait rigs,Large fish baits","Whole fish baits","Fast and toothy: use a strong trace and handle with care. Follow shark rules."),
  S("Seven-gill Shark","Notorynchus cepedianus","saltwater","check","Port Phillip Bay,Western Port","Large bait rigs","Fish baits","A large coastal shark. Check protection and handling rules before targeting."),
  S("Port Jackson Shark","Heterodontus portusjacksoni","saltwater","check","Port Phillip Bay,Western Port","Bottom bait rigs","Squid,Pilchards","Often hooked by accident on bait. Support the body and release it unharmed."),
  S("Southern Fiddler Ray","Trygonorrhina dumerilii","saltwater","check","Port Phillip Bay,Western Port","Bottom bait rigs","Squid,Pilchards","Release carefully, keeping it in the water where you can."),
  S("Smooth Stingray","Bathytoshia brevicaudata","saltwater","check","Western Port,Port Phillip Bay","Bottom bait rigs","Squid,Fish baits","Large and powerful with a barbed tail. Handle with great care."),
  S("Southern Eagle Ray","Myliobatis tenuicaudatus","saltwater","check","Port Phillip Bay,Western Port","Bottom bait rigs","Squid,Prawns","Has a venomous tail spine. Release carefully."),
  S("Mako Shark","Isurus oxyrinchus","saltwater","check","Portland,Bass Strait","Livebait rigs,Trolled baits","Whole fish baits","An offshore speedster that needs heavy gear. Follow all shark rules."),
  S("Blue Shark","Prionace glauca","saltwater","check","Portland,Bass Strait","Large bait rigs,Berley trails","Pilchards,Fish baits","A slender offshore shark. Use strong tackle and follow the shark rules."),
  S("Great White Shark","Carcharodon carcharias","saltwater","protected","Bass Strait,Portland","Do not target","","A protected species. Never target or take one.",PROT_RULE),
  S("Southern Bluefin Tuna","Thunnus maccoyii","saltwater","check","Portland,Bass Strait","Trolled lures,Poppers,Livebait rigs","Pilchards,Live baits","An offshore powerhouse. Use heavy tackle and check the tuna rules before you go."),
  S("Albacore","Thunnus alalunga","saltwater","check","Portland,Bass Strait","Trolled lures,Jigs","Pilchards","A schooling offshore tuna, often found in clean blue water."),
  S("Blue-eye Trevalla","Hyperoglyphe antarctica","saltwater","check","Portland,Bass Strait","Deep dropper rigs","Squid,Fish baits","A deep-water table fish. Use heavy sinkers and strong gear."),
  S("Bight Redfish","Centroberyx gerrardi","saltwater","check","Portland,Bass Strait","Paternoster rig,Bottom rigs","Squid,Pilchards","A reef fish of deeper offshore water."),
  S("Jackass Morwong","Nemadactylus macropterus","saltwater","check","Portland,Western Port,Apollo Bay","Paternoster rig,Bottom rigs","Squid,Pilchards,Prawns","A common reef and bottom fish. Small hooks and fresh bait work well."),
  S("Silver Trevally","Pseudocaranx georgianus","saltwater","check","Port Phillip Bay,Western Port,Portland","Running sinker rig,Small soft plastics","Pilchards,Prawns,Squid","A schooling fish found over reef and sand. Berley helps bring them in."),
  S("Yellowtail Scad","Trachurus novaezelandiae","saltwater","check","Port Phillip Bay,Western Port","Bait jigs,Float rig","Small baits","Small and schooling, and excellent live bait for bigger fish."),
  S("Jack Mackerel","Trachurus declivis","saltwater","check","Port Phillip Bay,Portland","Bait jigs","Small baits","A schooling baitfish often used as livebait."),
  S("Australian Anchovy","Engraulis australis","saltwater","check","Port Phillip Bay,Western Port","Bait jigs","","A small schooling baitfish that predators feed on."),
  S("Australian Pilchard","Sardinops sagax","saltwater","check","Port Phillip Bay,Portland","Bait jigs","","A key baitfish, also widely used as bait."),
  S("Sea Sweep","Scorpis aequipinnis","saltwater","check","Portland,Western Port","Light bait rigs","Prawns,Worms","A reef fish that schools around rocky structure. Use light gear."),
  S("Luderick","Girella tricuspidata","estuary","check","Gippsland Lakes,Mallacoota Inlet","Float rig","Weed,Bread","Vegetarian: fish a float rig with green weed near rock walls and jetties."),
  S("Zebrafish","Girella zebra","saltwater","check","Portland,Lorne","Float rig,Light bait rigs","Weed,Bread","A rock-ledge fish that eats weed. Fish close to the rocks."),
  S("Silver Drummer","Kyphosus sydneyanus","saltwater","check","Portland,Lorne,Apollo Bay","Float rig,Light bait rigs","Weed,Bread","A strong weed-eating fish of rocky coastlines."),
  S("Sea Mullet","Mugil cephalus","estuary","check","Gippsland Lakes,Mallacoota Inlet","Float rig,Small bait rigs","Bread,Worms","A schooling fish of estuaries. Berley and light tackle work."),
  S("Striped Trumpeter","Latris lineata","saltwater","check","Portland,Bass Strait","Deep bottom rigs","Squid,Fish baits","A prized deep-water fish."),
  S("Pink Ling","Genypterus blacodes","saltwater","check","Portland,Bass Strait","Deep bottom rigs","Squid,Fish baits","A deep-water bottom fish."),
  S("Barracouta","Thyrsites atun","saltwater","check","Western Port,Portland","Metal slices,Trolled lures,Bait rigs","Fish strips,Pilchards","A slender fish with sharp teeth. Use a short wire or heavy leader."),
  S("Tiger Flathead","Platycephalus richardsoni","saltwater","check","Bass Strait,Western Port,Portland","Paternoster rig,Bottom rigs","Squid,Pilchards","A deeper-water flathead. Fish the bottom over sand and mud."),
  S("Rock Flathead","Platycephalus laevigatus","estuary","check","Gippsland Lakes,Mallacoota Inlet","Soft plastics,Bait rigs","Prawns,Fish baits","An estuary flathead. Work plastics slowly along the bottom."),
  S("School Whiting","Sillago flindersi","saltwater","check","Western Port,Corner Inlet","Running sinker rig,Paternoster rig","Worms,Prawns","A schooling whiting of sandy bottoms."),
  S("Yellowfin Bream","Acanthopagrus australis","estuary","check","Mallacoota Inlet,Gippsland Lakes","Soft plastics,Running sinker rig","Prawns,Worms","Found in eastern estuaries. Fish structure with light presentations."),
  S("Snook","Sphyraena novaehollandiae","saltwater","check","Port Phillip Bay,Western Port","Metal slices,Hardbodies,Trolling","Fish baits","A long, toothy predator. Use a suitable leader."),
  S("Longfin Pike","Dinolestes lewini","saltwater","check","Port Phillip Bay,Western Port","Metal slices,Hardbodies,Soft plastics","Fish baits","A fast coastal predator found around bait schools."),
  S("Red Mullet","Upeneichthys vlamingii","saltwater","check","Western Port,Port Phillip Bay","Light bait rigs","Worms,Prawns","A bottom-feeding fish found over sand and reef edges."),
  S("Blue-throat Wrasse","Notolabrus tetricus","saltwater","check","Portland,Port Phillip Heads","Light bait rigs","Prawns,Crab","A rocky-reef fish. Use small hooks and fresh bait."),
  S("Weedy Seadragon","Phyllopteryx taeniolatus","saltwater","protected","Flinders Pier,Blairgowrie,Portland","Do not target","","A protected and iconic species. Observe only.",PROT_RULE),
  S("Gould's Squid","Nototodarus gouldi","saltwater","check","Port Phillip Bay,Western Port","Squid jigs","","Work squid jigs at night under lights or near structure."),
  S("Maori Octopus","Octopus maorum","saltwater","check","Port Phillip Bay,Portland","Check gear rules","Crab","Strict gear and bag rules apply. Check the VFA before taking any."),
  S("Southern Rock Lobster","Jasus edwardsii","saltwater","check","Portland,Lorne,Apollo Bay","Rock lobster pots","Fish heads,Fish frames","Recreational pot rules, size limits and bag limits apply. Check the VFA before you set pots."),
  S("Blacklip Abalone","Haliotis rubra","saltwater","check","Portland,Lorne,Apollo Bay","Hand collection","","Zone, licence and size rules apply and taking is not allowed in many areas. Check the VFA first."),
  S("Blue Swimmer Crab","Portunus armatus","estuary","check","Port Phillip Bay,Western Port,Gippsland Lakes","Drop nets,Crab pots","Fish frames,Chicken","Check gear, size and bag rules for crabs before you set anything."),
  S("Scallop","Pecten fumatus","saltwater","check","Port Phillip Bay","Dredging or diving (check rules)","","Strict rules apply to scallop collection. Check the VFA."),
  S("Pipi","Donax deltoides","saltwater","check","Gippsland coast","Hand collection","","Shellfish have bag limits and area rules. Check the VFA before collecting.")
];

const SP_GROUPS = {
  "@URB": "Common Carp,Short-finned Eel,Goldfish,Eastern Gambusia,Flathead Gudgeon",
  "@LOW": "Murray Cod,Golden Perch,Silver Perch,Redfin Perch,Common Carp,Yabby,Short-finned Eel,Australian Smelt,Carp Gudgeon,Goldfish",
  "@UP": "Brown Trout,Rainbow Trout,River Blackfish,Mountain Galaxias,Short-finned Eel",
  "@RES": "Redfin Perch,Rainbow Trout,Brown Trout,Short-finned Eel,Yabby",
  "@EST": "Black Bream,Estuary Perch,Yellow-eye Mullet,Short-finned Eel,Long-finned Eel",
  "@BAY": "Snapper,King George Whiting,Flathead,Australian Salmon,Silver Trevally,Southern Calamari,Southern Garfish,Tailor,Gummy Shark,Yellow-eye Mullet",
  "@PIER": "Snapper,Southern Calamari,Silver Trevally,Australian Salmon,Tailor,Yellow-eye Mullet,Southern Garfish,Flathead,King George Whiting,Gummy Shark,Yellowtail Scad,Leatherjacket,Barracouta",
  "@REEF": "Australian Salmon,Southern Calamari,Silver Drummer,Zebrafish,Blue-throat Wrasse,Southern Rock Lobster,Blacklip Abalone,Barracouta,Silver Trevally,Australian Herring,Jackass Morwong,Gummy Shark,Yellowtail Kingfish,Australian Bonito,Blue Warehou,Ocean Jacket"
};
const ESTUARY_REACHES = new Set([
  "Yarra River","Maribyrnong River","Werribee River","Thomson River","Latrobe River",
  "Mitchell River","Tambo River","Snowy River","Cann River","Powlett River","Bass River",
  "Barwon River","Aire River","Gellibrand River","Curdies River","Hopkins River",
  "Merri River","Fitzroy River","Glenelg River"
]);
const SPECIES_BY_NAME = new Map(SPECIES.map(f => [f.name, f]));
const speciesFitsWaterway = (fish, type, estuarine) => {
  if (type === "lake") return fish.group === "freshwater";
  if (type === "river") return fish.group === "freshwater" || (estuarine && ["estuary", "saltwater"].includes(fish.group));
  return true;
};
const W = s => s.split("\n").filter(Boolean).map((l, i) => {
  const [name, type, region, sp] = l.split("|");
  const estuarine = type === "estuary" || ESTUARY_REACHES.has(name) || /@(EST|BAY|PIER|REEF)\b/.test(sp);
  const listed = sp.split(",").flatMap(t => SP_GROUPS[t] ? SP_GROUPS[t].split(",") : [t]);
  const located = SPECIES.filter(f => f.locs.some(loc => loc.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase())).map(f => f.name);
  const species = [...new Set([...listed, ...located])].filter(n => {
    const fish = SPECIES_BY_NAME.get(n);
    return fish && speciesFitsWaterway(fish, type, estuarine);
  });
  return { id: i + 1, name, type, region, species, estuarineReach: type === "river" && estuarine };
});

const WATERWAYS = W(`Murray River|river|North and north-east Victoria|@LOW,Trout Cod,Macquarie Perch,Murray Crayfish,Freshwater Catfish,Long-finned Eel,Brown Trout,Rainbow Trout,River Blackfish,Murray River Rainbowfish,Flathead Gudgeon
Goulburn River|river|Central and north-east Victoria|@LOW,Brown Trout,Rainbow Trout,River Blackfish,Macquarie Perch,Trout Cod,Long-finned Eel,Murray River Rainbowfish,Flathead Gudgeon
Ovens River|river|North-east Victoria|@LOW,Brown Trout,Rainbow Trout,River Blackfish,Two-spined Blackfish,Trout Cod,Macquarie Perch,Mountain Galaxias,Long-finned Eel
Jamieson River|river|Jamieson, north-east Victoria|@UP,Redfin Perch
Ford Creek|river|Mansfield|River Blackfish,Brown Trout,Mountain Galaxias,Short-finned Eel
Delatite River|river|Mansfield, north-east Victoria|@UP,Redfin Perch,Common Carp,Yabby
Howqua River|river|Mansfield region|@UP,Redfin Perch
Acheron River|river|Taggerty to Alexandra|@UP,Redfin Perch,Common Carp
Rubicon River|river|Rubicon, central Victoria|@UP
King River|river|Whitfield to Wangaratta|@UP,Murray Cod,Golden Perch,Redfin Perch,Common Carp
Yea River|river|Yea|@UP,Redfin Perch,Common Carp
Yarra River|river|Melbourne and Yarra Valley|Common Carp,Estuary Perch,Black Bream,Australian Bass,Short-finned Eel,Long-finned Eel,Redfin Perch,Goldfish,Eastern Gambusia,Flathead Gudgeon,Macquarie Perch,Brown Trout,Rainbow Trout,River Blackfish,Yellow-eye Mullet,Mulloway,Flathead,Australian Smelt,Common Galaxias
Maribyrnong River|river|Melbourne's west|Estuary Perch,Black Bream,Common Carp,Short-finned Eel,Long-finned Eel,Goldfish,Yellow-eye Mullet,Mulloway,Flathead,Redfin Perch,Eastern Gambusia
Plenty River|river|Melbourne's north-east|@URB,Long-finned Eel,Redfin Perch
Darebin Creek|river|Melbourne's north|@URB,Redfin Perch
Moonee Ponds Creek|river|Melbourne's north-west|@URB
Kororoit Creek|river|Melbourne's west|@URB,Redfin Perch
Mullum Mullum Creek|river|Melbourne's east|@URB,Redfin Perch
Koonung Creek|river|Melbourne's east|@URB
Malcolm Creek|river|Northern Melbourne|Common Carp,Short-finned Eel,Goldfish,Eastern Gambusia
Edgars Creek|river|Northern Melbourne|Common Carp,Short-finned Eel,Goldfish,Eastern Gambusia
Edgars Creek Lake|lake|Thomastown and Reservoir|Common Carp,Short-finned Eel,Goldfish,Eastern Gambusia
Merri Creek|river|Melbourne's north|@URB,Long-finned Eel,Common Galaxias
Gardiners Creek|river|Eastern Melbourne|@URB,Redfin Perch
Dandenong Creek|river|South-east Melbourne|@URB,Long-finned Eel,Redfin Perch
Werribee River|river|Western Melbourne|Common Carp,Estuary Perch,Black Bream,Short-finned Eel,Long-finned Eel,Redfin Perch,Brown Trout,River Blackfish,Goldfish,Eastern Gambusia,Yellow-eye Mullet,Flathead,Sea Mullet
Patterson River|estuary|Carrum, Melbourne|@EST,Flathead,Redfin Perch,Common Carp,Sea Mullet,Mulloway,Australian Salmon,Silver Trevally
Mordialloc Creek|estuary|Mordialloc|@EST,Flathead,Redfin Perch,Common Carp,Sea Mullet,Silver Trevally
Kananook Creek|estuary|Frankston|@EST,Flathead,Redfin Perch,Common Carp,Sea Mullet
Gippsland Lakes|estuary|East Gippsland|Black Bream,Dusky Flathead,Rock Flathead,Mulloway,Yellow-eye Mullet,Luderick,Sea Mullet,Estuary Perch,Common Carp,School Whiting,Sand Whiting,Yellowfin Bream,Australian Salmon,Short-finned Eel,Long-finned Eel,Blue Swimmer Crab,Southern Garfish,Silver Trevally,Tailor
Western Port|estuary|South-east of Melbourne|@BAY,Yellowtail Kingfish,Australian Bonito,Blue Mackerel,Ocean Jacket,School Shark,Elephant Fish,Gould's Squid,Leatherjacket,Port Jackson Shark,Smooth Stingray,Southern Eagle Ray,Red Mullet,Sand Whiting,School Whiting,Black Bream,Estuary Perch,Mulloway,Barracouta,Yellowtail Scad,Seven-gill Shark,Blue Swimmer Crab,Jackass Morwong,Tiger Flathead
Port Phillip Bay|estuary|Melbourne and Bellarine Peninsula|@BAY,School Shark,Elephant Fish,Gould's Squid,Leatherjacket,Scallop,Blue Swimmer Crab,Yellowtail Scad,Australian Anchovy,Australian Pilchard,Longfin Pike,Snook,Port Jackson Shark,Smooth Stingray,Southern Eagle Ray,Southern Fiddler Ray,Seven-gill Shark,Bronze Whaler,Red Mullet,Blue-throat Wrasse,Barracouta,Black Bream,Estuary Perch,Mulloway,Weedy Seadragon,Maori Octopus
Lake Eildon|lake|Central Victoria|Murray Cod,Golden Perch,Silver Perch,Macquarie Perch,Rainbow Trout,Brown Trout,Redfin Perch,Common Carp,Yabby,Short-finned Eel
Lake Eppalock|lake|Central Victoria|Murray Cod,Golden Perch,Silver Perch,Redfin Perch,Common Carp,Yabby,Short-finned Eel
Lake Nillahcootie|lake|Near Mansfield|Murray Cod,Golden Perch,Silver Perch,Redfin Perch,Brown Trout,Rainbow Trout,Common Carp,Yabby,Short-finned Eel
Sugarloaf Reservoir|lake|Christmas Hills|@RES,Common Carp
Lilydale Lake|lake|Lilydale|Redfin Perch,Common Carp,Short-finned Eel,Goldfish,Eastern Gambusia,Rainbow Trout
Lysterfield Lake|lake|Lysterfield|Redfin Perch,Rainbow Trout,Common Carp,Short-finned Eel,Goldfish,Yabby
Karkarook Park Lake|lake|Heatherton|Common Carp,Redfin Perch,Short-finned Eel,Goldfish,Eastern Gambusia
Albert Park Lake|lake|Albert Park|Redfin Perch,Common Carp,Short-finned Eel,Goldfish,Eastern Gambusia
Talisker Lake|lake|Keysborough|Common Carp,Short-finned Eel,Long-finned Eel
Cardinia Reservoir|lake|Melbourne's south-east|@RES
Tarago Reservoir|lake|Neerim South|@RES
Blue Rock Lake|lake|Gippsland|Murray Cod,Golden Perch,Silver Perch,Redfin Perch,Brown Trout,Rainbow Trout,Yabby,Short-finned Eel
Lake Narracan|lake|Moe|Redfin Perch,Brown Trout,Rainbow Trout,Golden Perch,Short-finned Eel,Common Carp,Yabby
Lake Purrumbete|lake|South-west Victoria|Brown Trout,Rainbow Trout,Atlantic Salmon,Chinook Salmon,Redfin Perch,Short-finned Eel,Long-finned Eel
Lake Bullen Merri|lake|Camperdown|Brown Trout,Rainbow Trout,Atlantic Salmon,Chinook Salmon,Redfin Perch,Short-finned Eel
Lake Colac|lake|Colac|Redfin Perch,Common Carp,Short-finned Eel,Goldfish,Yabby
Lake Wendouree|lake|Ballarat|Redfin Perch,Common Carp,Tench,Goldfish,Short-finned Eel,Yabby
Lake Burrumbeet|lake|Ballarat region|Redfin Perch,Rainbow Trout,Brown Trout,Common Carp,Tench,Yabby,Short-finned Eel
Lake Bellfield|lake|Grampians|@RES
Lake Hindmarsh|lake|Wimmera|Redfin Perch,Golden Perch,Common Carp,Yabby
Lake Nagambie|lake|Nagambie|Murray Cod,Golden Perch,Silver Perch,Redfin Perch,Common Carp,Yabby,Short-finned Eel
Lake Mulwala|lake|Victoria–NSW border|Murray Cod,Golden Perch,Silver Perch,Redfin Perch,Common Carp,Yabby,Short-finned Eel
Lake Hume|lake|Victoria–NSW border|Murray Cod,Golden Perch,Silver Perch,Redfin Perch,Brown Trout,Common Carp,Yabby,Short-finned Eel
Lake Dartmouth|lake|North-east Victoria|Brown Trout,Rainbow Trout,Golden Perch,Murray Cod,Redfin Perch,Yabby,Short-finned Eel
Lake Buffalo|lake|Myrtleford|Murray Cod,Golden Perch,Silver Perch,Redfin Perch,Rainbow Trout,Brown Trout,Yabby
Lake William Hovell|lake|King Valley|Brown Trout,Rainbow Trout,Redfin Perch,Yabby,Short-finned Eel
Lake Glenmaggie|lake|Gippsland|Golden Perch,Murray Cod,Silver Perch,Redfin Perch,Brown Trout,Rainbow Trout,Yabby,Short-finned Eel
Lake Boga|lake|North-west Victoria|Golden Perch,Murray Cod,Silver Perch,Redfin Perch,Common Carp,Yabby
Kangaroo Lake|lake|Koondrook|Golden Perch,Murray Cod,Silver Perch,Redfin Perch,Common Carp,Yabby
Campaspe River|river|Echuca to Kyneton|@LOW,Brown Trout,River Blackfish,Macquarie Perch
Loddon River|river|Central-north Victoria|@LOW
Broken River|river|Benalla|@LOW,River Blackfish
Avoca River|river|Charlton to Kerang|@LOW
Wimmera River|river|Horsham|@LOW
Gunbower Creek|river|Gunbower|@LOW
Kiewa River|river|North-east Victoria|Brown Trout,Rainbow Trout,River Blackfish,Two-spined Blackfish,Murray Cod,Golden Perch,Redfin Perch,Common Carp,Short-finned Eel,Mountain Galaxias
Mitta Mitta River|river|North-east Victoria|Brown Trout,Rainbow Trout,Murray Cod,Golden Perch,River Blackfish,Redfin Perch,Common Carp,Short-finned Eel,Two-spined Blackfish
Thomson River|river|West Gippsland|Brown Trout,Rainbow Trout,Australian Bass,Estuary Perch,Redfin Perch,River Blackfish,Short-finned Eel,Long-finned Eel,Australian Grayling,Common Galaxias
Latrobe River|river|Gippsland|Australian Bass,Estuary Perch,Brown Trout,Short-finned Eel,Long-finned Eel,Redfin Perch,Common Carp,River Blackfish,Black Bream
Macalister River|river|Maffra, Gippsland|Brown Trout,Rainbow Trout,Australian Bass,Redfin Perch,River Blackfish,Short-finned Eel,Long-finned Eel
Mitchell River|river|East Gippsland|Australian Bass,Black Bream,Estuary Perch,Brown Trout,Short-finned Eel,Long-finned Eel,Common Galaxias,Mulloway,Yellow-eye Mullet,Luderick,Australian Grayling
Tambo River|river|East Gippsland|Australian Bass,Black Bream,Estuary Perch,Brown Trout,Short-finned Eel,Long-finned Eel,Common Galaxias,Mulloway,Yellow-eye Mullet,Luderick,Australian Grayling
Snowy River|river|East Gippsland|Australian Bass,Estuary Perch,Brown Trout,Rainbow Trout,Short-finned Eel,Long-finned Eel,Australian Grayling,Mountain Galaxias,Black Bream
Cann River|river|East Gippsland|Australian Bass,Estuary Perch,Black Bream,Brown Trout,Short-finned Eel,Long-finned Eel,Luderick,Australian Grayling,Common Galaxias
Bemm River|estuary|East Gippsland|Black Bream,Estuary Perch,Australian Salmon,Luderick,Mulloway,Dusky Flathead,Sea Mullet,Short-finned Eel,Long-finned Eel,Yellow-eye Mullet,Australian Bass
Wingan Inlet|estuary|Croajingolong|Black Bream,Estuary Perch,Australian Salmon,Luderick,Tailor,Mulloway
Mallacoota Inlet|estuary|Far East Gippsland|Dusky Flathead,Rock Flathead,Black Bream,Yellowfin Bream,Luderick,Sea Mullet,Australian Salmon,Tailor,Mulloway,Estuary Perch,Silver Trevally,Blue Swimmer Crab,Short-finned Eel
Lake Tyers|estuary|East Gippsland|Black Bream,Dusky Flathead,Australian Salmon,Luderick,Sea Mullet,Mulloway,Yellowfin Bream,Estuary Perch,Yellow-eye Mullet,Silver Trevally
Anderson Inlet|estuary|Inverloch|Flathead,King George Whiting,Australian Salmon,Black Bream,Estuary Perch,Sand Whiting,School Whiting,Yellow-eye Mullet,Mulloway,Gummy Shark,Southern Garfish,Silver Trevally
Corner Inlet|estuary|South Gippsland|King George Whiting,Snapper,Flathead,Gummy Shark,School Shark,Australian Salmon,Sand Whiting,School Whiting,Black Bream,Estuary Perch,Mulloway,Silver Trevally,Elephant Fish,Southern Garfish,Southern Calamari,Yellow-eye Mullet,Tailor,Barracouta
Shallow Inlet|estuary|Yanakie|King George Whiting,Flathead,Australian Salmon,Sand Whiting,School Whiting,Southern Garfish,Yellow-eye Mullet,Black Bream,Silver Trevally
Tarwin River|estuary|Tarwin Lower|@EST,Flathead,Mulloway,Australian Salmon,Brown Trout,Redfin Perch,Sea Mullet
Powlett River|river|Kilcunda|Brown Trout,Redfin Perch,Short-finned Eel,Black Bream,Estuary Perch,Australian Salmon,Yellow-eye Mullet
Bass River|river|Bass|@EST,Flathead,Redfin Perch,Australian Salmon
Barwon River|river|Geelong|Black Bream,Estuary Perch,Australian Salmon,Brown Trout,Redfin Perch,Common Carp,Short-finned Eel,Long-finned Eel,Mulloway,Flathead,Yellow-eye Mullet,Silver Trevally
Lake Connewarre|estuary|Barwon Heads|@EST,Flathead,Common Carp,Redfin Perch
Swan Bay|estuary|Queenscliff|King George Whiting,Black Bream,Flathead,Southern Garfish,Yellow-eye Mullet,Silver Trevally,Southern Calamari,Estuary Perch
Painkalac Creek|estuary|Aireys Inlet|@EST,Australian Salmon
Aire River|river|Otways|@EST,Brown Trout,Australian Salmon
Gellibrand River|river|Otways|@EST,Brown Trout,Redfin Perch,Rainbow Trout
Curdies River|river|Peterborough|@EST,Brown Trout,Redfin Perch
Hopkins River|river|Warrnambool|@EST,Mulloway,Brown Trout,Redfin Perch,Common Carp,Australian Salmon
Merri River|river|Warrnambool|@EST,Brown Trout,Redfin Perch,Common Carp,Mulloway
Moyne River|estuary|Port Fairy|@EST,Mulloway,Australian Salmon,Silver Trevally
Fitzroy River|river|Portland region|@EST,Brown Trout,Redfin Perch
Glenelg River|river|South-west Victoria|@EST,Brown Trout,Redfin Perch,Mulloway,River Blackfish,Luderick,Australian Salmon,Flathead,Silver Trevally
Portland|estuary|Portland coast|@REEF,Snapper,Yellowtail Kingfish,Thresher Shark,Bronze Whaler,Mako Shark,Blue Shark,Southern Bluefin Tuna,Albacore,Blue-eye Trevalla,Bight Redfish,Gould's Squid,Striped Trumpeter,Pink Ling,Rock Ling,Blue Grenadier,Tiger Flathead,Weedy Seadragon,Maori Octopus
Apollo Bay|estuary|Great Ocean Road|@REEF,Snapper
Lorne|estuary|Great Ocean Road|@REEF,Snapper
Queenscliff|estuary|Port Phillip Heads|Yellowtail Kingfish,Snapper,Southern Calamari,Australian Salmon,Gummy Shark,School Shark,Bronze Whaler,Thresher Shark,Southern Bluefin Tuna,King George Whiting,Flathead,Tailor,Silver Trevally,Barracouta,Elephant Fish,Seven-gill Shark
Portarlington Pier|estuary|Bellarine Peninsula|@PIER
Williamstown|estuary|Melbourne bayside|@PIER,Elephant Fish,Black Bream,Estuary Perch,Mulloway
Altona Pier|estuary|Melbourne bayside|@PIER
St Kilda Pier|estuary|Melbourne bayside|@PIER,Elephant Fish
Frankston Pier|estuary|Frankston|@PIER,Elephant Fish
Mornington|estuary|Mornington Peninsula|@PIER,School Shark,Elephant Fish,Blue-throat Wrasse
Flinders Pier|estuary|Mornington Peninsula|@PIER,Blue-throat Wrasse,Weedy Seadragon`);

const RIG_SPECS = {
  "Running Sinker Rig": "LEADER: ~50 cm fluorocarbon|SINKER: lightest that holds bottom|HOOK: small long-shank|BEST: calm water, bottom feeders",
  "Easy Rig (Slider)": "SLIDER: on the mainline|SINKER: bomb|HOOK: on a short dropper leader|BEST: flathead on sand",
  "Snelled Hook Rig (Snapper)": "HOOKS: 2 in tandem|BAIT: whole pilchard or squid|LEADER: strong fluorocarbon|BEST: snapper, big bait",
  "Paternoster Rig": "HOOKS: 1–2 droppers|SINKER: bomb|BAIT: pilchard, squid, prawn|BEST: sand and reef",
  "Float Rig": "FLOAT: small, sensitive|LEADER: light fluorocarbon|HOOK: small bait-keeper|BAIT: bread, worm, prawn",
  "Feeder Rig": "FEEDER: inline, groundbait|LEADER: short fluorocarbon|HOOK: small|BAIT: corn, worm, bread",
  "Paddle-tail Soft Plastic": "TAIL: paddle|HEAD: jighead to suit depth|ACTION: slow roll or lift-and-drop|BEST: cod, perch, flathead",
  "Curl-tail Soft Plastic": "TAIL: curled twister|HEAD: light jighead|ACTION: swim, hop or pause|BEST: perch, bream, flathead",
  "Minnow Soft Plastic": "PROFILE: slim baitfish|HOOK: jighead or weighted hook|ACTION: twitch and pause|BEST: perch, bass, flathead",
  "Worm-style Soft Plastic": "PROFILE: straight or ribbed worm|RIG: jighead or weedless|ACTION: slow hop and pause|BEST: bream, bass, perch",
  "Swimbait": "PROFILE: larger baitfish|RIG: jighead or harness|ACTION: slow steady swim|BEST: cod, snapper, kingfish",
  "Live-bait Rig": "HOOK: strong circle hook|LEADER: suit target and structure|BAIT: lively local baitfish|BEST: kingfish",
  "Jighead Grub Plastic": "SIZE: about 2.5 inch|HEAD: light jighead|ACTION: lift, flutter, repeat|BEST: redfin, bream",
  "Weedless Soft Plastic": "HOOK: weedless / offset|WEIGHT: bullet or none|ACTION: crawl and hop|BEST: weed, snags, flats",
  "Hardbody Minnow": "DEPTH: match the diving lip|ACTION: slow retrieve + pauses|HOOKS: trebles (singles optional)|BEST: cod, trout, bass",
  "Diving Crankbait": "LIP: select dive depth|ACTION: steady retrieve and pauses|BEST: cover water near structure",
  "Suspending Jerkbait": "ACTION: twitch, twitch, pause|DEPTH: suspends near structure|HOOKS: trebles|BEST: trout, bass, perch",
  "Vibe Lure": "DEPTH: sinks fast|ACTION: lift-and-drop or slow roll|HOOKS: trebles|BEST: golden perch, redfin",
  "Surface Walker": "ACTION: walk-the-dog|WHEN: dawn, dusk, night|WATER: calm|BEST: cod, bass",
  "Surface Popper": "ACTION: pop and pause|WHEN: calm water|BEST: cod, bass, salmon|HOOKS: trebles",
  "Buzzbait": "BLADE: propeller|ACTION: steady surface retrieve|WHEN: dusk, shallow weed|BEST: cod, bass",
  "Spinnerbait": "BLADE: willow or Colorado|ACTION: slow-roll|BEST: snags, stained water|TARGETS: cod, golden perch",
  "Bladed Jig (Chatterbait)": "BLADE: vibrates in front|TRAILER: soft plastic|ACTION: slow roll or hop|BEST: weed edges, bass, cod",
  "Inline Spinner": "BLADE: rotating|ACTION: steady retrieve|WATER: flowing|BEST: trout, redfin",
  "Spoon (Tassie Devil style)": "ACTION: wobble + flash|RETRIEVE: steady or troll slowly|WATER: lakes and rivers|BEST: trout",
  "Blade Lure": "ACTION: lift-and-drop|HOOKS: trebles|BEST: deeper schooled fish|TARGETS: redfin, golden perch",
  "Metal Slice": "ACTION: fast retrieve|CASTING: long distance|LEADER: suit toothy fish|BEST: surf and bays",
  "Metal Slug": "PROFILE: compact casting metal|ACTION: fast retrieve or flutter|BEST: salmon, kingfish, pelagics",
  "Squid Jig": "SIZE: match to depth|ACTION: lift and pause|WHEN: dawn and dusk|BEST: seagrass edges"
};
const LEADER_LB = {
  "Running Sinker Rig": "6-12 lb",
  "Paternoster Rig": "10-20 lb",
  "Float Rig": "2-6 lb",
  "Feeder Rig": "4-8 lb",
  "Paddle-tail Soft Plastic": "10-30 lb",
  "Curl-tail Soft Plastic": "4-12 lb",
  "Minnow Soft Plastic": "4-12 lb",
  "Worm-style Soft Plastic": "4-12 lb",
  "Swimbait": "20-50 lb",
  "Live-bait Rig": "30-80 lb",
  "Jighead Grub Plastic": "4-10 lb",
  "Weedless Soft Plastic": "10-20 lb",
  "Hardbody Minnow": "8-20 lb",
  "Diving Crankbait": "8-20 lb",
  "Vibe Lure": "8-20 lb",
  "Surface Walker": "12-25 lb",
  "Surface Popper": "12-25 lb",
  "Spinnerbait": "12-25 lb",
  "Inline Spinner": "4-10 lb",
  "Blade Lure": "6-12 lb",
  "Metal Slice": "20-40 lb",
  "Metal Slug": "20-60 lb",
  "Squid Jig": "6-12 lb",
  "Easy Rig (Slider)": "6-15 lb",
  "Snelled Hook Rig (Snapper)": "20-40 lb",
  "Suspending Jerkbait": "8-15 lb",
  "Buzzbait": "12-25 lb",
  "Bladed Jig (Chatterbait)": "12-25 lb",
  "Spoon (Tassie Devil style)": "4-10 lb"
};
const R = (name, cat, water, target, desc, use, fm) => ({ name, cat, water, target: target.split(","), desc, use, fm, spec: RIG_SPECS[name] || "", leader: LEADER_LB[name] || "" });
const RIGS = [
  R("Running Sinker Rig","bait","Fresh / salt","Carp,Flathead,Snapper,Whiting,Murray Cod","The line slides through the sinker so fish feel little resistance when they take the bait.","Per FishingMad: thread a small running sinker onto the mainline, tie on a small barrel swivel, add about 50 cm of fluorocarbon leader and finish with a small long-shank hook. Use as little weight as conditions allow.","running sinker rig"),
  R("Paternoster Rig","bait","Saltwater","Snapper,Flathead,Whiting,Gummy Shark","Dropper hooks sit above the sinker so you can suspend chunks of bait off the bottom.","FishingMad's flathead and snapper version uses a bomb sinker with dropper hooks; for whiting they use small circle or bait-keeper hooks on fluorocarbon leader with a small sinker.","dropper rig"),
  R("Float Rig","bait","Fresh / salt","Carp,Garfish,Mullet,Salmon,Trout","A float holds the bait at a set depth and shows bites.","A small float, a split shot, light fluorocarbon leader and a small bait-keeper hook with bread, worm or prawn.","float rigs"),
  R("Feeder Rig","bait","Freshwater","Carp,Bream,Trout","A feeder places loose feed beside the hook bait.","An inline feeder packed with groundbait, a swivel, a short fluorocarbon leader and a small hook with corn, worm or bread.","inline feeder rig"),
  R("Paddle-tail Soft Plastic","soft-plastic","Fresh / salt","Murray Cod,Golden Perch,Silver Perch,Flathead,Dusky Flathead,Estuary Perch,Australian Bass,Black Bream,Snapper,Yellowtail Kingfish,Redfin Perch,Brown Trout,Rainbow Trout","A flattened tail kicks and rolls as water flows past, giving a soft baitfish profile movement on a steady retrieve.","Rig straight on a round or swimbait jighead, with the hook exiting along the back. Slow-roll, hop-and-drop or pause it beside cover; choose head weight for depth and current.",""),
  R("Curl-tail Soft Plastic","soft-plastic","Fresh / salt","Redfin Perch,Golden Perch,Flathead,Black Bream,Estuary Perch,Australian Bass","The curved tail pulses on a slow swim or fall, including when worked gently near the bottom.","Use a light jighead and let the tail work on the drop; keep the retrieve controlled around weed edges and structure.",""),
  R("Minnow Soft Plastic","soft-plastic","Fresh / salt","Flathead,Black Bream,Estuary Perch,Australian Bass,Golden Perch,Trout","A slim baitfish profile for fish feeding on small forage; can be rigged on a jighead or suitable weighted hook.","Twitch, pause or swim it through likely depth. Match the hook and plastic length so the lure remains straight and moves freely.",""),
  R("Worm-style Soft Plastic","soft-plastic","Freshwater / estuary","Black Bream,Australian Bass,Estuary Perch,Silver Perch","A straight or ribbed worm profile for subtle presentations in clear, pressured or snaggy water.","Rig on a light jighead for open water or weedless where cover requires it; use small hops and pauses rather than an aggressive retrieve.",""),
  R("Swimbait","soft-plastic","Fresh / salt","Murray Cod,Snapper,Yellowtail Kingfish,Flathead","A larger baitfish-profile lure, often with a paddle tail, intended to imitate substantial forage.","Use a suitable jighead or swimbait harness, check that the lure tracks straight, and retrieve steadily near bait schools or structure. Match tackle to the target fish.",""),
  R("Jighead Grub Plastic","soft-plastic","Fresh / salt","Redfin,Golden Perch,Flathead,Bream","A compact grub on a jighead; hop it or retrieve slowly.","Carry several jighead weights so you can adapt to current and weather. FishingMad uses 1/4, 1/6, 1/8 and 1/12 oz heads in 2/0 and 3/0 hook sizes for cod-sized plastics.","soft plastic grub"),
  R("Weedless Soft Plastic","soft-plastic","Fresh / salt","Murray Cod,Bass,Flathead,Bream","Hook point hidden so it slides through weed and snags.","Weedless-rig a finesse plastic (like a 2.5 inch grub) for snaggy, weedy or tidal water.","weedless rigging"),
  R("Hardbody Minnow","hardbody","Fresh / salt","Murray Cod,Trout,Bass,Estuary Perch","A diving lure imitating a baitfish; pick a depth to suit the water.","FishingMad's cod list includes the Codger 55, Rapala X-Rap Peto and Wilson Slick Back. Cast near structure and work it slowly; swapping trebles for stronger or single hooks can help.","replacing trebles"),
  R("Diving Crankbait","hardbody","Fresh / salt","Golden Perch,Redfin,Murray Cod,Australian Bass","A hard-bodied lure with a diving lip that reaches a chosen depth and deflects around cover.","Select the bib and retrieve speed for the depth you want; use a steady retrieve with brief pauses and avoid forcing the lure through snags.",""),
  R("Vibe Lure","hardbody","Fresh / salt","Golden Perch,Redfin,Murray Cod","A vibrating metal-bodied lure for hopping and lifting in deeper water.","Cast, let it sink, then lift and drop on a tight line over deeper structure.",""),
  R("Surface Walker","surface","Fresh / salt","Murray Cod,Bass,Estuary Perch","Worked side-to-side on the surface for a walking action.","FishingMad's cod picks include the Koolabung Cod Walker and RMG Nightwalker. Cast hard against structure at dawn and dusk.",""),
  R("Surface Popper","surface","Fresh / salt","Murray Cod,Bass,Salmon","A cupped face that pops and splashes.","Short sharp twitches with pauses on calm water, close to structure or feeding fish.",""),
  R("Spinnerbait","hardbody","Freshwater","Murray Cod,Golden Perch,Bass","Wire frame with spinning blades for flash and vibration.","FishingMad lists Bassman and Icon Carnage spinnerbaits for cod. Slow-roll past snags and drop-offs.",""),
  R("Inline Spinner","metal","Freshwater","Brown Trout,Rainbow Trout,Redfin","A rotating blade on a steady retrieve.","Cast across the current and retrieve just fast enough to keep the blade turning. FishingMad also lists spinners and Tassie Devils for trout.",""),
  R("Blade Lure","metal","Freshwater","Redfin,Golden Perch","A flat metal blade that vibrates when ripped or hopped.","Lift and drop it vertically or rip it off the bottom over schooled fish.",""),
  R("Metal Slice","metal","Saltwater","Australian Salmon,Tailor,Yellowtail Kingfish","A casting metal lure for covering water and chasing schools.","Long casts into surf and bays, wound quickly. Use a suitable leader for toothy fish.",""),
  R("Metal Slug","metal","Saltwater","Australian Salmon,Yellowtail Kingfish,Australian Bonito","A compact, dense metal lure that casts into wind and reaches pelagic schools.","Cast beyond surface activity and retrieve briskly; vary the speed and let the slug flutter down when fish are deeper.",""),
  R("Squid Jig","soft-plastic","Saltwater","Southern Calamari","A prawn-style jig with spikes to catch squid.","Cast, let it sink to the seagrass, then lift and drop; change jig weight to suit depth and current.","squid rigs"),
  R("Easy Rig (Slider)","bait","Fresh / salt","Flathead,Snapper,Whiting,Bream","A slider rig: the hook runs on a short dropper above a bomb sinker so the bait moves naturally in current.","FishingMad's flathead setup lists an easy-rig slider with a bomb sinker. Use a long-shank hook with a small bait or plastic and keep the dropper short.","easy rig"),
  R("Snelled Hook Rig (Snapper)","bait","Saltwater","Snapper,Gummy Shark,Mulloway","Two hooks tied in tandem with snells to hold a whole pilchard or squid straight.","Match the hook size to the bait, thread the bait straight and use strong fluorocarbon leader for big snapper.",""),
  R("Suspending Jerkbait","hardbody","Fresh / salt","Brown Trout,Rainbow Trout,Bass,Estuary Perch","A slim minnow that hangs in the water when paused, worked with sharp twitches.","Twitch-twitch-pause near structure or drop-offs; the pause is when most fish hit.",""),
  R("Buzzbait","surface","Freshwater","Murray Cod,Bass","A wire bait with a propeller blade that churns the surface.","Cast over shallow weed and snags at dusk and retrieve steadily to keep the blade turning.",""),
  R("Bladed Jig (Chatterbait)","hardbody","Freshwater","Murray Cod,Bass,Golden Perch","A jighead with a vibrating blade up front, a skirt and a soft plastic trailer.","Slow-roll or hop it past weed edges and snags; add a soft plastic trailer for more action.",""),
  R("Spoon (Tassie Devil style)","metal","Freshwater","Brown Trout,Rainbow Trout,Redfin","A curved metal spoon that wobbles and flashes on a steady retrieve.","FishingMad lists Tassie Devils for trout. Cast and retrieve steadily, or troll slowly.",""),
  R("Live-bait Rig","bait","Saltwater","Yellowtail Kingfish","A strong single-hook live-bait presentation for pelagic fish feeding on baitfish.","Use a correctly sized circle hook and a leader suited to the fish, current and nearby structure. Keep the bait lively and check local handling and bait rules.","")
];
/* ---------- RIG DIAGRAMS (inline SVG, always display) ---------- */
const VF_DEFS = `<defs>
  <linearGradient id="vfM" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".12" stop-color="#e9e5dc"/><stop offset=".32" stop-color="#5e7f93"/><stop offset=".49" stop-color="#ff8b3d"/><stop offset=".63" stop-color="#879399"/><stop offset=".82" stop-color="#f3f0e9"/><stop offset="1" stop-color="#5e7f94"/></linearGradient>
  <linearGradient id="vfChrome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#53646b"/><stop offset=".12" stop-color="#f7ffff"/><stop offset=".24" stop-color="#8fa7af"/><stop offset=".39" stop-color="#ffffff"/><stop offset=".52" stop-color="#65787e"/><stop offset=".67" stop-color="#e8fbff"/><stop offset=".82" stop-color="#90a5ab"/><stop offset=".93" stop-color="#ffffff"/><stop offset="1" stop-color="#52646a"/></linearGradient>
  <linearGradient id="vfSinker" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7f5f1"/><stop offset=".2" stop-color="#a4aeb3"/><stop offset=".48" stop-color="#435a68"/><stop offset=".68" stop-color="#d4dadd"/><stop offset="1" stop-color="#667064"/></linearGradient>
  <linearGradient id="vfB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="#ff6600"/><stop offset=".55" stop-color="#2a688f"/><stop offset="1" stop-color="#2e3e48"/></linearGradient>
  <linearGradient id="vfR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc77f"/><stop offset=".35" stop-color="#f39a3c"/><stop offset=".7" stop-color="#e58531"/><stop offset="1" stop-color="#873b20"/></linearGradient>
  <linearGradient id="vfP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".24" stop-color="#ff6600"/><stop offset=".52" stop-color="#2a688f"/><stop offset="1" stop-color="#1e2930"/></linearGradient>
  <linearGradient id="vfL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d0f0ff"/><stop offset=".25" stop-color="#8dcced"/><stop offset=".55" stop-color="#4d9ac8"/><stop offset="1" stop-color="#204d76"/></linearGradient>
  <linearGradient id="vfBG" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#334956"/><stop offset=".34" stop-color="#1e323f"/><stop offset=".72" stop-color="#16242d"/><stop offset="1" stop-color="#0f161b"/></linearGradient>
  <radialGradient id="vfShade"><stop stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <radialGradient id="vfGlow"><stop stop-color="#ff6600" stop-opacity=".2"/><stop offset="1" stop-color="#ff6600" stop-opacity="0"/></radialGradient>
  <radialGradient id="vfWarm"><stop stop-color="#e58531" stop-opacity=".2"/><stop offset="1" stop-color="#e58531" stop-opacity="0"/></radialGradient>
  <pattern id="vfS" width="8" height="6" patternUnits="userSpaceOnUse"><path d="M0 6Q4 1 8 6" stroke="#151d22" stroke-opacity=".24" fill="none" stroke-width="1"/></pattern>
  <pattern id="vfG" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" stroke="#ff6600" stroke-opacity=".05" fill="none"/></pattern>
  <pattern id="vfWater" width="48" height="22" patternUnits="userSpaceOnUse"><path d="M-8 9Q4 3 16 9T40 9T64 9M-8 19Q4 13 16 19T40 19T64 19" fill="none" stroke="#b3c4cc" stroke-opacity=".08" stroke-width=".7"/></pattern>
  <filter id="vfBlur"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="vfMetalShadow" x="-.25" y="-.25" width="1.5" height="1.6"><feGaussianBlur in="SourceAlpha" stdDeviation="1.4" result="blur"/><feOffset dy="1.2" result="offset"/><feComponentTransfer><feFuncA type="linear" slope=".42"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs><rect width="240" height="160" fill="url(#vfBG)" stroke="none"/><rect width="240" height="160" fill="url(#vfWater)" stroke="none"/><rect width="240" height="160" fill="url(#vfGlow)" stroke="none"/><ellipse cx="220" cy="18" rx="72" ry="56" fill="url(#vfWarm)" stroke="none"/><rect width="240" height="160" fill="url(#vfG)" stroke="none"/><ellipse cx="70" cy="24" rx="120" ry="66" fill="url(#vfShade)" stroke="none"/>`;
function spinnerbaitSVG(name, motion = "") {
  const art = `<ellipse cx="112" cy="145" rx="66" ry="6" fill="#000" opacity=".34" filter="url(#vfBlur)" stroke="none"/>
    <path d="M38 36C74 34 104 44 138 88L145 100M38 36C56 60 88 81 130 104" fill="none" stroke="#e2ded6" stroke-width="4"/>
    <path d="M38 36C74 34 104 44 138 88L145 100M38 36C56 60 88 81 130 104" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="1"/>
    <ellipse cx="34" cy="36" rx="5.5" ry="4" fill="none" stroke="#fff" stroke-width="2.2"/>
    <path d="M75 36l-3 7 4 5m31-3-4 7 5 5" fill="none" stroke="#fff" stroke-width="1.7"/>
    <ellipse cx="78" cy="36" rx="17" ry="8" transform="rotate(-28 78 36)" fill="url(#vfM)" stroke="#e3dfd6" stroke-width="1.3"/>
    <path d="M65 41Q78 25 91 32" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="1.8"/>
    <ellipse cx="111" cy="49" rx="15" ry="10" transform="rotate(22 111 49)" fill="url(#vfR)" stroke="#ffd49d" stroke-width="1.3"/>
    <path d="M100 42Q111 42 122 54" fill="none" stroke="#fff1d7" stroke-opacity=".9" stroke-width="1.8"/>
    <path d="M141 105C131 110 122 109 106 108C94 108 88 99 95 92Q99 88 104 91M101 91l4 1-2 4" fill="none" stroke="#fff" stroke-width="2.6"/>
    <path d="M128 106Q108 112 77 101M130 108Q108 119 72 112M129 110Q105 126 80 123M129 112Q109 133 91 137M130 110Q118 132 115 140M126 107Q101 106 70 93" fill="none" stroke="#ff6600" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M127 109Q105 118 77 107M127 111Q107 129 88 132M126 108Q102 101 81 96" fill="none" stroke="#fff" stroke-opacity=".88" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M127 110Q106 116 83 117M128 111Q117 125 105 136" fill="none" stroke="#ff7a00" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M128 103Q139 94 151 102Q160 109 150 118Q140 123 129 114Z" fill="url(#vfB)" stroke="#2e3e48" stroke-width="1.4"/>
    <path d="M133 103Q143 99 151 104" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.7"/>
    <circle cx="151" cy="108" r="2.1" fill="#0c1114" stroke="none"/><circle cx="150.3" cy="107.3" r=".7" fill="#fff" stroke="none"/>
    <path d="M14 18H93" stroke="#ff6600" stroke-width="1.3"/><circle cx="14" cy="18" r="2.1" fill="#ff6600" stroke="none"/>
    <text x="16" y="15" fill="#ff6600" stroke="none" font-size="8" font-family="DM Sans,sans-serif" font-weight="700">WILLOW + COLORADO BLADES</text>
    <path d="M88 66L75 58M186 94L154 104" stroke="#ff6600" stroke-opacity=".65" stroke-width="1" stroke-dasharray="2 2"/>
    <text x="19" y="69" fill="#e6dfd0" stroke="none" font-size="8" font-family="DM Sans,sans-serif" font-weight="700">BENT WIRE FRAME</text>
    <text x="195" y="91" text-anchor="end" fill="#e6dfd0" stroke="none" font-size="8" font-family="DM Sans,sans-serif" font-weight="700">PAINTED JIGHEAD</text>
    <text x="15" y="151" fill="#ff6600" stroke="none" font-size="8" font-family="DM Sans,sans-serif" font-weight="700">SILICONE SKIRT · SINGLE HOOK</text>`;
  const lure = motion ? `<g class="lure-object">${art}</g>` : art;
  return `<svg viewBox="0 0 240 160" fill="none" stroke="#ff6600" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${escapeHTML(name)} illustrated with two blades, wire frame, skirt and single hook">${VF_DEFS}${lure}</svg>`;
}
function vibeLureSVG(name, motion = "") {
  const art = `<g class="vibe-wake"><path d="M56 76Q44 87 56 98M48 69Q30 87 48 105M40 62Q16 87 40 112" stroke="#83c9ed" stroke-opacity=".65" stroke-width="1.5" fill="none"/><path d="M190 73Q202 87 190 101M198 66Q216 87 198 108" stroke="#83c9ed" stroke-opacity=".48" stroke-width="1.3" fill="none"/></g>
    <path d="M122 8V56" stroke="#d0d9de" stroke-width="1.5"/><circle cx="122" cy="57" r="3" fill="#212c33" stroke="#fff" stroke-width="1.2"/>
    <g class="vibe-body">
      <ellipse cx="128" cy="119" rx="57" ry="5" fill="#000" opacity=".34" stroke="none"/>
      <path d="M70 87Q78 69 102 64Q133 58 161 70L185 86L169 97Q146 108 118 109Q84 108 70 87Z" fill="url(#vfM)" stroke="#2e3e48" stroke-width="1.5"/>
      <path d="M76 84Q86 68 111 65Q140 63 165 74L181 86H78Z" fill="#2e3e48" opacity=".75" stroke="none"/>
      <path d="M79 82Q111 66 148 72Q164 74 178 85" stroke="#fff" stroke-opacity=".88" stroke-width="2" fill="none"/>
      <path d="M83 94Q112 105 145 99Q161 96 174 89" stroke="#fff" stroke-opacity=".58" stroke-width="1.5" fill="none"/>
      <path d="M92 75L97 98M108 68L112 104M125 66L129 105M142 69L146 102M158 75L160 96" stroke="#667267" stroke-width="1.1"/>
      <path d="M99 100Q128 105 155 94" stroke="#222e35" stroke-opacity=".5" stroke-width="1.3" fill="none"/>
      <circle cx="82" cy="84" r="4.3" fill="#fff" stroke="#2e3e48" stroke-width=".8"/><circle cx="83" cy="84" r="2" fill="#0c1114"/><circle cx="82.4" cy="83.3" r=".7" fill="#fff" stroke="none"/>
      <circle cx="104" cy="67" r="3.3" fill="#161e23" stroke="#fff" stroke-width="1.2"/><circle cx="104" cy="67" r="1" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".7"/>
      <circle cx="123" cy="64" r="3.3" fill="#161e23" stroke="#fff" stroke-width="1.2"/><circle cx="123" cy="64" r="1" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".7"/>
      <circle cx="142" cy="67" r="3.3" fill="#161e23" stroke="#fff" stroke-width="1.2"/><circle cx="142" cy="67" r="1" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".7"/>
      <circle cx="123" cy="108" r="3.4" fill="url(#vfM)" stroke="#fff" stroke-width="1.1"/>
      <path d="M123 111V118M123 118Q115 125 111 119M123 118Q131 125 135 119M123 118V126" stroke="#fff" stroke-width="1.7" fill="none"/>
      <circle cx="166" cy="98" r="3.4" fill="url(#vfM)" stroke="#fff" stroke-width="1.1"/>
      <path d="M166 101V108M166 108Q158 115 154 109M166 108Q174 115 178 109M166 108V116" stroke="#fff" stroke-width="1.7" fill="none"/>
    </g>
    <path d="M104 50L104 61M123 47V58M142 50L142 61" stroke="#ff6600" stroke-opacity=".62" stroke-width="1" stroke-dasharray="2 2"/>
    <text x="122" y="19" text-anchor="middle" fill="#ff6600" stroke="none" font-size="8" font-family="DM Sans,sans-serif" font-weight="800" letter-spacing=".6">METAL VIBE · HOP + DROP</text>
    <text x="122" y="145" text-anchor="middle" fill="#e6dfd0" stroke="none" font-size="7.5" font-family="DM Sans,sans-serif" font-weight="700" letter-spacing=".35">3 LINE-TIE EYES · BELLY + TAIL TREBLES</text>`;
  const lure = motion ? `<g class="lure-object">${art}</g>` : art;
  return `<svg viewBox="0 0 240 160" fill="none" stroke="#ff6600" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${escapeHTML(name)} illustrated as a flat metal vibration lure with dorsal line ties and two treble hooks">${VF_DEFS}${lure}</svg>`;
}
function rigSVG(name, motion = "") {
  const n = name.toLowerCase();
  if (/vibe/.test(n)) return vibeLureSVG(name, motion);
  if (/spinnerbait/.test(n)) return spinnerbaitSVG(name, motion);
  const ST = "#ffffff", MAIN = "#83c9ed", LEAD = "#bdcad0", DK = "#2e3e48", Y = "#ff6600";
  const T = (x, y, t, a = "start", c = "#e6dfd0") => `<text x="${x}" y="${y}" text-anchor="${a}" fill="${c}" stroke="none" font-size="8" font-family="DM Sans,sans-serif" font-weight="700" letter-spacing=".4">${t}</text>`;
  const C = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${Y}" stroke-opacity=".5" stroke-width="1" stroke-dasharray="2 2"/><circle cx="${x2}" cy="${y2}" r="1.7" fill="${Y}" stroke="none"/>`;
  const sh = (x, y, rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="4.5" fill="#000" opacity=".42" filter="url(#vfBlur)" stroke="none"/><ellipse cx="${x}" cy="${y}" rx="${rx * .82}" ry="2.2" fill="#000" opacity=".25" stroke="none"/>`;
  const scl = d => `<path d="${d}" fill="url(#vfS)" stroke="none"/>`;
  const gloss = d => `<path d="${d}" stroke="#fff" stroke-opacity=".5" stroke-width="1.6"/>`;
  const hook = (x, y) => `<circle cx="${x}" cy="${y}" r="3.1" fill="#232f36" stroke="${ST}" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="1.2" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width=".7"/><path d="M${x} ${y + 3}V${y + 16}C${x} ${y + 28} ${x + 18} ${y + 29} ${x + 18} ${y + 16}V${y + 8}L${x + 12} ${y + 13}" stroke="${ST}" stroke-width="2.2"/><path d="M${x + 18} ${y + 8}l-4 3m4-3-1 5" stroke="${ST}" stroke-width="1.35"/>`;
  const treble = (x, y) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#222e36" stroke="${ST}" stroke-width="1.35"/><circle cx="${x}" cy="${y}" r=".8" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".6"/><path d="M${x} ${y + 2.5}V${y + 8}M${x} ${y + 8}C${x - 2} ${y + 13} ${x - 10} ${y + 12} ${x - 10} ${y + 20}Q${x - 10} ${y + 25} ${x - 6} ${y + 24}L${x - 3} ${y + 21}M${x} ${y + 8}C${x + 2} ${y + 13} ${x + 10} ${y + 12} ${x + 10} ${y + 20}Q${x + 10} ${y + 25} ${x + 6} ${y + 24}L${x + 3} ${y + 21}M${x} ${y + 8}V${y + 21}Q${x} ${y + 26} ${x + 4} ${y + 24}L${x + 5} ${y + 21}" stroke="${ST}" stroke-width="1.65"/><path d="M${x - 6} ${y + 21}l-3-1m3 1-1-3M${x + 6} ${y + 21}l3-1m-3 1 1-3M${x + 4} ${y + 21}l3-1m-3 1 1-3" stroke="#fff" stroke-opacity=".8" stroke-width=".8"/>`;
  const ball = (x, y, r) => `<g filter="url(#vfMetalShadow)"><circle cx="${x}" cy="${y}" r="${r}" fill="url(#vfSinker)" stroke="#ff7a00" stroke-width="1.25"/><path d="M${x - r * .58} ${y - r * .28}a${r * .72} ${r * .72} 0 0 1 ${r * .72}-${r * .48}" stroke="#fff" stroke-width="1.5" stroke-opacity=".95"/><path d="M${x - r * .48} ${y + r * .48}q${r * .45} ${r * .3} ${r * .9} 0" stroke="#ff7a00" stroke-width=".9" stroke-opacity=".85"/></g>`;
  const bomb = (x, y) => `<g filter="url(#vfMetalShadow)"><path d="M${x} ${y - 13}C${x + 13} ${y - 6} ${x + 13} ${y + 10} ${x} ${y + 13}C${x - 13} ${y + 10} ${x - 13} ${y - 6} ${x} ${y - 13}Z" fill="url(#vfSinker)" stroke="#ff7a00" stroke-width="1.5"/><path d="M${x - 5} ${y - 6}Q${x - 10} ${y + 2} ${x - 4} ${y + 8}" stroke="#fff" stroke-opacity=".9" stroke-width="1.8"/><path d="M${x + 5} ${y - 7}Q${x + 10} ${y} ${x + 5} ${y + 6}" stroke="#ff7a00" stroke-opacity=".85" stroke-width="1.5"/><circle cx="${x}" cy="${y - 14}" r="2.6" fill="#1c262c" stroke="${ST}" stroke-width="1.4"/><circle cx="${x}" cy="${y - 14}" r="1" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".7"/></g>`;
  const swivel = (x, y) => `<g filter="url(#vfMetalShadow)"><path d="M${x} ${y - 10}v-1M${x} ${y + 10}v1" stroke="${ST}" stroke-width="1.6"/><circle cx="${x}" cy="${y - 7}" r="3" fill="none" stroke="${ST}" stroke-width="1.5"/><rect x="${x - 2.5}" y="${y - 4.5}" width="5" height="9" rx="2" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/><path d="M${x - 1} ${y - 3}v6" stroke="#fff" stroke-opacity=".7" stroke-width=".8"/><circle cx="${x}" cy="${y + 7}" r="3" fill="none" stroke="${ST}" stroke-width="1.5"/></g>`;
  const bead = (x, y) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${Y}" stroke="none"/><circle cx="${x - 1}" cy="${y - 1}" r="1" fill="#fff" stroke="none"/>`;
  const eye = (x, y, r = 4.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${DK}" stroke-width=".6"/><circle cx="${x}" cy="${y}" r="${r / 2}" fill="#070c10" stroke="none"/><circle cx="${x - r / 4}" cy="${y - r / 4}" r="${r / 6}" fill="#fff" stroke="none"/>`;
  const rod = x => T(x, 12, "↑ TO ROD", "middle", MAIN);
  const ring = (x, y) => `<circle cx="${x}" cy="${y}" r="2.3" stroke="${ST}" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="1" stroke="${DK}" stroke-width=".6"/>`;
  /* a proper baitfish-shaped lure: body, darker back, belly shine, forked tail, dorsal + pectoral fins, gill plate, eye, scales, lateral line */
  const fishBody = (x0, x1, yc, h, id, o = {}) => {
    const L = x1 - x0, X = k => (x0 + L * k).toFixed(1);
    const top = `C${X(.12)} ${yc - h * 1.05} ${X(.55)} ${yc - h * 1.2} ${x1} ${yc - h * .35}`;
    const d = `M${x0} ${yc}${top}L${x1} ${yc + h * .35}C${X(.55)} ${yc + h * 1.1} ${X(.12)} ${yc + h} ${x0} ${yc}Z`;
    return `<path d="M${x1 - 2} ${yc - h * .4}L${x1 + 24} ${yc - h * 1.15}Q${x1 + 15} ${yc} ${x1 + 24} ${yc + h * 1.15}L${x1 - 2} ${yc + h * .4}Z" fill="url(#${id})" stroke="${DK}" stroke-width="1"/>`
      + `<path d="M${x1 + 4} ${yc - h * .5}L${x1 + 18} ${yc - h * .95}M${x1 + 4} ${yc}L${x1 + 18} ${yc}M${x1 + 4} ${yc + h * .5}L${x1 + 18} ${yc + h * .95}" stroke="#000" stroke-opacity=".25" stroke-width=".8"/>`
      + `<path d="M${X(.42)} ${yc - h * .85}L${X(.52)} ${yc - h * 1.55}L${X(.68)} ${yc - h * .82}Z" fill="rgba(0,0,0,.4)" stroke="${DK}" stroke-width=".8"/>`
      + `<path d="${d}" fill="url(#${id})" stroke="${DK}" stroke-width="1"/>`
      + (o.back ? `<path d="M${x0} ${yc}${top}L${x1} ${yc}Z" fill="url(#${o.back})" stroke="none"/>` : `<path d="M${x0} ${yc}${top}L${x1} ${yc}Z" fill="rgba(0,0,0,.28)" stroke="none"/>`)
      + `<path d="${d}" fill="url(#vfS)" stroke="none"/>`
      + `<path d="M${X(.2)} ${yc - h * .05}Q${X(.55)} ${yc - h * .25} ${x1 - 4} ${yc}" stroke="#000" stroke-opacity=".35" stroke-width="1" stroke-dasharray="2 2"/>`
      + `<path d="M${X(.2)} ${yc - h * .8}Q${X(.28)} ${yc} ${X(.2)} ${yc + h * .8}" stroke="#000" stroke-opacity=".4" stroke-width="1.2"/>`
      + `<path d="M${X(.24)} ${yc + h * .35}Q${X(.34)} ${yc + h * .75} ${X(.42)} ${yc + h * .6}Z" fill="rgba(0,0,0,.35)" stroke="none"/>`
      + `<path d="M${X(.16)} ${yc - h * .75}Q${X(.5)} ${yc - h * 1.05} ${X(.8)} ${yc - h * .7}" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/>`
      + `<path d="M${X(.12)} ${yc + h * .55}Q${X(.5)} ${yc + h * .95} ${X(.85)} ${yc + h * .5}" stroke="#fff" stroke-opacity=".28" stroke-width="1.2"/>`
      + eye(+X(o.eye || .13), yc - h * .22, Math.max(3.2, h * .26));
  };
  const weedlessPlastic = () => `${sh(122, 132, 72)}
    <path d="M8 80H43" stroke="${MAIN}" stroke-width="2"/>
    <path d="M43 80L53 69Q59 67 65 73V87Q59 93 53 91Z" fill="url(#vfM)" stroke="${DK}" stroke-width="1.2"/>
    <path d="M46 80H63" stroke="#fff" stroke-opacity=".78" stroke-width="1.2"/>
    <circle cx="44" cy="80" r="2.5" fill="#161e23" stroke="#fff" stroke-width="1"/>
    <path d="M65 81C72 69 89 64 111 66C135 67 152 74 169 81C152 89 135 96 111 96C88 97 72 92 65 81Z" fill="url(#vfP)" stroke="#2e3e48" stroke-width="1.2"/>
    <path d="M68 80C77 70 92 66 112 68C134 69 151 75 166 81H68Z" fill="rgba(10,20,26,.28)" stroke="none"/>
    <path d="M74 76Q105 66 145 75" stroke="#ff8b3d" stroke-opacity=".8" stroke-width="1.8" fill="none"/>
    <path d="M88 70Q84 80 88 92M101 67Q97 80 101 95M115 67Q111 81 115 95M130 69Q127 80 130 92M144 72Q141 80 144 88" stroke="#204359" stroke-opacity=".38" stroke-width="1.1"/>
    <path d="M75 86Q105 98 140 90" stroke="#fff" stroke-opacity=".24" stroke-width="1.1" fill="none"/>
    <path d="M166 81C174 69 190 68 197 80C193 94 175 95 166 81Z" fill="url(#vfP)" stroke="#2e3e48" stroke-width="1.2"/>
    <path d="M169 80Q181 75 192 80" stroke="#ff8b3d" stroke-opacity=".8" stroke-width="1.5" fill="none"/>
    <path d="M172 83L188 77M174 87L191 81M174 75L187 87" stroke="#204359" stroke-opacity=".5" stroke-width="1"/>
    ${eye(75, 78, 3.2)}
    <path d="M65 81C65 70 69 64 78 61H108C117 61 122 58 122 55L114 62" fill="none" stroke="#161e23" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M65 81C65 70 69 64 78 61H108C117 61 122 58 122 55L114 62" fill="none" stroke="${ST}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M114 62L120 64" stroke="${ST}" stroke-width="1.2" stroke-linecap="round"/>
    <circle cx="65" cy="81" r="3.1" fill="#161e23" stroke="${ST}" stroke-width="1.4"/>
    <circle cx="65" cy="81" r="1" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width=".7"/>
    ${T(9, 65, "MAINLINE", "start", MAIN)}
    ${T(52, 112, "SLIDING BULLET", "middle", Y)}${C(56, 106, 55, 92)}
    ${T(138, 48, "OFFSET HOOK", "middle", Y)}${C(134, 53, 117, 60)}
    ${T(122, 132, "SOFT PLASTIC · TEXAS RIG", "middle")}
    ${T(122, 147, "HOOK POINT SKIN-HOOKED", "middle", Y)}`;
  let g;
  if (/running/.test(n)) g = `${rod(70)}<path d="M70 18V76" stroke="${MAIN}"/>${ball(70, 50, 9)}${bead(70, 78)}<path d="M70 81V85" stroke="${MAIN}"/>${swivel(70, 94)}<path d="M70 101V125" stroke="${LEAD}"/>${hook(70, 127)}${C(94, 20, 74, 30)}${T(94, 20, "MAINLINE", "start", MAIN)}${C(94, 53, 80, 50)}${T(94, 53, "RUNNING SINKER")}${C(94, 80, 74, 78)}${T(94, 83, "BEAD (OPTIONAL)")}${C(94, 96, 76, 94)}${T(94, 98, "BARREL SWIVEL")}${T(94, 116, "LEADER (~50 CM)", "start", LEAD)}${C(106, 148, 90, 142)}${T(108, 150, "LONG-SHANK HOOK")}`;
  else if (/easy/.test(n)) g = `${rod(110)}<path d="M110 18V114" stroke="${MAIN}"/>${bomb(110, 130)}<rect x="105" y="62" width="10" height="14" rx="4" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/><path d="M115 70H142V84" stroke="${LEAD}"/>${hook(142, 86)}${C(128, 40, 111, 62)}${T(130, 40, "SLIDER TUBE")}${T(124, 24, "MAINLINE", "start", MAIN)}${T(160, 82, "DROPPER LEADER", "start", LEAD)}${C(162, 118, 150, 108)}${T(124, 138, "BOMB SINKER")}${T(164, 116, "HOOK")}`;
  else if (/snell/.test(n)) g = `${rod(110)}<path d="M110 18V26" stroke="${MAIN}"/>${swivel(110, 34)}<path d="M110 41V132" stroke="${LEAD}"/><path d="M96 46Q110 36 124 46L126 120Q110 134 94 120Z" stroke="${Y}" stroke-opacity=".35" stroke-dasharray="3 3" fill="rgba(255,102,0,.05)"/>${hook(110, 54)}${hook(110, 88)}<path d="M107 62h6M107 65h6M107 68h6M107 96h6M107 99h6M107 102h6" stroke="${Y}" stroke-width="1.2"/>${T(24, 56, "SWIVEL")}${C(52, 54, 104, 38)}${T(130, 62, "SNELL WRAPS", "start", Y)}${T(130, 76, "2 HOOKS IN TANDEM")}${T(130, 118, "WHOLE PILCHARD", "start", "#8a9fa9")}${T(130, 128, "OR SQUID STRIP", "start", "#8a9fa9")}`;
  else if (/paternoster/.test(n)) g = `${rod(110)}<path d="M110 18V117" stroke="${MAIN}"/>${bomb(110, 131)}<path d="M110 44H148V60" stroke="${LEAD}"/>${hook(148, 62)}<path d="M110 84H72V98" stroke="${LEAD}"/>${hook(72, 100)}<circle cx="110" cy="44" r="2.4" fill="${Y}" stroke="none"/><circle cx="110" cy="84" r="2.4" fill="${Y}" stroke="none"/>${T(122, 26, "MAINLINE", "start", MAIN)}${T(158, 40, "DROPPER + HOOK")}${C(120, 36, 112, 43)}${T(96, 80, "DROPPER LOOP", "end")}${T(124, 134, "BOMB SINKER")}`;
  else if (/float/.test(n)) g = `${rod(110)}<path d="M110 18V28M110 64V106" stroke="${MAIN}"/><ellipse cx="110" cy="46" rx="8" ry="18" fill="url(#vfB)" stroke="${DK}" stroke-width="1"/><path d="M110 28a8 18 0 0 1 8 18H102a8 18 0 0 1 8-18z" fill="url(#vfR)" stroke="none"/><path d="M106 34Q104 46 106 56" stroke="#fff" stroke-opacity=".7" stroke-width="1.3"/>${ball(110, 82, 4.4)}${swivel(110, 112)}<path d="M110 119V125" stroke="${LEAD}"/>${hook(110, 127)}${T(124, 24, "MAINLINE", "start", MAIN)}${C(124, 46, 119, 46)}${T(126, 50, "FLOAT / BOBBER")}${T(124, 86, "SPLIT SHOT")}${T(124, 114, "SWIVEL + LEADER", "start", LEAD)}${T(138, 150, "BAIT-KEEPER HOOK")}`;
  else if (/feeder/.test(n)) g = `${rod(110)}<rect x="98" y="48" width="24" height="46" rx="11" fill="rgba(255,102,0,.1)"/><path d="M98 62H122M98 72H122M98 82H122M104 50V92M116 50V92" stroke-opacity=".4" stroke-width="1"/><circle cx="105" cy="67" r="1.6" fill="${Y}" stroke="none"/><circle cx="114" cy="77" r="1.6" fill="${Y}" stroke="none"/><circle cx="106" cy="87" r="1.6" fill="${Y}" stroke="none"/><path d="M110 18V102" stroke="${MAIN}"/>${swivel(110, 109)}<path d="M110 116V128" stroke="${LEAD}"/>${hook(110, 130)}${T(128, 24, "MAINLINE", "start", MAIN)}${C(128, 66, 122, 66)}${T(130, 72, "FEEDER + GROUNDBAIT")}${T(126, 112, "SWIVEL")}${T(126, 128, "SHORT LEADER", "start", LEAD)}${T(136, 152, "HOOK + BAIT")}`;
  else if (/live.bait/.test(n)) g = `${rod(35)}<path d="M35 18L58 64" stroke="${MAIN}"/>${fishBody(66, 158, 82, 13, "vfL")}<circle cx="60" cy="78" r="3.2" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/><path d="M60 78Q72 64 79 71Q85 79 76 85L69 89" fill="none" stroke="${ST}" stroke-width="2"/><path d="M58 73L60 78" stroke="${MAIN}" stroke-width="1.6"/>${T(22, 38, "MAINLINE + LEADER")}${T(128, 120, "CIRCLE HOOK AT NOSE")}${C(126, 116, 72, 81)}${T(168, 54, "UNWEIGHTED BAITFISH")}${C(165, 58, 144, 70)}`;
  else if (/spinnerbait/.test(n)) g = `${sh(112, 142, 60)}<path d="M66 98L98 76L124 38H160" fill="none" stroke="#445b6a" stroke-width="4"/><path d="M66 98L98 76L124 38H160" fill="none" stroke="${ST}" stroke-width="2"/><circle cx="124" cy="38" r="3" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/><path d="M132 38L148 23M132 38L151 50" stroke="${ST}" stroke-width="1.5"/><ellipse cx="151" cy="24" rx="5.5" ry="12" transform="rotate(42 151 24)" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/><path d="M146 17Q152 22 155 30" stroke="#fff" stroke-opacity=".8" stroke-width="1.2"/><ellipse cx="154" cy="51" rx="7" ry="14" transform="rotate(-37 154 51)" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/><path d="M151 40Q155 48 158 58" stroke="#fff" stroke-opacity=".75" stroke-width="1.2"/><path d="M98 76Q84 89 66 99" fill="none" stroke="${ST}" stroke-width="2"/><circle cx="66" cy="99" r="3" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/><path d="M66 99Q74 104 83 105M66 99Q76 110 86 112M66 99Q78 116 88 119M66 99Q80 121 91 125M66 99Q72 108 79 116" stroke="#ff771d" stroke-width="2.3" stroke-linecap="round"/><path d="M66 99H85Q92 99 94 107V118Q94 128 86 130Q78 130 78 122V116" fill="none" stroke="#445b6a" stroke-width="3"/><path d="M66 99H85Q92 99 94 107V118Q94 128 86 130Q78 130 78 122V116" fill="none" stroke="${ST}" stroke-width="1.7"/><path d="M78 116l5-4m-5 4 1-6" stroke="${ST}" stroke-width="1.3"/>${eye(61, 96, 2.4)}${T(171, 23, "WILLOW BLADE", "start")}${C(168, 26, 157, 31)}${T(174, 57, "COLORADO BLADE", "start")}${C(170, 58, 161, 52)}${T(108, 91, "WIRE ARM", "middle")}${C(108, 87, 105, 72)}${T(24, 76, "LINE TIE", "middle")}${C(42, 78, 64, 96)}${T(30, 143, "SKIRT + SINGLE HOOK", "start")}${C(75, 136, 83, 123)}`;
  else if (/buzz/.test(n)) g = `<path d="M10 100Q40 94 70 100T130 100T190 100T240 100" stroke="${MAIN}" stroke-opacity=".5" stroke-width="1.4"/><ellipse cx="62" cy="118" rx="12" ry="8" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/>${eye(57, 116, 3)}<path d="M70 112L112 66" stroke="${ST}" stroke-width="2.4"/><path d="M112 66Q120 44 144 50Q140 70 112 66Z" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/><path d="M112 66Q130 52 144 50M112 66Q126 60 140 66" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/><path d="M148 84q6-8 12 0M156 76q6-8 12 0M120 82q4-6 9 0" stroke="${MAIN}" stroke-width="1.5"/><path d="M72 118Q112 108 156 112M72 120Q116 122 158 126M72 122Q112 134 150 140" stroke="${Y}" stroke-width="2.4" stroke-opacity=".85"/><path d="M72 118H128a10 10 0 0 0 10-10v-6" stroke="${ST}" stroke-width="2"/>${C(150, 30, 134, 48)}${T(232, 26, "CHURNING PROP BLADE", "end")}${T(232, 94, "SURFACE SPLASH", "end", MAIN)}${T(20, 140, "SKIRT + HOOK")}${C(40, 132, 60, 124)}`;
  else if (/bladed/.test(n)) g = `${sh(112, 140, 62)}<path d="M35 42V74" stroke="#445b6a" stroke-width="4"/><path d="M35 42V74" stroke="${MAIN}" stroke-width="2"/><circle cx="35" cy="76" r="3" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/><path d="M35 76L47 91" stroke="${ST}" stroke-width="2"/><path d="M44 76Q54 62 70 68L64 94Q51 96 44 76Z" fill="url(#vfM)" stroke="${DK}" stroke-width="1.2"/><path d="M49 73Q57 69 65 72" stroke="#fff" stroke-opacity=".8" stroke-width="1.4"/><circle cx="54" cy="79" r="1.8" fill="#ff6600" stroke="none"/><path d="M47 91L67 97" stroke="#445b6a" stroke-width="4"/><path d="M47 91L67 97" stroke="${ST}" stroke-width="2"/><circle cx="69" cy="97" r="11" fill="url(#vfM)" stroke="${DK}" stroke-width="1.2"/>${eye(65, 94, 3.2)}<path d="M77 91H96Q102 91 102 83Q102 76 96 77L91 78" fill="none" stroke="#445b6a" stroke-width="3"/><path d="M77 91H96Q102 91 102 83Q102 76 96 77L91 78" fill="none" stroke="${ST}" stroke-width="1.6"/><path d="M95 77l-5-3m5 3-5 3" stroke="${ST}" stroke-width="1.2"/><path d="M77 92Q104 80 142 83M77 94Q112 90 146 93M77 97Q113 100 143 104M77 100Q108 111 136 115M80 91Q106 76 130 80" stroke="#ff8b3d" stroke-width="2.1" stroke-linecap="round"/><path d="M139 92C154 77 176 79 184 94C174 108 154 107 139 92Z" fill="url(#vfP)" stroke="${DK}" stroke-width="1"/><path d="M143 91Q163 85 180 94" stroke="#ff8b3d" stroke-opacity=".7" stroke-width="1.3"/><path d="M142 96Q159 102 176 98" stroke="#204359" stroke-opacity=".4" stroke-width="1.2"/>${T(23, 30, "LINE TIE", "middle", MAIN)}${C(31, 33, 35, 40)}${T(83, 55, "VIBRATING BLADE", "middle")}${C(82, 59, 61, 75)}${T(119, 68, "SKIRT", "middle", Y)}${C(118, 71, 114, 83)}${T(168, 126, "SOFT TRAILER", "middle")}${C(164, 120, 162, 106)}`;
  else if (/minnow soft plastic/.test(n)) g = `${sh(112, 133, 60)}${fishBody(68, 158, 80, 14, "vfP")}<circle cx="58" cy="80" r="10" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/>${eye(55, 78, 3)}<path d="M58 62V78H99Q107 78 107 71Q107 64 100 65L95 66M100 65l-5-3m5 3-5 3" fill="none" stroke="${ST}" stroke-width="1.8"/>${T(108, 47, "JIGHEAD + TOP HOOK", "middle", Y)}${C(108, 51, 101, 66)}${T(176, 122, "SLIM BAITFISH PROFILE", "middle")}`;
  else if (/hardbody|crankbait/.test(n)) g = `${sh(112, 138, 62)}${fishBody(52, 164, 74, 19, "vfB")}<path d="M60 83L38 102L62 104Z" fill="#0f2635" stroke="${Y}" stroke-width="1.4"/><path d="M60 83L50 92" stroke="${ST}" stroke-width="1"/><circle cx="55" cy="73" r="2.4" stroke="${ST}" stroke-width="1.4"/>${ring(94, 93)}${treble(94, 96)}${ring(138, 91)}${treble(138, 94)}${T(8, 118, "DIVING LIP (BIB)")}${C(34, 120, 46, 102)}${T(112, 36, "BAITFISH BODY, FINS + SCALES", "middle")}${C(112, 40, 112, 54)}${T(116, 152, "TREBLE HOOKS ON SPLIT RINGS", "middle")}${C(150, 142, 142, 118)}${T(206, 52, "FORKED TAIL", "middle")}${C(206, 56, 194, 70)}`;
  else if (/jerk/.test(n)) g = `${sh(124, 138, 66)}${fishBody(50, 176, 78, 13, "vfM", { back: "vfL" })}<path d="M56 84L36 92L58 94Z" fill="#26323a" stroke="${Y}" stroke-width="1.3"/>${ring(104, 91)}${treble(104, 93)}${ring(160, 89)}${treble(160, 91)}<path d="M20 50L50 42L80 50L110 42" stroke="${Y}" stroke-dasharray="3 3" stroke-width="1.4"/>${T(20, 34, "TWITCH, TWITCH, PAUSE")}${T(150, 50, "SLIM MINNOW BODY", "middle")}${C(150, 54, 140, 68)}${T(14, 116, "SHORT BILL")}${C(30, 110, 44, 94)}${T(130, 150, "TREBLES", "middle")}`;
  else if (/walker/.test(n)) g = `${sh(120, 128, 66)}${fishBody(42, 172, 80, 11, "vfB")}<circle cx="44" cy="80" r="2.4" stroke="${ST}" stroke-width="1.4"/>${ring(92, 91)}${treble(92, 93)}${ring(150, 90)}${treble(150, 92)}<path d="M26 44L66 32L106 44L146 32L186 44" stroke="${Y}" stroke-dasharray="3 3" stroke-width="1.5"/>${T(106, 22, "WALK-THE-DOG ACTION", "middle")}${T(20, 130, "CIGAR BODY")}${C(46, 124, 70, 91)}${T(200, 142, "TREBLES", "end")}`;
  else if (/popper/.test(n)) g = `${sh(118, 128, 64)}<path d="M168 80L192 66Q184 80 192 94Z" fill="url(#vfB)" stroke="${DK}" stroke-width="1"/><path d="M62 86Q60 62 108 62Q154 62 172 80Q154 96 108 96Q66 96 62 86Z" fill="url(#vfB)" stroke="${DK}" stroke-width="1"/><path d="M62 86Q60 62 108 62Q154 62 172 80H62Z" fill="rgba(0,0,0,.26)" stroke="none"/><path d="M62 86Q60 62 108 62Q154 62 172 80Q154 96 108 96Q66 96 62 86Z" fill="url(#vfS)" stroke="none"/><path d="M60 66Q76 82 62 100Q90 84 60 66Z" fill="#0f2635" stroke="${Y}" stroke-width="1.3"/>${eye(88, 74, 4)}<path d="M84 64Q88 80 84 94" stroke="#000" stroke-opacity=".4" stroke-width="1.2"/><path d="M80 66Q120 58 160 76" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/><path d="M44 62Q36 78 46 94M32 54Q22 78 34 102M10 80q4-10 12 0" stroke="${MAIN}" stroke-width="1.6"/>${ring(104, 95)}${treble(104, 97)}${ring(150, 91)}${treble(150, 93)}${T(14, 44, "CUPPED FACE")}${C(40, 48, 62, 74)}${T(14, 124, "SPLASH + POP")}${T(130, 150, "TREBLES", "middle")}`;
  else if (/paddle|swimbait/.test(n)) g = `${sh(120, 132, 70)}<path d="M66 72C100 64 132 68 158 78V84C132 92 100 96 66 88Z" fill="url(#vfP)" stroke="${DK}" stroke-width="1"/><path d="M78 70Q112 65 150 75" stroke="#ff8b3d" stroke-opacity=".72" stroke-width="1.8"/><path d="M82 72Q80 80 82 88M96 69Q94 80 96 91M110 68Q108 80 110 92M124 70Q122 80 124 90M138 73Q136 80 138 87" stroke="#204359" stroke-opacity=".32" stroke-width="1.2"/><path d="M156 80C168 60 192 60 196 80C192 100 168 100 156 80Z" fill="url(#vfP)" stroke="${DK}" stroke-width="1"/><path d="M158 80H190M166 70L184 90M166 90L184 70" stroke="#204359" stroke-opacity=".5" stroke-width="1"/><circle cx="58" cy="80" r="11" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/><path d="M51 74Q56 68 64 72" stroke="#fff" stroke-opacity=".8" stroke-width="1.5"/>${eye(54, 77, 3.2)}<circle cx="58" cy="62" r="2.6" stroke="${ST}" stroke-width="1.5"/><path d="M58 65V79Q58 82 62 82H96Q105 82 105 74Q105 67 99 68L94 69M98 68l-5-3m5 3-5 3" stroke="#232f36" stroke-width="3.1"/><path d="M58 65V79Q58 82 62 82H96Q105 82 105 74Q105 67 99 68L94 69" stroke="${ST}" stroke-width="1.8"/><path d="M65 82Q82 82 96 82" stroke="#fff" stroke-opacity=".4" stroke-width=".8"/>${gloss("M72 72Q112 66 150 76")}${T(14, 108, "JIGHEAD")}${C(32, 102, 50, 88)}${T(176, 48, "PADDLE TAIL", "middle")}${C(176, 52, 176, 64)}${T(110, 53, "HOOK POINT EXITS TOP", "middle", Y)}${C(110, 56, 101, 69)}${T(112, 148, "HOOK RIDES UP", "middle", Y)}`;
  else if (/grub|jighead|curl/.test(n)) g = `${sh(112, 132, 62)}<path d="M66 74Q100 66 124 76Q134 80 124 84Q100 94 66 86Z" fill="url(#vfP)" stroke="${DK}" stroke-width="1"/><path d="M73 73Q98 68 119 75" stroke="#ff8b3d" stroke-opacity=".7" stroke-width="1.6"/><path d="M82 72V87M94 69V90M106 70V91M116 73V87" stroke="#204359" stroke-opacity=".35" stroke-width="1.3"/><path d="M126 80Q152 74 156 94Q158 110 140 110" stroke="#ff6600" stroke-width="7"/><path d="M130 79Q150 76 152 92" stroke="#ff8b3d" stroke-opacity=".65" stroke-width="1.5"/><circle cx="58" cy="80" r="11" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/>${eye(54, 77, 3.2)}<circle cx="58" cy="62" r="2.6" stroke="${ST}" stroke-width="1.5"/><path d="M58 65V79Q58 82 62 82H92Q100 82 100 75Q100 68 94 69L90 70M94 69l-5-3m5 3-5 3" stroke="#232f36" stroke-width="3.1"/><path d="M58 65V79Q58 82 62 82H92Q100 82 100 75Q100 68 94 69L90 70" stroke="${ST}" stroke-width="1.8"/>${T(14, 108, "JIGHEAD")}${C(32, 102, 50, 88)}${T(96, 49, "HOOK EXITS TOP OF BODY", "middle", Y)}${C(98, 53, 96, 69)}${T(176, 124, "CURLY TAIL")}${C(190, 116, 156, 108)}${T(112, 148, "HOOK POINT UP", "middle", Y)}`;
  else if (/worm/.test(n)) g = `${sh(120, 132, 70)}<path d="M48 82Q76 68 102 82T156 82T198 82" stroke="#2a688f" stroke-width="10" stroke-linecap="round"/><path d="M52 79Q78 66 102 79T156 79T194 79" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.5" fill="none"/><path d="M64 59V78H112Q120 78 120 71Q120 64 113 65L107 66M113 65l-5-3m5 3-5 3" fill="none" stroke="${ST}" stroke-width="1.8"/>${T(112, 46, "JIGHEAD OR WEEDLESS HOOK", "middle", Y)}${C(112, 50, 111, 65)}${T(118, 112, "STRAIGHT / RIBBED PROFILE", "middle")}`;
  else if (/weedless/.test(n)) g = weedlessPlastic();
  else if (/bladelure|blade lure/.test(n)) g = `${sh(124, 134, 62)}<path d="M186 82L210 68Q202 82 210 96Z" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/><path d="M60 80L90 62L170 68L192 82L170 96L90 100Z" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/><path d="M90 62L170 68L192 82" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/><path d="M96 80H176" stroke="#445c6b" stroke-width="1" stroke-dasharray="3 2"/><path d="M96 90H170" stroke="#000" stroke-opacity=".2" stroke-width="1"/><circle cx="100" cy="69" r="2.4" fill="#070c10" stroke="${ST}" stroke-width="1"/><circle cx="116" cy="68" r="2.4" fill="#070c10" stroke="${ST}" stroke-width="1"/><circle cx="132" cy="68" r="2.4" fill="#070c10" stroke="${ST}" stroke-width="1"/>${eye(76, 78, 3.6)}${ring(128, 99)}${treble(128, 101)}${ring(206, 83)}${treble(206, 85)}${T(116, 50, "LINE-TIE HOLES (CHANGE ACTION)", "middle")}${C(116, 54, 116, 65)}${T(40, 128, "FLAT METAL BODY")}${C(84, 122, 96, 98)}${T(232, 148, "TREBLES", "end")}`;
  else if (/slice|slug/.test(n)) {
    const slug = /slug/.test(n);
    g = slug
      ? `${sh(112, 137, 48)}<path d="M58 84L88 65Q122 58 157 76L172 86L150 98Q112 103 80 96Z" fill="url(#vfM)" stroke="${DK}" stroke-width="1.2"/><path d="M67 82Q105 64 148 79" stroke="#fff" stroke-opacity=".82" stroke-width="1.5"/><path d="M76 92Q115 98 151 92" stroke="#445c6b" stroke-opacity=".55" stroke-width="1"/><circle cx="60" cy="84" r="3.6" stroke="${ST}" stroke-width="1.5"/>${ring(172, 86)}${treble(174, 88)}${T(116, 40, "COMPACT METAL BODY", "middle")}${C(116, 44, 116, 64)}${T(116, 126, "FLUTTER ON THE DROP", "middle")}${T(18, 54, "LINE TIE")}${C(50, 58, 60, 80)}`
      : `${sh(100, 138, 56)}<path d="M48 104L140 58Q150 54 156 62L150 74L58 114Z" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/><path d="M60 100L138 62" stroke="#fff" stroke-opacity=".8" stroke-width="1.4"/><path d="M64 110L146 70" stroke="#445c6b" stroke-opacity=".5" stroke-width="1"/><circle cx="160" cy="54" r="4" stroke="${ST}" stroke-width="1.6"/><circle cx="152" cy="64" r="1.7" fill="#070c10" stroke="none"/>${treble(44, 116)}${T(172, 52, "SPLIT RING")}${T(100, 36, "SLIM CASTING METAL", "middle")}${C(100, 40, 100, 78)}${T(70, 152, "TREBLE OR ASSIST HOOK", "middle")}`;
  }
  else if (/spoon/.test(n)) g = `${sh(110, 134, 58)}<ellipse cx="112" cy="84" rx="58" ry="20" transform="rotate(-20 112 84)" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/><ellipse cx="112" cy="84" rx="40" ry="11" transform="rotate(-20 112 84)" fill="url(#vfR)" stroke="none" opacity=".85"/><path d="M70 96Q112 82 160 60" stroke="#fff" stroke-opacity=".8" stroke-width="1.5"/><path d="M80 108Q116 98 156 74" stroke="#000" stroke-opacity=".3" stroke-width="1"/><circle cx="164" cy="60" r="3.4" stroke="${ST}" stroke-width="1.6"/>${treble(58, 106)}${T(176, 52, "SPLIT RING")}${T(112, 40, "CURVED SPOON BODY — WOBBLES + FLASHES", "middle")}${C(112, 44, 110, 70)}${T(40, 152, "TREBLE")}${T(232, 120, "TASSIE-DEVIL STYLE", "end", Y)}`;
  else if (/spinner/.test(n)) g = `${sh(110, 132, 62)}
    <circle cx="35" cy="80" r="4.4" stroke="${ST}" stroke-width="1.8"/>
    <path d="M39 80H174" stroke="${ST}" stroke-width="1.8"/>
    <path d="M65 79l-4-7 5-6" fill="none" stroke="${ST}" stroke-width="1.7"/>
    <ellipse cx="75" cy="66" rx="17" ry="9" transform="rotate(-30 75 66)" fill="url(#vfM)" stroke="${DK}" stroke-width="1.2"/>
    <path d="M62 71Q73 55 88 60" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="1.7"/>
    <rect x="105" y="73" width="48" height="14" rx="7" fill="url(#vfB)" stroke="${DK}" stroke-width="1.2"/>
    <path d="M111 76H144" stroke="#fff" stroke-opacity=".75" stroke-width="1.5"/>
    ${eye(112, 79, 3.5)}${ring(160, 80)}${treble(174, 80)}
    ${T(76, 43, "SINGLE SPINNING BLADE", "middle", Y)}${C(77, 47, 76, 58)}
    ${T(126, 109, "ROTOR + INLINE BODY", "middle")}${C(126, 103, 128, 88)}
    ${T(189, 142, "TREBLE", "middle")}${T(35, 101, "LINE TIE", "middle")}`;
  else if (/squid/.test(n)) g = `${sh(112, 134, 62)}<path d="M50 86Q54 62 100 60Q146 62 164 78L166 90Q140 104 96 104Q56 104 50 86Z" fill="url(#vfR)" stroke="${DK}" stroke-width="1"/><path d="M70 64V102M86 62V104M102 61V104M118 62V104M134 66V100" stroke="rgba(255,255,255,.28)" stroke-width="1.4"/><path d="M70 62Q108 52 150 66L146 71Q108 60 74 68Z" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/>${eye(66, 84, 6)}${gloss("M64 70Q104 62 146 76")}<path d="M166 84L190 68M166 84L196 84M166 84L190 100M166 84L184 112M166 84L184 58" stroke="${ST}" stroke-width="1.6"/><path d="M188 66l3 3M194 82l4 2M188 102l3-3M182 110l3-3M182 56l3 3" stroke="${DK}" stroke-width="1.2"/>${T(100, 44, "WEIGHTED KEEL", "middle")}${C(100, 48, 100, 58)}${T(96, 122, "CLOTH-WRAPPED BODY", "middle")}${T(198, 144, "CROWN HOOKS", "end")}${C(176, 136, 184, 112)}${T(40, 70, "EYE", "end")}`;
  else g = `<path d="M30 80H60" stroke="${ST}"/>${ball(68, 80, 9)}<path d="M77 80Q112 58 147 80Q112 102 77 80Z" fill="url(#vfM)" stroke="${DK}" stroke-width="1"/>${treble(150, 80)}${T(120, 130, "FISHING LURE", "middle")}`;
  const lure = motion ? `<g class="lure-object">${g}</g>` : g;
  return `<svg viewBox="0 0 240 160" fill="none" stroke="${Y}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${escapeHTML(name)} illustration">${VF_DEFS}${lure}</svg>`;
}

/* ---------- UTILITIES ---------- */
function escapeHTML(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[c]);
}
const slug = v => String(v).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const getSpecies = n => state.species.find(f => f.name.toLowerCase() === String(n).toLowerCase());

function toast(msg) {
  const c = $("#toastContainer"); if (!c) return;
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg; c.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}
function say(el, msg, err = false) {
  if (!el) return;
  el.textContent = msg; el.style.color = err ? "#ff9292" : "var(--lime)";
}
function fmtDate(v) {
  if (!v) return "";
  const d = new Date(v + "T00:00:00");
  return isNaN(d) ? v : d.toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}
const mapsURL = p => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p + ", Victoria, Australia");
const COORDS = {
  "Murray River":[-36.13,144.75],"Goulburn River":[-36.38,145.40],"Ovens River":[-36.36,146.31],"Jamieson River":[-37.30,146.13],
  "Ford Creek":[-37.05,146.10],"Yarra River":[-37.82,145.00],"Maribyrnong River":[-37.78,144.89],"Patterson River":[-38.07,145.13],
  "Gippsland Lakes":[-37.90,147.75],"Western Port":[-38.30,145.30],"Port Phillip Bay":[-38.08,144.85],"Lake Eildon":[-37.23,145.90],
  "Lake Eppalock":[-36.88,144.54],"Lake Nillahcootie":[-36.90,146.05],"Sugarloaf Reservoir":[-37.65,145.32],"Lilydale Lake":[-37.76,145.36],
  "Lake Purrumbete":[-38.28,143.23],"Lake Wendouree":[-37.55,143.83],"Lake Nagambie":[-36.78,145.15],"Lake Mulwala":[-36.00,146.00],
  "Lake Boga":[-35.47,143.63],"Talisker Lake":[-37.99,145.18],"Malcolm Creek":[-37.65,144.93],"Edgars Creek":[-37.69,145.01],
  "Merri Creek":[-37.74,144.99],"Gardiners Creek":[-37.86,145.05],"Dandenong Creek":[-37.95,145.20],"Werribee River":[-37.90,144.66],
  "Barwon River":[-38.15,144.36],"Mitchell River":[-37.83,147.63],"Tambo River":[-37.82,147.80],"Mallacoota Inlet":[-37.56,149.75],
  "Lake Tyers":[-37.85,148.08],"Anderson Inlet":[-38.62,145.72],
  "Campaspe River":[-36.50,144.60],"Loddon River":[-36.60,143.95],"Broken River":[-36.55,145.98],"Kiewa River":[-36.35,146.95],
  "Mitta Mitta River":[-36.53,147.37],"Thomson River":[-38.00,146.80],"Latrobe River":[-38.20,146.55],"Macalister River":[-37.97,146.98],
  "Snowy River":[-37.70,148.46],"Glenelg River":[-37.95,141.15],"Hopkins River":[-38.40,142.55],"Lake Hume":[-36.10,147.00],
  "Lake Dartmouth":[-36.55,147.50],"Lake Buffalo":[-36.72,146.68],"Lake William Hovell":[-36.93,146.43],"Lake Glenmaggie":[-37.90,146.80],
  "Lake Burrumbeet":[-37.45,143.65],"Lake Bellfield":[-37.18,142.50],"Lake Hindmarsh":[-36.05,141.90],"Cardinia Reservoir":[-37.95,145.43],
  "Lake Colac":[-38.27,143.60],"Lake Bullen Merri":[-38.25,143.10],"Corner Inlet":[-38.72,146.45],"Swan Bay":[-38.22,144.68],
  "Lake Connewarre":[-38.22,144.45],"Portland":[-38.35,141.60],"Apollo Bay":[-38.76,143.67],"Lorne":[-38.54,143.98],
  "Williamstown":[-37.86,144.90],"Mornington":[-38.22,145.04],"Queenscliff":[-38.27,144.66],
  "Delatite River":[-37.08,146.03],"Howqua River":[-37.22,146.15],"Acheron River":[-37.25,145.70],"Rubicon River":[-37.31,145.85],"King River":[-36.75,146.38],
  "Yea River":[-37.20,145.43],"Plenty River":[-37.68,145.08],"Darebin Creek":[-37.74,145.03],"Moonee Ponds Creek":[-37.77,144.93],"Kororoit Creek":[-37.78,144.78],
  "Mullum Mullum Creek":[-37.78,145.18],"Koonung Creek":[-37.80,145.13],"Edgars Creek Lake":[-37.705,145.00],"Mordialloc Creek":[-38.00,145.09],"Kananook Creek":[-38.14,145.12],
  "Lysterfield Lake":[-37.93,145.30],"Karkarook Park Lake":[-37.95,145.07],"Albert Park Lake":[-37.84,144.97],"Tarago Reservoir":[-38.00,145.90],"Blue Rock Lake":[-38.17,146.21],
  "Lake Narracan":[-38.17,146.32],"Gunbower Creek":[-36.00,144.40],"Kangaroo Lake":[-35.65,144.00],"Wimmera River":[-36.72,142.20],"Avoca River":[-36.27,143.34],
  "Merri River":[-38.37,142.45],"Aire River":[-38.78,143.47],"Gellibrand River":[-38.70,143.15],"Curdies River":[-38.60,142.90],"Painkalac Creek":[-38.46,144.10],
  "Moyne River":[-38.38,142.23],"Fitzroy River":[-38.25,141.70],"Tarwin River":[-38.69,146.00],"Powlett River":[-38.57,145.45],"Bass River":[-38.45,145.50],
  "Cann River":[-37.57,149.15],"Bemm River":[-37.75,148.97],"Wingan Inlet":[-37.78,149.55],"Shallow Inlet":[-38.82,146.20],"St Kilda Pier":[-37.86,144.97],
  "Frankston Pier":[-38.155,145.125],"Altona Pier":[-37.87,144.83],"Portarlington Pier":[-38.11,144.65],"Flinders Pier":[-38.47,145.02]
};
/* ---------- VICMAP HYDRO: official Victorian waterways (Leaflet + Esri Leaflet) ---------- */
const HYDRO_ATTR = "Vicmap Hydro © State of Victoria (Department of Transport and Planning), CC BY 4.0";
const HYDRO_SERVICES = [
  { type: "map", url: "https://enterprise.mapshare.vic.gov.au/server/rest/services/Vicmap_Hydro/MapServer" },
  { type: "map", url: "https://vicmap.land.vic.gov.au/agsgis/rest/services/vicmap/Vicmap_Hydro/MapServer" },
  { type: "feature", url: "https://services-ap1.arcgis.com/P744lA0wf4LlBZ84/ArcGIS/rest/services/Vicmap_Hydro/FeatureServer" },
  { type: "feature", url: "https://services6.arcgis.com/GB33F62SbDxJjwEL/ArcGIS/rest/services/Vicmap_Hydro/FeatureServer" }
];
const HYDRO_RE = /HY_WATERCOURSE|HY_WATER_AREA_POLYGON|HY_WATER_AREA_FUZZY/;
async function addVicmapHydro(map, control) {
  if (!window.L?.esri) { toast("Esri Leaflet didn't load, so the Vicmap Hydro layer is unavailable."); return; }
  let hit = null;
  for (const svc of HYDRO_SERVICES) {                       // use the first official service that answers
    const d = await getJSON(svc.url + "?f=json");
    const ids = (d?.layers || []).filter(l => HYDRO_RE.test(l.name || "")).map(l => l.id);
    if (ids.length) { hit = { ...svc, ids }; break; }
  }
  if (!hit) hit = { ...HYDRO_SERVICES[0], ids: [1, 4, 8] };   // best guess if the service listing can't be read
  let layer;
  if (hit.type === "map") {
    layer = L.esri.dynamicMapLayer({ url: hit.url, layers: hit.ids, opacity: .9, f: "image", attribution: HYDRO_ATTR });
  } else {
    layer = L.layerGroup(hit.ids.map(id => L.esri.featureLayer({
      url: `${hit.url}/${id}`, minZoom: 10, simplifyFactor: .5, precision: 5, attribution: HYDRO_ATTR,
      style: f => /Polygon/.test(f.geometry?.type || "") ? { color: "#ff6600", weight: 1, fillColor: "#2a688f", fillOpacity: .32 } : { color: "#bdcad0", weight: 2 }
    }).bindPopup(l => escapeHTML(l.feature?.properties?.NAME || l.feature?.properties?.name || "Waterway (Vicmap Hydro)"))));
  }
  control.addOverlay(layer, "Vicmap Hydro waterways (official)");
  layer.on("add", () => toast("Vicmap Hydro waterways enabled. Zoom in to see the official layer."));
  state.hydro = hit.url; console.info("[VicFish] Vicmap Hydro layer:", hit.url);
}
const FREE_WATERWAY_LIMIT = 150;
const PREMIUM_WATERWAY_MINIMUM = 400;
const PIN_COLOR = { river: "#ff6600", lake: "#ffffff", estuary: "#ff7a00" };
function waterwayPinIcon(type, selected = false, catchCount = 0) {
  const color = PIN_COLOR[type] || PIN_COLOR.river;
  const count = Math.max(0, Number(catchCount) || 0);
  const badge = count ? `<span class="waterway-pin-catch-badge">${count > 99 ? "99+" : count}</span>` : "";
  const halo = selected ? `<circle cx="16" cy="15" r="14" fill="none" stroke="#ffffff" stroke-width="2" opacity=".9"/>` : "";
  return L.divIcon({
    className: "waterway-pin-marker",
    html: `<span class="waterway-map-pin${selected ? " is-selected" : ""}${count ? " has-catches" : ""}" style="--pin-color:${color}">
      <svg viewBox="0 0 32 42" aria-hidden="true" focusable="false">
        ${halo}
        <path d="M16 40S3 23.8 3 15.5a13 13 0 1 1 26 0C29 23.8 16 40 16 40Z" fill="${color}" stroke="#0c1114" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="16" cy="15.5" r="6.3" fill="#0c1114" stroke="#ffffff" stroke-width="1.2"/>
        <circle cx="16" cy="15.5" r="2.4" fill="${color}"/>
      </svg>${badge}
    </span>`,
    iconSize: [36, 46],
    iconAnchor: [18, 44],
    popupAnchor: [0, -40]
  });
}
function waterwayMarkerPopup(w, catches) {
  const mapped = w.source === "Vicmap Hydro";
  const species = w.species.length
    ? `Suggested species: ${w.species.slice(0, 6).map(escapeHTML).join(", ")}${w.species.length > 6 ? ` +${w.species.length - 6} more` : ""}`
    : "No species suggestions are supplied for this waterbody.";
  let html = `<strong>${escapeHTML(w.name)}</strong><br>${escapeHTML(w.region)}<br><em>${species}</em>`;
  if (catches) {
    const top = Object.entries(catches.sp).sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([name, amount]) => `${escapeHTML(name)} (${amount})`).join(", ");
    html += `<br><b>${catches.n} catch${catches.n > 1 ? "es" : ""} logged:</b> ${top}`;
  }
  if (mapped) html += "<br><small>Vicmap Hydro feature · approximate centre; access not confirmed</small>";
  return html;
}
function initMap() {
  const el = $("#map"); if (!el) return;
  if (!window.L || !L.esri) {
    el.innerHTML = `<div class="empty-state"><strong>THE ESRI MAP COULD NOT LOAD.</strong><p>Check your connection and refresh the page. <a class="text-link" href="https://www.google.com/maps/search/fishing+Victoria+Australia/" target="_blank" rel="noopener noreferrer">OPEN GOOGLE MAPS ↗</a></p></div>`;
    return;
  }
  const ESRI = "https://services.arcgisonline.com/ArcGIS/rest/services/";
  const map = L.map("map", { scrollWheelZoom: false, minZoom: 6, maxBounds: [[-40.6, 139.6], [-33, 151.4]] }).setView([-37.1, 145.2], 7);
  const tile = (path, credit) => L.esri.tiledMapLayer({ url: ESRI + path + "/MapServer", maxZoom: 19, attribution: credit });
  const topo = tile("World_Topo_Map", "Tiles © Esri");
  const bases = {
    "Topographic (Esri)": topo,
    "Satellite (Esri)": tile("World_Imagery", "Imagery © Esri"),
    "Streets (Esri)": tile("World_Street_Map", "Tiles © Esri"),
    "Ocean (Esri)": L.layerGroup([tile("Ocean/World_Ocean_Base", "Tiles © Esri"), tile("Ocean/World_Ocean_Reference", "Tiles © Esri")])
  };
  topo.on("tileload", () => { state.tilesLoaded = true; });
  topo.addTo(map);
  const layerControl = L.control.layers(bases, {}, { position: "topright" }).addTo(map);
  addVicmapHydro(map, layerControl);                           // official Vicmap Hydro waterways, also from Esri's ArcGIS services
  state.map = map; state.markers = new Map();
  addWaterwayMarkers(state.waterways);
  map.on("focus", () => map.scrollWheelZoom.enable());
  map.on("blur", () => map.scrollWheelZoom.disable());
  setTimeout(() => map.invalidateSize(), 400);
  setTimeout(() => { if (!state.tilesLoaded) toast("The Esri map tiles didn't load. Check your connection or network settings."); }, 9000);
}
function updateMap(place) {
  const l = $("#mapLocationLabel"); if (l) l.textContent = (place + ", Victoria, Australia").toUpperCase();
  const e = $("#mapExternalLink"); if (e) e.href = mapsURL(place);
  const m = state.markers?.get(place);
  if (m && state.map) { state.map.flyTo(m.getLatLng(), 10, { duration: 1 }); m.openPopup(); }
}
function emphasizeWaterwayMarker(selected) {
  if (!state.markers) return;
  state.markers.forEach((marker, name) => {
    const w = state.waterways.find(item => item.name === name);
    if (!w) return;
    const active = selected?.name === name;
    const catches = state.mapCatchCounts.get(name.toLocaleLowerCase());
    marker.setIcon(waterwayPinIcon(w.type, active, catches?.n || 0));
    marker.setZIndexOffset(active ? 1000 : catches ? 100 : 0);
  });
}
function addWaterwayMarkers(waterways) {
  if (!state.map || !state.markers) return;
  waterways.forEach(w => {
    const c = w.coords || COORDS[w.name];
    if (!c || state.markers.has(w.name)) return;
    const catches = state.mapCatchCounts.get(w.name.toLocaleLowerCase());
    const active = state.selected?.name === w.name;
    const mk = L.marker(c, {
      icon: waterwayPinIcon(w.type, active, catches?.n || 0),
      title: w.name,
      alt: `${w.type} waterway: ${w.name}`,
      riseOnHover: true,
      zIndexOffset: active ? 1000 : catches ? 100 : 0
    }).addTo(state.map);
    mk.bindPopup(waterwayMarkerPopup(w, catches));
    if (mk.bindTooltip) mk.bindTooltip(w.name);
    mk.on("click", () => selectWaterway(w));
    state.markers.set(w.name, mk);
  });
}
function hydroRegion(lat, lon) {
  if (lat > -36.4) return lon > 145 ? "North-east Victoria" : "North-west Victoria";
  if (lat > -37.25) return lon > 146 ? "Gippsland" : lon < 143.5 ? "Western Victoria" : "Central Victoria";
  if (lon > 146) return "Gippsland";
  if (lon < 143.5) return "South-west Victoria";
  if (lon > 145.7) return "East Gippsland";
  return "Central Victoria";
}
async function loadHydroWaterways() {
  state.waterways = state.waterways.filter(w => !w.premium).slice(0, FREE_WATERWAY_LIMIT);
  const freeSlots = Math.max(0, FREE_WATERWAY_LIMIT - state.waterways.length);
  if (!freeSlots) return;
  const url = "https://services-ap1.arcgis.com/P744lA0wf4LlBZ84/ArcGIS/rest/services/Vicmap_Hydro/FeatureServer/1/query";
  const where = "feature_type_code = 'reservoir' AND name IS NOT NULL AND name <> ''";
  const params = new URLSearchParams({
    where, outFields: "OBJECTID,name,feature_type_code", returnGeometry: "false",
    returnCentroid: "true", outSR: "4326", resultRecordCount: "200",
    orderByFields: "OBJECTID ASC", f: "json"
  });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  let data;
  try {
    const response = await fetch(`${url}?${params}`, { signal: controller.signal });
    if (!response.ok) throw new Error(`Vicmap Hydro returned HTTP ${response.status}`);
    data = await response.json();
  } catch (error) {
    console.error("[VicFish] Could not load the Vicmap waterbody catalogue:", error);
    toast("Vicmap waterbody search is unavailable. Showing the curated waterways instead.");
    return;
  } finally {
    clearTimeout(timeout);
  }
  if (!Array.isArray(data.features)) {
    console.error("[VicFish] Vicmap Hydro response did not contain water features.", data.error || data);
    toast("Vicmap waterbody search returned no usable data.");
    return;
  }
  const known = new Set(state.waterways.map(w => w.name.trim().toLocaleLowerCase()));
  const additions = [];
  for (const feature of data.features) {
    const name = String(feature.attributes?.name || "").trim();
    const center = feature.centroid;
    const objectId = Number(feature.attributes?.OBJECTID);
    if (!name || known.has(name.toLocaleLowerCase()) ||
        !Number.isFinite(center?.x) || !Number.isFinite(center?.y) ||
        !Number.isInteger(objectId) || objectId <= 0 ||
        center.y < -41.2 || center.y > -33 || center.x < 140 || center.x > 150.6) continue;
    known.add(name.toLocaleLowerCase());
    additions.push({
      id: 1000000 + objectId,
      name, type: "lake", displayType: "reservoir", region: hydroRegion(center.y, center.x),
      species: [],
      coords: [center.y, center.x], source: "Vicmap Hydro"
    });
    if (additions.length >= freeSlots) break;
  }
  if (additions.length < freeSlots) {
    console.warn(`[VicFish] Vicmap Hydro returned only ${additions.length} of ${freeSlots} waterways needed to fill the free catalogue.`);
  }
  state.waterways.push(...additions);
  $("#waterwayCount").textContent = state.waterways.length;
  renderWaterways();
  addWaterwayMarkers(additions);
  console.info(`[VicFish] Loaded ${additions.length} additional named waterbodies from Vicmap Hydro.`);
}

/* ---------- SPECIES AND BAIT PHOTOS ---------- */
const PHOTO_OVERRIDES = {};
const CACHE_KEY = "vicfish_photo_cache_v13";
const ALT_SCI = { "Australian Bass": ["Percalates novemaculeatus", "Macquaria novemaculeata"], "Estuary Perch": ["Macquaria colonorum"] };
const ALT_NAMES = { "Snapper": ["Australasian snapper"], "Tailor": ["Bluefish"], "Flathead": ["Flathead (fish)"] };
const FISHY = /\b(fish|species|perch|shark|eel|squid|trout|carp|bream|cod|mullet|salmon|kingfish|snapper|whiting|flathead|garfish|bass|jacket)\b/i;
const FM_API = "https://fishingmad.com.au/wp-json/wp/v2/";
let photoCache = {};
try { photoCache = JSON.parse(localStorage.getItem(CACHE_KEY)) || {}; } catch { photoCache = {}; }
const saveCache = () => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(photoCache)); } catch { /* full */ } };
state.credits = new Map(); state.markers = null; state.map = null;
Object.entries(photoCache).forEach(([k, v]) => { if (v?.url) { state.photos.set(k, v.url); state.credits.set(k, { page: v.page, src: v.src }); } });

const queue = []; let active = 0; const inflight = new Map();
function limited(fn) { return new Promise((res, rej) => { queue.push({ fn, res, rej }); pump(); }); }
function pump() {
  while (active < 4 && queue.length) {
    const { fn, res, rej } = queue.shift(); active++;
    fn().then(res, rej).finally(() => { active--; pump(); });
  }
}
async function getJSON(url) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000);
  try { const r = await fetch(url, { signal: ctl.signal }); return r.ok ? await r.json() : null; }
  catch { return null; } finally { clearTimeout(t); }
}
/* the key fix: only accept an image address that really loads */
function canLoad(url, ms = 9000) {
  return new Promise(res => {
    if (!url) return res(false);
    const img = new Image(), t = setTimeout(() => { img.src = ""; res(false); }, ms);
    img.onload = () => { clearTimeout(t); res(true); };
    img.onerror = () => { clearTimeout(t); res(false); };
    img.src = url;
  });
}
async function firstWorking(list) {
  for (const c of list) if (c?.url && await canLoad(c.url)) return c;
  return null;
}
async function wikiThumb(title, width = 640, fishOnly = true) {
  const d = await getJSON("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(title.replace(/ /g, "_")));
  if (!d || d.type !== "standard" || !d.thumbnail?.source) return null;
  if (fishOnly && !FISHY.test((d.description || "") + " " + (d.extract || "").slice(0, 300))) return null;
  const o = d.originalimage;
  if (o?.source && /\.svg$/i.test(o.source)) return null;
  const thumb = d.thumbnail.source;
  const url = o?.width && o.width > width ? thumb.replace(/\/\d+px-/, `/${width}px-`) : (o?.source || thumb);
  return { url, thumb, page: d.content_urls?.desktop?.page || null, ow: o?.width || 0, oh: o?.height || 0, desc: d.extract || "" };
}
const BAD_TITLE = /\b(tree|trees|forest|map|logo|flag|stamp|painting|building|church|house|road|street|portrait|cemetery|station|lake lure)\b/i;
const FISH_CTX = /fishing|angling|angler|lure|tackle|bait|sinker|\brigs?\b/i;
/* "must" = words that prove the photo really shows that item, so random pictures are rejected */
async function commonsSearch(q, width = 640, must = null, titleOnly = false, needCtx = true) {
  const d = await getJSON("https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=20&gsrsearch=" +
    encodeURIComponent(q + " filetype:bitmap") + "&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=" + width);
  const tokens = q.toLowerCase().split(/\s+/).filter(t => t.length > 2), found = [];
  for (const p of Object.values(d?.query?.pages || {})) {
    const ii = p.imageinfo?.[0];
    if (!ii || !/^image\/(jpeg|png)$/.test(ii.mime) || ii.width < 400 || BAD_TITLE.test(p.title)) continue;
    const meta = ii.extmetadata || {};
    const text = (p.title + " " + (meta.ImageDescription?.value || "") + " " + (meta.Categories?.value || "")).toLowerCase();
    const score = tokens.filter(t => p.title.toLowerCase().includes(t)).length;
    if (must ? !(must.test(titleOnly ? p.title : text) && (titleOnly || !needCtx || FISH_CTX.test(text))) : score < 1) continue;
    found.push({ score: score + (must && must.test(p.title) ? 3 : 0), index: p.index, url: ii.thumburl || ii.url, page: ii.descriptionurl });
  }
  return found.sort((x, y) => y.score - x.score || x.index - y.index).slice(0, 3);
}
async function fishingMadImage(query) {
  const hits = await getJSON(FM_API + "search?per_page=8&search=" + encodeURIComponent(query));
  if (!Array.isArray(hits)) return null;
  const tokens = query.toLowerCase().split(/\s+/).filter(t => t.length > 3);
  for (const hit of hits.slice(0, 5)) {
    const title = String(hit.title || "").toLowerCase();
    if (tokens.length && !tokens.every(t => title.includes(t))) continue;
    const self = hit._links?.self?.[0]?.href; if (!self) continue;
    const o = await getJSON(self + (self.includes("?") ? "&" : "?") + "_embed=1");
    const m = o?._embedded?.["wp:featuredmedia"]?.[0], sz = m?.media_details?.sizes;
    const url = sz?.large?.source_url || sz?.medium_large?.source_url || m?.source_url;
    if (url && await canLoad(url)) return { url, page: hit.url || o.link, src: "FishingMad" };
  }
  return null;
}
/* ----- species photos: iNaturalist first (as in your original), other sources only as back-up ----- */
const PREFER_WIKI = { "Gummy Shark": ["Gummy shark"], "Australian Grayling": ["Australian grayling"] };
async function speciesCands(f) {
  const c = [], sci = [f.sci, ...(ALT_SCI[f.name] || [])];
  for (const t of PREFER_WIKI[f.name] || []) {
    const w = await wikiThumb(t, 640, false);
    if (w) c.push({ url: w.thumb, page: w.page, src: "Wikipedia" }, { url: w.url, page: w.page, src: "Wikipedia" });
  }
  for (const q of sci) {
    const d = await getJSON("https://api.inaturalist.org/v1/taxa?q=" + encodeURIComponent(q) + "&rank=species&per_page=5");
    const rs = d?.results || [];
    const m = rs.find(t => t.name?.toLowerCase() === q.toLowerCase()) || rs[0];
    const p = m?.default_photo; if (!p) continue;
    [p.medium_url, p.url, p.square_url].filter(Boolean).forEach(u => c.push({ url: u, page: "https://www.inaturalist.org/taxa/" + m.id, src: "iNaturalist" }));
    break;
  }
  return c;
}
async function extraCands(f) {
  const c = [], sci = [f.sci, ...(ALT_SCI[f.name] || [])];
  for (const t of [f.name.charAt(0) + f.name.slice(1).toLowerCase(), ...sci, f.name, ...(ALT_NAMES[f.name] || [])]) {
    const w = await wikiThumb(t); if (!w) continue;
    c.push({ url: w.thumb, page: w.page, src: "Wikipedia" }, { url: w.url, page: w.page, src: "Wikipedia" }); break;
  }
  for (const q of [f.sci, f.name + " fish"]) (await commonsSearch(q)).forEach(x => c.push({ ...x, src: "Wikimedia Commons" }));
  const fm = await fishingMadImage(f.name); if (fm) c.push(fm);
  return c;
}
function getCands(f) {
  const key = f.name;
  if (photoCache[key]?.url) return Promise.resolve([photoCache[key]]);
  const ov = PHOTO_OVERRIDES[slug(key)];
  if (ov) return Promise.resolve([{ url: ov, page: null, src: "VicFish" }]);
  if (inflight.has(key)) return inflight.get(key);
  const p = limited(() => speciesCands(f)); inflight.set(key, p); return p;
}
/* shows the first address that really loads; if one fails it tries the next, then asks for more */
function tryShow(img, list, onUse, more) {
  if (!img) return;
  const next = async () => {
    const c = list.shift();
    if (!c) {
      if (more) { const m = await more(); more = null; if (m?.length) { list.push(...m); return next(); } }
      img.hidden = true; return;
    }
    img.hidden = false; img.style.opacity = "0";
    img.onload = () => { img.style.opacity = "1"; img.parentElement?.classList.add("has-photo"); onUse?.(c); };
    img.onerror = next;
    img.src = c.url;
  };
  next();
}
function applySpeciesPhotos() {
  $$(".species-card").forEach(async card => {
    const f = getSpecies(card.dataset.species); if (!f) return;
    const list = [...await getCands(f)];
    tryShow($("img", card), list, c => {
      state.photos.set(f.name, c.url); state.credits.set(f.name, { page: c.page, src: c.src });
      photoCache[f.name] = c; saveCache(); state.photoOk = (state.photoOk || 0) + 1;
    }, () => extraCands(f));
  });
  if (!state.reportSet) { state.reportSet = true; setTimeout(photoReport, 25000); }
}
function creditTo(card, c) {
  const a = $(".photo-credit", card);
  if (a) { a.textContent = "PHOTO · " + (c.credit || c.src.toUpperCase()) + " ↗"; if (c.page) a.href = c.page; a.hidden = false; }
  if (c.src === "FishingMad" && c.page) { const g = $(".guide-link", card); if (g) g.href = c.page; }
}
/* ----- bait guide ----- */
const B = (name, targets, tip, wiki, q) => ({ name, targets, tip, wiki, q });
const BAITS = [
  B("Yabbies", "Murray Cod, Golden Perch, Silver Perch", "Hook through the tail. A classic freshwater bait; check local rules on collecting and using them.", "Yabby", "yabby Cherax destructor"),
  B("Worms", "Redfin, Trout, Bream, Perch", "Thread a few onto the hook so they wriggle. Works in lakes, rivers and estuaries.", "Earthworm", "earthworm fishing bait"),
  B("Prawns", "Flathead, Bream, Whiting, Snapper", "Peel for whiting and bream, use whole or halved for flathead.", "Prawn", "prawn bait fishing"),
  B("Pilchards", "Snapper, Australian Salmon, Gummy Shark, Tailor", "Fresh or well-frozen; hook through the head or use a snelled rig for whole baits.", "Sardinops", "pilchard sardine bait"),
  B("Squid", "Snapper, Gummy Shark, Mulloway, Whiting", "Strips for whiting and snapper, heads and whole squid for bigger fish. Tough and long-lasting on the hook.", "", "squid"),
  B("Bread", "Carp, Mullet, Garfish", "Mould around a small hook or use as burley with a float rig.", "Bread", "white bread loaf"),
  B("Sweet corn", "Common Carp", "A simple carp bait, often used with a feeder rig.", "Sweet corn", "sweet corn kernels"),
  B("Bardi grubs", "Murray Cod, Golden Perch", "Hook through the body and let it sit near snags. Check bait rules for your waterway.", "Witchetty grub", "witchetty grub"),
  B("Crab", "Black Bream, Snapper", "Cut into pieces or use a small whole crab near rock walls and structure.", "Crab", "crab bait fishing")
];
/* squid: whole raw squid only, never cooked dishes */
const BAIT_MUST = { Squid: /^(?!.*(fried|cooked|salad|dish|\brings?\b|sushi|restaurant|soup|grill|bbq|stall|food)).*(squid|calamari)/is };
const BAIT_Q2 = { Squid: ["raw squid", "fresh squid tube", "squid tentacles"] };
const BAIT_INAT = { Squid: ["Sepioteuthis australis", "Nototodarus gouldi"] };   // Southern calamari + Gould's squid: the squid Victorian anglers actually use
const BAIT_PHOTO_OVERRIDES = {
  Bread: {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/Two_slices_of_Kingsmill_bread.jpg/960px-Two_slices_of_Kingsmill_bread.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Two_slices_of_Kingsmill_bread.jpg",
    src: "Wikimedia Commons",
    credit: "Mx. Granger · CC0",
    alt: "Two slices of sandwich bread, one white and one wholemeal, on a plate"
  },
  "Sweet corn": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fe/HK_food_yellow_%E7%8E%89%E7%B1%B3%E7%B2%92_cooked_Maize_kernel_June_2019_SSG_02.jpg/960px-HK_food_yellow_%E7%8E%89%E7%B1%米%E7%B2%92_cooked_Maize_kernel_June_2019_SSG_02.jpg",
    page: "https://commons.wikimedia.org/wiki/File:HK_food_yellow_%E7%8E%89%E7%B1%米%E7%B2%92_cooked_Maize_kernel_June_2019_SSG_02.jpg",
    src: "Wikimedia Commons",
    credit: "BNALEC83 · CC BY-SA 4.0",
    alt: "Cooked sweet corn kernels in a bowl, a common carp bait"
  }
};
BAIT_PHOTO_OVERRIDES["Sweet corn"] = {
  url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9a/Corn_kernels_ready_to_be_frozen.jpg/960px-Corn_kernels_ready_to_be_frozen.jpg",
  page: "https://commons.wikimedia.org/wiki/File:Corn_kernels_ready_to_be_frozen.jpg",
  src: "Wikimedia Commons",
  credit: "Nutrition, Food Safety & Health · CC0",
  alt: "Fresh sweet corn pieces with visible kernels, a common carp bait"
};
async function baitCands(b) {
  if (BAIT_PHOTO_OVERRIDES[b.name]) return [BAIT_PHOTO_OVERRIDES[b.name]];
  const key = "bait:" + b.name;
  if (photoCache[key]?.url) return [photoCache[key]];
  const ov = PHOTO_OVERRIDES["bait:" + slug(b.name)]; if (ov) return [{ url: ov, page: null, src: "VicFish" }];
  return limited(async () => {
    const c = [], w = b.wiki ? await wikiThumb(b.wiki, 640, false) : null;
    for (const n of BAIT_INAT[b.name] || []) {
      const d = await getJSON("https://api.inaturalist.org/v1/taxa?q=" + encodeURIComponent(n) + "&rank=species&per_page=5");
      const m = (d?.results || []).find(t => t.name?.toLowerCase() === n.toLowerCase()) || d?.results?.[0], p = m?.default_photo;
      if (p) [p.medium_url, p.url].filter(Boolean).forEach(u => c.push({ url: u, page: "https://www.inaturalist.org/taxa/" + m.id, src: "iNaturalist" }));
    }
    if (w) c.push({ url: w.thumb, page: w.page, src: "Wikipedia" }, { url: w.url, page: w.page, src: "Wikipedia" });
    const must = BAIT_MUST[b.name];
    for (const q of [b.q, ...(BAIT_Q2[b.name] || [])]) (await commonsSearch(q, 640, must, false, !must)).forEach(x => c.push({ ...x, src: "Wikimedia Commons" }));
    return c;
  });
}
function renderBaits() {
  const g = $("#baitGrid"); if (!g) return;
  g.innerHTML = BAITS.map(b => `<article class="rig-card bait-card" data-bait="${escapeHTML(b.name)}">
    <div class="rig-image"><span class="fish-glyph">🎣</span><img class="rig-photo" alt="${escapeHTML(BAIT_PHOTO_OVERRIDES[b.name]?.alt || b.name)}" hidden><a class="photo-credit" hidden target="_blank" rel="noopener noreferrer">PHOTO ↗</a><span class="rig-image-label">BAIT</span></div>
    <div class="rig-card-content"><h3>${escapeHTML(b.name)}</h3><p>${escapeHTML(b.tip)}</p><p><strong class="rig-target-label">GOOD FOR:</strong> ${escapeHTML(b.targets)}</p></div></article>`).join("");
  $$(".bait-card", g).forEach(async card => {
    const b = BAITS.find(x => x.name === card.dataset.bait);
    tryShow($("img.rig-photo", card), [...await baitCands(b)], c => { photoCache["bait:" + b.name] = c; saveCache(); creditTo(card, c); });
  });
}
function photoReport() {
  const ok = state.photoOk || 0; console.info("[VicFish] photos shown:", ok);
  if (ok) return;
  toast("Photos can't be reached. Press F12 and open the Console for details.");
  [["iNaturalist", "https://api.inaturalist.org/v1/taxa?q=snapper"], ["Wikipedia", "https://en.wikipedia.org/api/rest_v1/page/summary/Snapper"]]
    .forEach(([n, u]) => fetch(u).then(r => console.info(`[VicFish] ${n} reachable (${r.status})`)).catch(e => console.error(`[VicFish] ${n} NOT reachable:`, e.message)));
}
const HERO_IMAGE = "";   // optional: your own photo, e.g. "images/hero.jpg" (save the file in an "images" folder)
const HERO_KEY = "vicfish_hero_v11";
const HP = (label, cat, wiki, extra = []) => ({ label, cat, wiki, re: new RegExp((wiki || cat).split(" ")[wiki?.startsWith("Lake") ? 1 : 0].toLowerCase()), queries: [wiki || cat, ...extra] });
const HERO_PLACES = [
  HP("GOULBURN RIVER", "Goulburn River", "Goulburn River", ["Goulburn River Victoria sunset"]),
  HP("LAKE EILDON", "Lake Eildon", "Lake Eildon", ["Lake Eildon sunset"]),
  HP("LAKE NILLAHCOOTIE", "Lake Nillahcootie", "Lake Nillahcootie", ["Nillahcootie Mansfield lake"]),
  HP("MURRAY RIVER", "Murray River", "Murray River", ["Murray River Victoria sunset"]),
  HP("YARRA RIVER", "Yarra River", "Yarra River", ["Yarra River Victoria"]),
  HP("OVENS RIVER", "Ovens River", "Ovens River", []),
  HP("MITTA MITTA RIVER", "Mitta Mitta River", "Mitta Mitta River", []),
  HP("GIPPSLAND LAKES", "Gippsland Lakes", "Gippsland Lakes", ["Gippsland Lakes sunset"]),
  HP("LAKE EPPALOCK", "Lake Eppalock", "Lake Eppalock", []),
  HP("SNOWY RIVER", "Snowy River", "Snowy River", ["Snowy River Victoria"]),
  HP("GLENELG RIVER", "Glenelg River", "Glenelg River", []),
  HP("LAKE HUME", "Lake Hume", "Lake Hume", []),
  HP("KIEWA RIVER", "Kiewa River", "Kiewa River", []),
  HP("MALLACOOTA INLET", "Mallacoota Inlet", "Mallacoota Inlet", []),
  HP("BARWON RIVER", "Barwon River", "Barwon River", [])
];
const VERIFIED_HERO_SCENES = {
  "SNOWY RIVER": [{
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e3/McKillops_Bridge_and_the_Snowy_River.jpg/1280px-McKillops_Bridge_and_the_Snowy_River.jpg",
    page: "https://commons.wikimedia.org/wiki/File:McKillops_Bridge_and_the_Snowy_River.jpg",
    src: "Wikimedia Commons",
    credit: "Theatretwitt",
    license: "CC BY-SA 4.0",
    label: "SNOWY RIVER"
  }],
  "GIPPSLAND LAKES": [{
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Sunset_at_Gippsland_Lakes.jpg/1920px-Sunset_at_Gippsland_Lakes.jpg",
    page: "https://commons.wikimedia.org/wiki/File:Sunset_at_Gippsland_Lakes.jpg",
    src: "Wikimedia Commons",
    credit: "Lovethelakes",
    license: "CC BY-SA 4.0",
    label: "GIPPSLAND LAKES"
  }]
};
HERO_PLACES.forEach(place => {
  if (VERIFIED_HERO_SCENES[place.label]) place.photos = VERIFIED_HERO_SCENES[place.label];
});
const SCENIC = /sunset|sunrise|dawn|dusk|mist|fog|reflection|golden hour|morning light|evening light|panorama|calm|serene|landscape|scenic/i;
const HERO_BAD_TITLE = /\bmaps?\b|locator|diagram|chart|catchment|satellite|logo|stamp|poster|painting|drawing|sketch|bird|insect|animal|plant|flower|train|portrait|graffiti|\bsigns?\b|svg|crowd|truck|monument|plaque|church|hotel|pollution|algae|dry|drought|erosion/i;
const HERO_BAD_TEXT = /\bmaps?\b|locator|diagram|catchment|satellite|\.svg|aerial map|logo|painting|artwork|illustration|google art project|oil on canvas|watercolou?r|engraving|\bdry\b|drought|low water|water level/i;
const HERO_WATER = /\b(?:river|lake|lakes|inlet|reservoir|water|waterway|creek|estuary|dam|pondage|wetland|lagoon|waterfall|riverbank|shore|shoreline)\b/i;
function cleanHeroText(value) {
  return String(value || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/\s+/g, " ").toLowerCase();
}
function namesExactWaterway(text, place) {
  const phrase = (place.wiki || place.cat).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  return new RegExp(`(^|[^a-z])${phrase}(?=$|[^a-z])`, "i").test(cleanHeroText(text));
}
function parseHero(d, place, viaCategory) {
  const out = [];
  for (const p of Object.values(d?.query?.pages || {})) {
    const ii = p.imageinfo?.[0];
    if (!ii || ii.mime !== "image/jpeg" || ii.width < 1000 || ii.width / ii.height < 1.25 || ii.width / ii.height > 2.8) continue;
    const meta = ii.extmetadata || {};
    const titleDescription = p.title + " " + (meta.ImageDescription?.value || "");
    const text = titleDescription + " " + (meta.Categories?.value || "");
    if (BAD_TITLE.test(p.title) || HERO_BAD_TITLE.test(p.title) || HERO_BAD_TEXT.test(text)) continue;
    if (!HERO_WATER.test(titleDescription) || !namesExactWaterway(text, place)) continue;
    if (!viaCategory && !namesExactWaterway(titleDescription, place)) continue;
    const credit = String(meta.Artist?.value || meta.Credit?.value || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#0?39;/gi, "'").replace(/\s+/g, " ").trim();
    out.push({ url: ii.thumburl || ii.url, page: ii.descriptionurl, src: "Wikimedia Commons", credit, license: meta.LicenseShortName?.value || "", label: place.label,
      score: (SCENIC.test(text) ? 4 : 0) + (/sunset|sunrise|dawn|dusk/i.test(p.title) ? 2 : 0) + Math.min(ii.width, 5000) / 2500 });
  }
  return out;
}
const API = "https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=1600";
async function heroPlacePhotos(place) {
  if (place.photos) return place.photos;
  // 1) the place's own Wikimedia Commons category: files that are definitely of that waterway
  let out = parseHero(await getJSON(API + "&generator=categorymembers&gcmtype=file&gcmlimit=60&gcmtitle=" + encodeURIComponent("Category:" + place.cat)), place, true);
  // 2) searches, if the category is small or missing
  if (out.length < 4) for (const q of place.queries) {
    out = out.concat(parseHero(await getJSON(API + "&generator=search&gsrnamespace=6&gsrlimit=30&gsrsearch=" + encodeURIComponent(q + " filetype:bitmap filew:>=1000")), place, false));
    if (out.length >= 6) break;
  }
  out.sort((x, y) => y.score - x.score);
  const seen = new Set(); place.photos = out.filter(c => !seen.has(c.url) && seen.add(c.url));
  return place.photos;
}
function showHeroArt() {
  const frame = $("#heroImage"); if (!frame) return;
  frame.style.backgroundImage = ""; frame.classList.remove("has-photo"); $(".hero-art", frame)?.classList.remove("off");
  $(".hero-image-credit", frame)?.remove(); const l = $("#heroLabel"); if (l) l.textContent = "VICTORIAN WATERWAYS";
}
function applyHero(c) {
  const frame = $("#heroImage"); if (!frame) return;
  frame.style.backgroundImage = `url("${c.url}")`; frame.classList.add("has-photo"); $(".hero-art", frame)?.classList.add("off");
  const l = $("#heroLabel"); if (l) l.textContent = c.label || "SCENIC VICTORIA";
  $(".hero-image-credit", frame)?.remove();
  if (c.page) {
    const credit = c.credit ? `PHOTO BY ${c.credit}${c.license ? ` · ${c.license}` : ""}` : `PHOTO · ${(c.src || "Wikimedia").toUpperCase()}`;
    frame.insertAdjacentHTML("beforeend", `<a class="hero-image-credit" href="${escapeHTML(c.page)}" target="_blank" rel="noopener noreferrer">${escapeHTML(credit)} ↗</a>`);
  }
}
state.heroPlace = -1; state.heroShown = new Set(); state.heroBusy = false;
/* each call moves on to the next waterway and shows a photo of it */
async function nextHero(initial) {
  if (HERO_IMAGE || state.heroBusy) return false;
  state.heroBusy = true; const btn = $("#heroShuffle"), label = $("#heroLabel"), before = label?.textContent;
  if (btn) btn.disabled = true;
  try {
    for (let round = 0; round < 2; round++) {
      for (let tries = 0; tries < HERO_PLACES.length; tries++) {
        state.heroPlace = (state.heroPlace + 1) % HERO_PLACES.length;
        const pl = HERO_PLACES[state.heroPlace];
        if (label && !initial) label.textContent = "LOADING " + pl.label + "…";
        for (const c of (await heroPlacePhotos(pl)).filter(x => !state.heroShown.has(x.url)).slice(0, 6)) {
          if (await canLoad(c.url)) { state.heroShown.add(c.url); applyHero(c); try { localStorage.setItem(HERO_KEY, JSON.stringify(c)); } catch { /* full */ } return true; }
        }
      }
      state.heroShown.clear();                                              // seen them all: start the loop again
    }
    if (label) label.textContent = before || "VICTORIAN WATERWAYS";
    toast("Couldn't load waterway photos. Check your connection, or save your own as images/hero.jpg.");
    return false;
  } finally { state.heroBusy = false; if (btn) btn.disabled = false; }
}
async function loadHero() {
  const frame = $("#heroImage"); if (!frame) return;
  $("#heroShuffle")?.addEventListener("click", () => nextHero(false));
  if (HERO_IMAGE && await canLoad(HERO_IMAGE)) return applyHero({ url: HERO_IMAGE, page: null });
  let cached = null; try { cached = JSON.parse(localStorage.getItem(HERO_KEY)); } catch { /* none */ }
  if (cached?.url && await canLoad(cached.url)) { state.heroShown.add(cached.url); return applyHero(cached); }
  await nextHero(true);                                                      // the drawn scene shows while this loads
}

/* ---------- INIT ---------- */
document.addEventListener("DOMContentLoaded", init);
async function init() {
  state.species = SPECIES; state.waterways = WATERWAYS.slice(0, FREE_WATERWAY_LIMIT); state.rigs = RIGS;
  loadLocalCatches();
  initSupabase();
  setupNav(); setupModals(); setupSearch(); setupFilters(); setupCatchForm(); setupAuthForm(); setupPhoto(); setupCommunitySearch(); setupSocial(); setupForum(); setupNearMe(); setupMapSwitch(); setupPremium();
  $("#speciesCount").textContent = SPECIES.length;
  $("#waterwayCount").textContent = WATERWAYS.length;
  renderSpecies(); renderWaterways(); renderRigs(); renderBaits(); renderSpeciesOptions(); renderCatches(); setToday();
  setupPaddleGuideIllustration();
  initMap();
  state.waterwaysReady = loadHydroWaterways();
  loadHero();
  await restoreSession();
  loadMapCatches();
  loadForum();
}

/* ---------- SUPABASE ---------- */
function initSupabase() {
  if (!window.supabase?.createClient) { console.error("Supabase library did not load."); return; }
  try { state.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY); }
  catch (e) { console.error("Supabase setup failed:", e); }
}
async function signPaths(paths) {
  const map = new Map(); const clean = [...new Set(paths.filter(Boolean))];
  if (!state.sb || !clean.length) return map;
  const { data } = await state.sb.storage.from(BUCKET).createSignedUrls(clean, 3600);
  (data || []).forEach(d => { if (d.signedUrl) map.set(d.path, d.signedUrl); });
  return map;
}
async function afterLogin() {
  await loadProfile(); await loadMyCatches(); await loadFeed(); updateAuthUI(); loadMapCatches(); loadForum();
  await refreshPremiumAccess();
}
async function restoreSession() {
  if (!state.sb) { updateAuthUI(); loadFeed(); return; }
  try {
    const { data } = await state.sb.auth.getSession();
    state.user = data.session?.user || null;
    state.sb.auth.onAuthStateChange((_e, session) => {
      state.user = session?.user || null;
      setTimeout(async () => {          // never await Supabase calls inside this callback
        if (state.user) await afterLogin();
        else {
          state.profile = null; state.catches = loadLocalCatches(); renderCatches();
          clearPremiumCatalogue(); setPremiumStatus(""); updateAuthUI(); updatePremiumUI();
        }
      }, 0);
    });
    if (state.user) await afterLogin(); else { updateAuthUI(); loadFeed(); updatePremiumUI(); }
  } catch (e) { console.error("Session restore failed:", e); updateAuthUI(); }
}
async function loadProfile() {
  const { data } = await state.sb.from("profiles").select("*").eq("id", state.user.id).maybeSingle();
  state.profile = data || { username: state.user.user_metadata?.username || "Angler" };
}
async function loadMyCatches() {
  const { data, error } = await state.sb.from("catches").select("*")
    .eq("user_id", state.user.id).order("created_at", { ascending: false }).limit(200);
  if (error) { console.error("Catch loading:", error.message); toast("Could not load your catches."); return; }
  const urls = await signPaths((data || []).map(r => r.photo_path));
  state.catches = (data || []).map(r => ({
    id: r.id, species: r.species, length: r.length_cm, location: r.waterway,
    date: r.catch_date, notes: r.notes, vis: r.visibility, photo: urls.get(r.photo_path) || null,
    path: r.photo_path, cloud: true
  }));
  renderCatches();
}
async function loadFeed() {
  const feed = $("#communityFeed"); if (!feed || !state.sb) return;
  const { data, error } = await state.sb.from("catches")
    .select("id,species,length_cm,waterway,catch_date,photo_path")
    .eq("visibility", "public").not("photo_path", "is", null).order("created_at", { ascending: false }).limit(30);
  if (error || !data?.length) return;
  const urls = await signPaths(data.map(r => r.photo_path));
  const { data: lk } = await state.sb.from("likes").select("catch_id,user_id").in("catch_id", data.map(r => r.id));
  const count = new Map(), mine = new Set();
  (lk || []).forEach(l => { count.set(l.catch_id, (count.get(l.catch_id) || 0) + 1); if (l.user_id === state.user?.id) mine.add(l.catch_id); });
  feed.innerHTML = data.map(r => `
    <article class="community-card">
      <div class="community-card-image">${urls.get(r.photo_path) ? `<img src="${escapeHTML(urls.get(r.photo_path))}" alt="${escapeHTML(r.species)}">` : ""}</div>
      <div class="community-card-content"><h3>${escapeHTML(r.species)}</h3><p>${escapeHTML(r.waterway || "Victoria")}</p>
      <div class="community-card-footer"><span>${r.length_cm ? escapeHTML(r.length_cm) + " CM" : "—"} · ${fmtDate(r.catch_date)}</span>
        <button class="like-btn ${mine.has(r.id) ? "liked" : ""}" data-like="${r.id}" aria-label="Like">♥ <span>${count.get(r.id) || 0}</span></button></div></div>
    </article>`).join("");
}
async function uploadPhoto(file) {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const path = `${state.user.id}/${crypto.randomUUID()}.${/^[a-z0-9]+$/.test(ext) ? ext : "jpg"}`;
  const { error } = await state.sb.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

/* ---------- AUTH UI ---------- */
function setupAuthForm() {
  $("#loginTab")?.addEventListener("click", () => setAuthMode("login"));
  $("#signupTab")?.addEventListener("click", () => setAuthMode("signup"));
  $("#authForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const email = $("#authEmail").value.trim(), password = $("#authPassword").value, username = $("#authUsername").value.trim();
    const msg = $("#authMessage"), btn = $("#authSubmitButton");
    if (!state.sb) return say(msg, "Cloud accounts are unavailable (Supabase did not load).", true);
    if (state.mode === "signup" && !/^[A-Za-z0-9_]{3,20}$/.test(username))
      return say(msg, "Username: 3–20 letters, numbers or underscores.", true);
    btn.disabled = true; btn.textContent = "PLEASE WAIT...";
    try {
      if (state.mode === "signup") {
        const { data, error } = await state.sb.auth.signUp({ email, password, options: { data: { username, display_name: username } } });
        if (error) throw error;
        if (!data.session) say(msg, "Account created. Check your email to confirm, then log in.");
        else { toast("Welcome to VicFish!"); closeModals(); }
      } else {
        const { error } = await state.sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast("Welcome back!"); closeModals();
      }
    } catch (err) { say(msg, err.message || "Authentication failed.", true); }
    finally { btn.disabled = false; btn.textContent = state.mode === "login" ? "LOG IN ↗" : "CREATE ACCOUNT ↗"; }
  });
}
function setAuthMode(mode) {
  state.mode = mode; const su = mode === "signup";
  $("#loginTab").classList.toggle("active", !su); $("#signupTab").classList.toggle("active", su);
  $("#usernameGroup").hidden = !su;
  $("#authTitle").innerHTML = su ? "JOIN <span>VICFISH.</span>" : "WELCOME <span>BACK.</span>";
  $("#authSubtitle").textContent = su ? "Create your angler profile and start logging catches." : "Log in to access your fishing journal and profile.";
  $("#authSubmitButton").textContent = su ? "CREATE ACCOUNT ↗" : "LOG IN ↗";
  $("#authPassword").autocomplete = su ? "new-password" : "current-password";
  say($("#authMessage"), "");
}
function updateAuthUI() {
  $("#openLogin").textContent = state.user ? "My profile" : "Log in";
  $("#openSignup").textContent = state.user ? "PROFILE ↗" : "Join VicFish ↗";
  const ff = $("#forumForm"), fl = $("#forumLogin");
  if (ff) ff.hidden = !state.user;
  if (fl) fl.hidden = !!state.user;
  updatePremiumUI();
}
function setPremiumStatus(text, status = "") {
  state.premiumStatusText = text;
  state.premiumStatusState = status;
  const el = $("#premiumStatus");
  if (el) {
    el.textContent = text;
    el.dataset.state = status;
  }
}
function updatePremiumUI() {
  const checkout = $("#premiumCheckoutButton");
  const refresh = $("#refreshPremiumAccess");
  const manage = $("#managePremiumButton");
  const status = $("#premiumStatus");
  if (checkout) checkout.hidden = state.premiumActive;
  if (refresh) refresh.hidden = !state.user;
  if (manage) manage.hidden = !state.user || !state.premiumCanManage;
  if (!status) return;

  if (state.premiumStatusText) {
    status.textContent = state.premiumStatusText;
    status.dataset.state = state.premiumStatusState;
  } else if (!state.user) {
    status.textContent = "AU$9.99/month plan. Checkout requires the deployed Supabase and Stripe setup.";
    status.dataset.state = "";
  } else if (state.premiumActive) {
    status.textContent = "Premium is active on this account.";
    status.dataset.state = "active";
  } else {
    status.textContent = "No active Premium subscription found.";
    status.dataset.state = "";
  }
}
function clearPremiumCatalogue() {
  const removedNames = new Set(state.waterways.filter(w => w.premium).map(w => w.name));
  state.waterways = state.waterways.filter(w => !w.premium).slice(0, FREE_WATERWAY_LIMIT);
  state.species = state.species.filter(f => !f.premium);
  removedNames.forEach(name => {
    state.markers?.get(name)?.remove();
    state.markers?.delete(name);
  });
  if (state.selected?.premium) {
    state.selected = null;
    const detail = $("#waterwayDetailContent");
    if (detail) detail.innerHTML = `<div class="empty-state"><strong>SELECT A WATERWAY.</strong><p>Choose a location to open its field guide.</p></div>`;
  }
  const speciesCount = $("#speciesCount"), waterwayCount = $("#waterwayCount");
  if (speciesCount) speciesCount.textContent = state.species.length;
  if (waterwayCount) waterwayCount.textContent = state.waterways.length;
  state.premiumActive = false;
  state.premiumCanManage = false;
  state.premiumUserId = null;
  state.premiumRefreshAt = 0;
  state.premiumExpiresAt = 0;
  clearTimeout(state.premiumExpiryTimer);
  state.premiumExpiryTimer = null;
  renderSpecies();
  renderSpeciesOptions();
  renderWaterways();
}
function schedulePremiumExpiry() {
  clearTimeout(state.premiumExpiryTimer);
  if (!state.premiumActive || !Number.isFinite(state.premiumExpiresAt)) return;
  const remaining = state.premiumExpiresAt - Date.now();
  const delay = Math.max(0, Math.min(remaining + 1000, 2147483647));
  state.premiumExpiryTimer = setTimeout(() => {
    if (Date.now() < state.premiumExpiresAt) schedulePremiumExpiry();
    else refreshPremiumAccess(true);
  }, delay);
}
async function refreshPremiumAccess(force = false) {
  if (!state.user || !state.sb) {
    clearPremiumCatalogue();
    updatePremiumUI();
    return;
  }
  if (state.premiumLoading) return;
  const premiumReturn = new URLSearchParams(location.search).get("premium");
  const isCheckoutReturn = premiumReturn === "success";
  if (!force && !premiumReturn && state.premiumUserId === state.user.id &&
      Date.now() - state.premiumRefreshAt < 5 * 60 * 1000) return;

  state.premiumLoading = true;
  const refreshButton = $("#refreshPremiumAccess");
  if (refreshButton) refreshButton.disabled = true;
  setPremiumStatus("Checking your Premium subscription…");
  try {
    if (state.waterwaysReady) await state.waterwaysReady;
    const { data, error } = await state.sb.functions.invoke("get-premium-catalogue", { body: {} });
    if (error) throw error;
    if (!data || typeof data.active !== "boolean") throw new Error("The Premium service returned an invalid response.");

    if (!data.active) {
      clearPremiumCatalogue();
      state.premiumCanManage = Boolean(data.canManage);
      state.premiumUserId = state.user.id;
      state.premiumRefreshAt = Date.now();
      const message = isCheckoutReturn
        ? "Payment received. Waiting for Stripe to confirm your subscription; refresh access in a moment."
        : "No active Premium subscription found on this account.";
      setPremiumStatus(message);
      updatePremiumUI();
      if (premiumReturn) {
        const url = new URL(location.href);
        url.searchParams.delete("premium");
        history.replaceState(null, "", url);
      }
      return;
    }

    clearPremiumCatalogue();
    const premiumSpecies = Array.isArray(data.species) ? data.species : [];
    const knownNames = new Set(state.waterways.map(w => w.name.trim().toLocaleLowerCase()));
    const premiumWaterways = [];
    for (const w of Array.isArray(data.waterways) ? data.waterways : []) {
      if (!w || typeof w.name !== "string") continue;
      const name = w.name.trim(), key = name.toLocaleLowerCase();
      const coords = Array.isArray(w.coords) ? w.coords.map(Number) : [];
      if (!name || knownNames.has(key) || coords.length < 2 ||
          !Number.isFinite(coords[0]) || !Number.isFinite(coords[1])) continue;
      knownNames.add(key);
      premiumWaterways.push({ ...w, name, coords, premium: true });
    }
    if (state.waterways.length + premiumWaterways.length < PREMIUM_WATERWAY_MINIMUM) {
      throw new Error("The Premium catalogue did not contain enough unique water areas to meet its 400+ listing.");
    }
    state.species = [...SPECIES, ...premiumSpecies.map(f => ({ ...f, premium: true }))];
    state.waterways.push(...premiumWaterways);
    state.premiumActive = true;
    state.premiumCanManage = Boolean(data.canManage);
    state.premiumUserId = state.user.id;
    state.premiumRefreshAt = Date.now();
    state.premiumExpiresAt = Number(data.expiresAt);
    if (!Number.isFinite(state.premiumExpiresAt) || state.premiumExpiresAt <= Date.now()) {
      throw new Error("The Premium service returned an invalid subscription expiry.");
    }

    const speciesCount = $("#speciesCount"), waterwayCount = $("#waterwayCount");
    if (speciesCount) speciesCount.textContent = state.species.length;
    if (waterwayCount) waterwayCount.textContent = state.waterways.length;
    renderSpecies();
    renderSpeciesOptions();
    renderWaterways();
    addWaterwayMarkers(premiumWaterways);
    schedulePremiumExpiry();
    setPremiumStatus(`Premium active · ${state.waterways.length.toLocaleString()} unique water areas and ${premiumSpecies.length} additional species profiles loaded.`, "active");
    updatePremiumUI();
    if (premiumReturn) {
      const url = new URL(location.href);
      url.searchParams.delete("premium");
      history.replaceState(null, "", url);
    }
  } catch (error) {
    console.error("[VicFish] Premium access check failed:", error);
    clearPremiumCatalogue();
    setPremiumStatus(error.message || "Could not verify Premium access. Try again shortly.", "error");
    updatePremiumUI();
  } finally {
    state.premiumLoading = false;
    if (refreshButton) refreshButton.disabled = false;
  }
}
async function startPremiumCheckout() {
  if (!state.user) {
    $("#openLogin")?.click();
    setPremiumStatus("Log in or create an account before starting checkout.");
    return;
  }
  const button = $("#premiumCheckoutButton");
  if (button) button.disabled = true;
  setPremiumStatus("Preparing secure Stripe checkout…");
  try {
    const { data, error } = await state.sb.functions.invoke("create-checkout-session", { body: {} });
    if (error) throw error;
    const checkoutUrl = new URL(data?.url || "");
    if (checkoutUrl.protocol !== "https:" || checkoutUrl.hostname !== "checkout.stripe.com") {
      throw new Error("Stripe returned an invalid checkout link.");
    }
    location.assign(checkoutUrl.href);
  } catch (error) {
    console.error("[VicFish] Could not start Premium checkout:", error);
    setPremiumStatus(error.message || "Secure checkout is unavailable. Please try again.", "error");
  } finally {
    if (button) button.disabled = false;
  }
}
async function openBillingPortal() {
  if (!state.user || !state.sb) return;
  const button = $("#managePremiumButton");
  if (button) button.disabled = true;
  setPremiumStatus("Opening secure billing management…");
  try {
    const { data, error } = await state.sb.functions.invoke("create-billing-portal", { body: {} });
    if (error) throw error;
    const portalUrl = new URL(data?.url || "");
    if (portalUrl.protocol !== "https:") throw new Error("Stripe returned an invalid billing link.");
    location.assign(portalUrl.href);
  } catch (error) {
    console.error("[VicFish] Could not open Premium billing management:", error);
    setPremiumStatus(error.message || "Billing management is unavailable. Please try again.", "error");
  } finally {
    if (button) button.disabled = false;
  }
}
function setupPremium() {
  $("#premiumCheckoutButton")?.addEventListener("click", startPremiumCheckout);
  $("#refreshPremiumAccess")?.addEventListener("click", () => refreshPremiumAccess(true));
  $("#managePremiumButton")?.addEventListener("click", openBillingPortal);
}
function openProfile() {
  const name = state.profile?.display_name || state.profile?.username || "Angler";
  $("#profileContent").innerHTML = `
    <div class="profile-header"><div class="profile-avatar">${escapeHTML(name[0].toUpperCase())}</div>
    <div><span class="section-kicker">VICFISH MEMBER</span><h2>${escapeHTML(name)}</h2><p>${escapeHTML(state.user.email || "")}</p></div></div>
    <div class="journal-stats"><div><strong>${state.catches.length}</strong><span>CATCHES</span></div>
    <div><strong>${new Set(state.catches.map(c => c.species)).size}</strong><span>SPECIES</span></div>
    <div><strong>CLOUD</strong><span>STORAGE</span></div></div>
    <div class="profile-actions"><button class="button" id="logoutButton">LOG OUT ↗</button></div>`;
  $("#logoutButton").addEventListener("click", async () => {
    await state.sb.auth.signOut(); closeModals(); toast("You have been logged out.");
  });
  openModal("profileModal");
}

/* ---------- NAV & MODALS ---------- */
function setupNav() {
  $("#mobileMenuButton")?.addEventListener("click", () => $("#mainNav").classList.toggle("open"));
  $$(".nav-link").forEach(l => l.addEventListener("click", () => {
    $("#mainNav").classList.remove("open");
    $$(".nav-link").forEach(i => i.classList.remove("active")); l.classList.add("active");
  }));
  const gate = mode => () => { if (state.user) openProfile(); else { setAuthMode(mode); openModal("authModal"); } };
  $("#openLogin")?.addEventListener("click", gate("login"));
  $("#openSignup")?.addEventListener("click", gate("signup"));
  $("#communityLoginButton")?.addEventListener("click", () => {
    if (state.user) $("#journal").scrollIntoView({ behavior: "smooth" }); else gate("signup")();
  });
}
function setupModals() {
  $$("[data-close-modal]").forEach(b => b.addEventListener("click", closeModals));
  $$(".modal-backdrop").forEach(m => m.addEventListener("click", e => { if (e.target === m) closeModals(); }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeModals(); });
}
function openModal(id) { closeModals(); $("#" + id)?.classList.add("active"); document.body.classList.add("modal-open"); }
function closeModals() { $$(".modal-backdrop.active").forEach(m => m.classList.remove("active")); document.body.classList.remove("modal-open"); }

/* ---------- SPECIES ---------- */
function renderSpecies() {
  const grid = $("#speciesGrid"), q = ($("#speciesSearch")?.value || "").trim().toLowerCase();
  const list = state.species.filter(f => {
    const hay = [f.name, f.sci, f.tip, ...f.locs, ...f.methods].join(" ").toLowerCase();
    const ok = state.sf === "all" || f.group === state.sf || (state.sf === "protected" && f.status === "protected");
    return ok && hay.includes(q);
  });
  if (!list.length) { grid.innerHTML = `<div class="empty-state"><strong>NO SPECIES FOUND.</strong><p>Try another search.</p></div>`; return; }
  grid.innerHTML = list.map(f => {
    const url = state.photos.get(f.name);
    return `<article class="species-card" data-species="${escapeHTML(f.name)}" tabindex="0" role="button" aria-label="View ${escapeHTML(f.name)}">
      <div class="species-image"><span class="fish-glyph">🐟</span>
        <img alt="${escapeHTML(f.name)}" ${url ? `src="${escapeHTML(url)}"` : "hidden"}>
        <span class="species-tag">${escapeHTML(f.group)}</span></div>
      <div class="species-card-content"><h3>${escapeHTML(f.name)}</h3><p class="species-scientific">${escapeHTML(f.sci)}</p>
      <div class="species-card-bottom"><span>${f.status === "protected" ? "PROTECTED" : "VIEW PROFILE"}</span><span>↗</span></div></div></article>`;
  }).join("");
  $$(".species-card", grid).forEach(c => {
    const open = () => openSpecies(c.dataset.species);
    c.addEventListener("click", open);
    c.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
  applySpeciesPhotos();
}
function setupFilters() {
  $("#speciesSearch")?.addEventListener("input", renderSpecies);
  $$("#speciesFilters button").forEach(b => b.addEventListener("click", () => {
    state.sf = b.dataset.filter; $$("#speciesFilters button").forEach(i => i.classList.toggle("active", i === b)); renderSpecies();
  }));
  $("#viewAllSpecies")?.addEventListener("click", e => {
    e.preventDefault(); state.sf = "all"; $("#speciesSearch").value = "";
    $$("#speciesFilters button").forEach(i => i.classList.toggle("active", i.dataset.filter === "all")); renderSpecies();
  });
  $("#waterwaySearch")?.addEventListener("input", renderWaterways);
  $("#waterwaySearchButton")?.addEventListener("click", renderWaterways);
  $("#waterwayRegion")?.addEventListener("change", e => {
    state.wr = e.target.value;
    renderWaterways();
  });
  $$("#waterwayFilters button").forEach(b => b.addEventListener("click", () => {
    state.wf = b.dataset.waterFilter; $$("#waterwayFilters button").forEach(i => i.classList.toggle("active", i === b)); renderWaterways();
  }));
  $("#rigSearch")?.addEventListener("input", renderRigs);
  $$("#rigFilters button").forEach(b => b.addEventListener("click", () => {
    state.rf = b.dataset.rigFilter; $$("#rigFilters button").forEach(i => i.classList.toggle("active", i === b)); renderRigs();
  }));
}
function rodTip(f) {
  const m = (f.methods.join(" ") + " " + f.name).toLowerCase();
  if (f.status === "protected") return "Not a target species. If you hook one by accident, use gear strong enough to land it quickly, then release it carefully.";
  if (f.name === "Murray Cod") return "FishingMad suggests a strong baitcast outfit with 20–40 lb braid and a 30–50 lb leader for cod, built to cast big swimbaits and spinnerbaits and still handle a fish over a metre. Go lighter for smaller fish.";
  if (/cod|kingfish|mulloway|gummy|shark|snapper/.test(m)) return "Typical starting point: a strong 2.1–2.4 m rod rated around 6–10 kg (heavier for big kingfish or sharks), matching reel, braid and a tough fluorocarbon leader. Match gear to the water and the fish.";
  if (/soft plastic|hardbod|lure|vibe|spinner|metal|popper|jig|blade|crankbait/.test(m)) return "Typical starting point: a 1.9–2.2 m spin or baitcast rod rated around 2–4 kg, a 2000–3000 size reel, light braid and a fluorocarbon leader.";
  return "Typical starting point: a 2.4–3 m light-to-medium rod, a 2500–4000 size reel, 6–10 lb line and a light fluorocarbon leader for bait fishing.";
}
const chips = arr => arr.map(x => `<span>${escapeHTML(x)}</span>`).join("");
const SPECIES_RIG_RECOMMENDATIONS = {
  "Yellowtail Kingfish": ["Live-bait Rig", "Metal Slug", "Metal Slice", "Surface Popper", "Swimbait"],
  "Snapper": ["Paternoster Rig", "Running Sinker Rig", "Snelled Hook Rig (Snapper)", "Paddle-tail Soft Plastic"],
  "Flathead": ["Easy Rig (Slider)", "Running Sinker Rig", "Paddle-tail Soft Plastic", "Minnow Soft Plastic"],
  "Dusky Flathead": ["Easy Rig (Slider)", "Paddle-tail Soft Plastic", "Minnow Soft Plastic", "Paternoster Rig"],
  "King George Whiting": ["Running Sinker Rig", "Paternoster Rig"],
  "Sand Whiting": ["Running Sinker Rig", "Paternoster Rig"],
  "Black Bream": ["Jighead Grub Plastic", "Curl-tail Soft Plastic", "Minnow Soft Plastic", "Running Sinker Rig"],
  "Australian Salmon": ["Metal Slug", "Metal Slice", "Surface Popper", "Hardbody Minnow"],
  "Murray Cod": ["Paddle-tail Soft Plastic", "Swimbait", "Spinnerbait", "Surface Walker", "Running Sinker Rig"],
  "Golden Perch": ["Paddle-tail Soft Plastic", "Vibe Lure", "Spinnerbait", "Running Sinker Rig"],
  "Silver Perch": ["Jighead Grub Plastic", "Worm-style Soft Plastic", "Running Sinker Rig", "Float Rig"],
  "Estuary Perch": ["Paddle-tail Soft Plastic", "Minnow Soft Plastic", "Suspending Jerkbait", "Surface Walker"],
  "Australian Bass": ["Paddle-tail Soft Plastic", "Worm-style Soft Plastic", "Surface Walker", "Spinnerbait"],
  "Brown Trout": ["Inline Spinner", "Spoon (Tassie Devil style)", "Suspending Jerkbait", "Float Rig"],
  "Rainbow Trout": ["Inline Spinner", "Spoon (Tassie Devil style)", "Suspending Jerkbait", "Float Rig"],
  "Southern Calamari": ["Squid Jig"]
};
function rigsForSpecies(f) {
  const recommendations = SPECIES_RIG_RECOMMENDATIONS[f.name];

  if (recommendations) return recommendations;

  // Fall back to the fishing methods already assigned to the species.
  return f.methods.length ? f.methods : ["General bait presentation"];
}
async function openSpecies(name) {
  const f = getSpecies(name); if (!f) return;
  const url = state.photos.get(f.name) || (await getCands(f))[0]?.url || null;
  const cr = state.credits.get(f.name);
  const credit = url && cr?.page ? `<p style="font-size:11px;margin-top:8px">Photo: <a class="text-link" href="${escapeHTML(cr.page)}" target="_blank" rel="noopener noreferrer">${escapeHTML(cr.src)}</a></p>` : "";
  const status = f.status === "protected" ? "PROTECTED — DO NOT TARGET" : f.status === "seasonal" ? "SEASONAL RESTRICTIONS APPLY" : "CHECK CURRENT VFA RULES";
  $("#speciesModalContent").innerHTML = `
    <div class="species-profile-hero" style="background-image:linear-gradient(90deg,rgba(6,9,10,.92),rgba(6,9,10,.3))${url ? `,url('${escapeHTML(url)}')` : ""}">
      <span class="section-kicker">${escapeHTML(f.group.toUpperCase())} SPECIES</span>
      <h2>${escapeHTML(f.name.toUpperCase())}</h2><p style="font-style:italic;color:#c6d3d9">${escapeHTML(f.sci)}</p></div>
    <div class="species-profile-body">
      <div class="regulation-card"><span class="regulation-icon">!</span><div><strong>${status}</strong><p>${escapeHTML(f.rule)}</p></div></div>
      <h3>HOW TO CATCH IT</h3><p>${escapeHTML(f.tip)}</p>
      <h3>RECOMMENDED SETUPS</h3>
<p>These are the suggested starting points for targeting this species.</p>
<div class="waterway-species-tags">
  ${chips(rigsForSpecies(f))}
</div>

<h3>FISHING METHODS</h3>
<div class="waterway-species-tags">
  ${chips(f.methods)}
</div><div class="waterway-species-tags">${chips(f.methods)}</div>
      <p style="margin-top:10px;font-size:12px">Species-matched starting points; tap a setup to find its profile in the library:</p><div class="waterway-species-tags">${rigsForSpecies(f).map(r => `<span class="water-species-link" data-rig-link="${escapeHTML(r.name)}">${escapeHTML(r.name)} ↗</span>`).join("") || "<span>See the Rig library below</span>"}</div>
      <h3>ROD &amp; LINE</h3><p>${escapeHTML(rodTip(f))}</p>
      <h3>BAIT</h3><div class="waterway-species-tags">${f.baits.length ? chips(f.baits) : "<span>None — see protection status</span>"}</div>
      <h3>WHERE TO FIND IT</h3><div class="waterway-species-tags">${chips(f.locs)}</div>
      <p style="margin-top:22px"><a class="button" href="https://vfa.vic.gov.au/recreational-fishing/recreational-fishing-guide" target="_blank" rel="noopener noreferrer">CHECK OFFICIAL VFA RULES ↗</a></p>
      <p style="font-size:11px;color:#829199;margin-top:16px">General guide only. Confirm species identification and local rules before keeping any fish.</p>${credit}
    </div>`;
  $$("[data-rig-link]", $("#speciesModalContent")).forEach(t => t.addEventListener("click", () => {
    closeModals(); $("#rigSearch").value = t.dataset.rigLink; state.rf = "all";
    $$("#rigFilters button").forEach(i => i.classList.toggle("active", i.dataset.rigFilter === "all"));
    renderRigs(); $("#rigs").scrollIntoView({ behavior: "smooth" });
  }));
  openModal("speciesModal");
}

/* ---------- WATERWAYS ---------- */
function renderWaterways() {
  const list = $("#waterwayList"), q = ($("#waterwaySearch")?.value || "").trim().toLowerCase();
  const regionSelect = $("#waterwayRegion");
  if (regionSelect) {
    const regions = [...new Set(state.waterways.map(w => w.region).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    regionSelect.innerHTML = `<option value="all">All regions</option>${regions.map(r => `<option value="${escapeHTML(r)}">${escapeHTML(r)}</option>`).join("")}`;
    regionSelect.value = state.wr;
  }
  const items = state.waterways.filter(w =>
    (state.wf === "all" || w.type === state.wf) &&
    (state.wr === "all" || w.region === state.wr) &&
    (w.name + " " + w.region).toLowerCase().includes(q));
  if (!items.length) { list.innerHTML = `<div class="empty-state"><strong>NO WATERWAYS FOUND.</strong></div>`; return; }
  list.innerHTML = items.map(w => `<button class="waterway-item ${state.selected?.id === w.id ? "active" : ""}" data-id="${w.id}">
    <span class="waterway-item-copy"><strong><i class="waterway-type-dot type-${escapeHTML(w.type)}"></i>${escapeHTML(w.name)}</strong><small>${escapeHTML(w.region)} · ${escapeHTML(w.displayType || w.type)}${w.source ? " · VICMAP" : ""}</small></span><span class="waterway-arrow">↗</span></button>`).join("");
  $$(".waterway-item", list).forEach(b => b.addEventListener("click", () => selectWaterway(state.waterways.find(w => w.id === Number(b.dataset.id)))));
}
function waterwayScenePhoto(w) {
  if (!w.scenePhotoPromise) {
    const escaped = w.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const place = HERO_PLACES.find(item => item.cat.toLocaleLowerCase() === w.name.toLocaleLowerCase()) || {
      label: w.name, cat: w.name, wiki: w.name === "Lake Nillahcootie" ? "Nillahcootie Dam" : w.name, re: new RegExp(escaped, "i"),
      queries: [`${w.name} Victoria landscape`, `${w.name} waterway Victoria`], photos: null
    };
    w.scenePhotoPromise = heroPlacePhotos(place).then(firstWorking);
  }
  return w.scenePhotoPromise;
}
function waterwayAerialContext(w) {
  const coords = w.coords || COORDS[w.name];
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const lat = Number(coords[0]), lon = Number(coords[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const bbox = [lon - .008, lat - .005, lon + .008, lat + .005]
    .map(value => Number(value.toFixed(5))).join(",");
  const params = new URLSearchParams({
    bbox,
    bboxSR: "4326",
    size: "960,540",
    imageSR: "4326",
    format: "jpg",
    f: "image"
  });
  return {
    url: `https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?${params}`,
    alt: `Esri satellite imagery around the approximate map pin near ${w.name}`
  };
}
function showWaterwayAerial(w, aerial, frame, caption, photoRequest) {
  if (!aerial || !frame) return false;
  frame.innerHTML = `<img src="${escapeHTML(aerial.url)}" alt="${escapeHTML(aerial.alt)}" loading="eager"><span class="waterway-scene-label">AERIAL CONTEXT · APPROXIMATE PIN</span>`;
  const image = $("img", frame);
  image.addEventListener("error", () => {
    if (state.locationPhotoRequest !== photoRequest || state.selected?.id !== w.id || !frame.contains(image)) return;
    frame.innerHTML = `<span class="waterway-scene-status">LOCATION IMAGE UNAVAILABLE</span>`;
    if (caption) caption.textContent = `No imagery could be loaded near the approximate ${w.name} pin.`;
  }, { once: true });
  if (caption) caption.textContent = `Approximate satellite context for ${w.name} · Esri World Imagery.`;
  return true;
}
function waterwaySessionPlan(w) {
  if (w.type === "lake") return [
    { title: "Start accessible", text: "Begin along a shoreline you can legally reach; do not assume every bank is public." },
    { title: "Test a few depths", text: "Change retrieve depth and pace. Try points, weed edges or drop-offs only where they are present." },
    { title: "Match the setup", text: "Use the species-matched starting rigs below when available; adjust weight to wind and depth." }
  ];
  if (w.type === "estuary") return [
    { title: "Read the tide", text: "Notice current direction and strength, and how they change through the session." },
    { title: "Work the edges", text: "Try accessible channel edges or flats where present, without assuming structure or access." },
    { title: "Control depth", text: "Choose the lightest sinker or jighead that keeps your presentation at the depth you want." }
  ];
  if (w.estuarineReach) return [
    { title: "Check your reach", text: "This river includes tidal sections; establish whether you are upstream or closer to the mouth." },
    { title: "Read current and depth", text: "Look for seams and depth changes where present, then keep the presentation controlled." },
    { title: "Match the species", text: "Use the guide's species and tackle suggestions as starting points, not confirmed current catches." }
  ];
  return [
    { title: "Read the flow", text: "Look for current seams, eddies and depth changes where present." },
    { title: "Cover likely water", text: "Fish accessible banks or structure, then vary depth and retrieve before moving on." },
    { title: "Match your gear", text: "Start with a suitable rig below and adjust weight to flow, depth and snags." }
  ];
}
function selectWaterway(w, quiet) {
  if (!w) return;
  state.selected = w; renderWaterways(); updateMap(w.name);
  emphasizeWaterwayMarker(w);
  const photoRequest = ++state.locationPhotoRequest;
  const aerial = waterwayAerialContext(w);
  const d = $("#waterwayDetailContent");
  const speciesTips = w.species.slice(0, 3).map(name => {
    const fish = SPECIES_BY_NAME.get(name);
    return fish ? `<article><strong>${escapeHTML(name)}</strong><p>${escapeHTML(fish.tip)}</p></article>` : "";
  }).join("");
  const rigMatches = new Map();
  w.species.forEach(name => {
    const fish = getSpecies(name);
    if (!fish) return;
    rigsForSpecies(fish).forEach(rig => {
      if (!rigMatches.has(rig.name)) rigMatches.set(rig.name, { rig, species: [] });
      rigMatches.get(rig.name).species.push(fish.name);
    });
  });
  const locationRigs = [...rigMatches.values()].slice(0, 6);
  const speciesTitle = w.source && !w.species.length ? "SPECIES DATA NOT PROVIDED" : "LIKELY SPECIES";
  const speciesIntro = w.source
    ? w.species.length
      ? "Regional habitat suggestions, not verified for this exact waterbody. Select a species for its full profile."
      : "Vicmap Hydro records water features, not fish presence; no species are inferred."
    : "Suggestions from the VicFish waterway guide, not confirmed current catches. Select a species for its full profile.";
  d.innerHTML = `<div class="waterway-detail-content">
    <div class="waterway-guide-overview">
      <figure class="waterway-scene">
        <div class="waterway-scene-image" data-waterway-scene><span class="waterway-scene-status">FINDING A VERIFIED ${escapeHTML(w.name.toUpperCase())} PHOTO…</span></div>
        <figcaption class="waterway-scene-credit">Checking Wikimedia Commons for a location-matched photograph.</figcaption>
      </figure>
      <span class="section-kicker">SELECTED WATERWAY</span><h3>${escapeHTML(w.name.toUpperCase())}</h3>
      <p class="waterway-region">${escapeHTML(w.region)} <span>${escapeHTML(w.displayType || w.type)}</span></p>
      ${w.source ? `<p class="waterway-source-note">Vicmap Hydro feature. Pin marks an approximate waterbody centre; fishing access is not confirmed.</p>` : ""}
      <a href="${mapsURL(w.name)}" target="_blank" rel="noopener noreferrer" class="text-link waterway-map-link">OPEN LOCATION MAP ↗</a>
    </div>
    <div class="waterway-guide-details">
      <section class="waterway-field-guide"><span class="section-kicker">LOCATION FIELD GUIDE</span><h4>PLAN YOUR SESSION</h4>
        <div class="waterway-plan-grid">${waterwaySessionPlan(w).map(step => `<article><strong>${escapeHTML(step.title)}</strong><p>${escapeHTML(step.text)}</p></article>`).join("")}</div>
        <p class="waterway-guide-caveat">General habitat guidance only. The map pin is approximate; verify access, local conditions and current rules before fishing.</p>
      </section>
      <section class="waterway-species-guide"><span class="section-kicker">SPECIES TO EXPLORE</span><h4>${speciesTitle}</h4>
        <p>${speciesIntro}</p>
        ${w.estuarineReach ? `<p class="waterway-reach-note">Some estuary and coastal species apply only to tidal reaches near the river mouth.</p>` : ""}
        <div class="waterway-species-tags">${w.species.map(n => `<button type="button" class="water-species-link" data-fish="${escapeHTML(n)}">${escapeHTML(n)}</button>`).join("") || "<span>No species suggestions are listed for this waterbody yet.</span>"}</div>
        ${speciesTips ? `<div class="waterway-species-tips">${speciesTips}</div>` : ""}
      </section>
      <section class="waterway-rig-guide"><span class="section-kicker">RIGS &amp; LURES</span><h4>STARTING SETUPS</h4>
        <p>${w.source
          ? w.species.length
            ? "These setups match the regional species suggestions above; they are not confirmed for this exact waterbody."
            : "Vicmap Hydro does not record fish presence, so no species-specific setup is inferred here."
          : "Starting setups matched to the species in this waterway guide. Select one to open its full field guide."}</p>
        <div class="waterway-rig-options">${locationRigs.map(({ rig, species }) => `<button type="button" class="water-rig-link" data-waterway-rig="${escapeHTML(rig.name)}"><strong>${escapeHTML(rig.name)}</strong><small>For ${species.map(escapeHTML).join(", ")}${rig.leader ? ` · leader ${escapeHTML(rig.leader)}` : ""}</small></button>`).join("") || "<span class=\"waterway-rig-empty\">No species-matched rig recommendations are available for this location yet.</span>"}</div>
      </section>
    </div>
  </div>`;
  const sceneFrame = $("[data-waterway-scene]", d);
  const sceneCaption = $(".waterway-scene-credit", d);
  const showAerial = () => showWaterwayAerial(w, aerial, sceneFrame, sceneCaption, photoRequest);
  const hasAerial = showAerial();
  waterwayScenePhoto(w).then(photo => {
    if (state.locationPhotoRequest !== photoRequest || state.selected?.id !== w.id) return;
    if (!photo) {
      if (!hasAerial && sceneFrame) {
        sceneFrame.innerHTML = `<span class="waterway-scene-status">NO VERIFIED LOCATION PHOTO FOUND</span>`;
        if (sceneCaption) sceneCaption.textContent = "No location-matched photograph or coordinates for an aerial view are available.";
      }
      return;
    }
    if (!sceneFrame) return;
    sceneFrame.innerHTML = `<img src="${escapeHTML(photo.url)}" alt="Scenic photograph of ${escapeHTML(w.name)}, Victoria" loading="eager"><span class="waterway-scene-label">${escapeHTML(w.name.toUpperCase())}</span>`;
    const image = $("img", sceneFrame);
    image.addEventListener("error", () => {
      if (state.locationPhotoRequest !== photoRequest || state.selected?.id !== w.id || !sceneFrame.contains(image)) return;
      if (!showAerial()) {
        sceneFrame.innerHTML = `<span class="waterway-scene-status">LOCATION PHOTO UNAVAILABLE</span>`;
        if (sceneCaption) sceneCaption.textContent = "The source image could not be loaded, and no coordinates are available for an aerial view.";
      }
    }, { once: true });
    if (sceneCaption) {
      const byline = photo.credit ? `Photo by ${photo.credit}${photo.license ? ` · ${photo.license}` : ""}` : "Location-matched scenic photograph";
      sceneCaption.innerHTML = photo.page
        ? `${escapeHTML(byline)} · <a href="${escapeHTML(photo.page)}" target="_blank" rel="noopener noreferrer">source ↗</a>`
        : escapeHTML(byline);
    }
  }).catch(error => {
    console.error("[VicFish] Could not load a location photograph:", w.name, error);
    if (state.locationPhotoRequest === photoRequest && state.selected?.id === w.id && !hasAerial && sceneFrame) {
      sceneFrame.innerHTML = `<span class="waterway-scene-status">LOCATION PHOTO UNAVAILABLE</span>`;
      if (sceneCaption) sceneCaption.textContent = "The source could not be reached, and no coordinates are available for an aerial view.";
    }
  });
  $$(".water-species-link", d).forEach(t => t.addEventListener("click", () => openSpecies(t.dataset.fish)));
  $$(".water-rig-link", d).forEach(button => button.addEventListener("click", () => openRigGuide(button.dataset.waterwayRig)));
  $("#catchLocation").value = w.name;
  if (!quiet) d.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

/* ---------- RIGS ---------- */
function lureMotion(rig) {
  const name = rig.name.toLocaleLowerCase();
  if (/vibe/.test(name)) return "vibration";
  if (/squid/.test(name)) return "flutter";
  if (/spinnerbait|inline spinner|blade|metal|spoon/.test(name)) return "flash";
  if (/surface|popper|walker|buzzbait/.test(name)) return "surface";
  if (/paddle|swimbait|soft plastic|grub|curl|worm|weedless/.test(name)) return "tail";
  return "swim";
}
const LURE_FINISHES = {
  "Curl-tail Soft Plastic": ["vfP", "vfR"],
  "Minnow Soft Plastic": ["vfP", "vfL"],
  "Swimbait": ["vfP", "vfL"],
  "Jighead Grub Plastic": ["vfP", "vfR"],
  "Hardbody Minnow": ["vfB", "vfL"],
  "Diving Crankbait": ["vfB", "vfR"],
  "Surface Walker": ["vfB", "vfL"],
  "Surface Popper": ["vfB", "vfR"]
};
const LURE_METAL_ACCENTS = {
  "Vibe Lure": `<path d="M92 96Q123 103 154 94" fill="none" stroke="#ff7a00" stroke-width="2" stroke-linecap="round"/>`,
  "Blade Lure": `<path d="M99 88Q135 92 174 85" fill="none" stroke="#ff7a00" stroke-width="2" stroke-linecap="round"/>`,
  "Metal Slice": `<path d="M72 101L143 67" fill="none" stroke="#ff7a00" stroke-width="2.2" stroke-linecap="round"/>`,
  "Metal Slug": `<path d="M83 91Q115 98 148 91" fill="none" stroke="#ff7a00" stroke-width="2.2" stroke-linecap="round"/>`
};
let lureSvgInstance = 0;
function namespaceLureSvg(svg) {
  const prefix = `vfLure${++lureSvgInstance}`;
  return svg
    .replace(/\bid="([^"]+)"/g, (_, id) => `id="${prefix}-${id}"`)
    .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${prefix}-${id})`);
}
function lureIllustration(rig) {
  const motion = lureMotion(rig);
  let svg = rigSVG(rig.name, motion);
  const finish = LURE_FINISHES[rig.name];
  if (finish) svg = svg.replace(new RegExp("url\\(#" + finish[0] + "\\)", "g"), "url(#" + finish[1] + ")");
  if (LURE_METAL_ACCENTS[rig.name]) svg = svg.replace("</g></svg>", LURE_METAL_ACCENTS[rig.name] + "</g></svg>");
  svg = svg
    .replace(/url\(#vfM\)/g, "url(#vfChrome)")
    .replace(/stroke="#(?:fff|ffffff|d7ded0|d9e3d6)"/gi, 'stroke="url(#vfChrome)"');
  return `<div class="lure-art" data-lure-motion="${motion}">${namespaceLureSvg(svg)}</div>`;
}
function rigPhotoSrc(name) {
  return `images/rigs/${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.jpg`;
}
function rigPhoto(rig, eager = false) {
  return `<img class="rig-photo" src="${rigPhotoSrc(rig.name)}" alt="${escapeHTML(rig.name)} laid out on a jetty plank" width="900" height="675" ${eager ? "" : 'loading="lazy" '}decoding="async">`;
}
function renderRigs() {
  const grid = $("#rigGrid"), q = ($("#rigSearch")?.value || "").trim().toLowerCase();
  const items = state.rigs.filter(r =>
    (state.rf === "all" || r.cat === state.rf) && [r.name, r.desc, r.water, ...r.target].join(" ").toLowerCase().includes(q));
  if (!items.length) { grid.innerHTML = `<div class="empty-state"><strong>NO SETUPS FOUND.</strong></div>`; return; }
  grid.innerHTML = items.map(r => {
    const isLure = r.cat !== "bait";
    return `<article class="rig-card ${isLure ? "lure-card" : ""}" data-rig="${escapeHTML(r.name)}">
    <div class="rig-image has-photo">${rigPhoto(r)}<button class="rig-image-guide-trigger" type="button" data-open-rig-guide="${escapeHTML(r.name)}" aria-label="Open ${escapeHTML(r.name)} field guide"></button><span class="rig-image-label">${escapeHTML(r.cat.replace("-", " ").toUpperCase())}</span></div>
    <div class="rig-card-content"><h3>${escapeHTML(r.name)}</h3><p>${escapeHTML(r.desc)}</p>
      <div class="rig-meta"><span>${escapeHTML(r.water)}</span></div>
      ${r.spec || r.leader ? `<div class="rig-spec">${[...(r.spec ? r.spec.split("|") : []), `LEADER: ${r.leader}`].map(x => `<span>${escapeHTML(x)}</span>`).join("")}</div>` : ""}
      <p class="rig-use"><strong>WHAT TO USE:</strong> ${escapeHTML(r.use)}</p>
      <p><strong class="rig-target-label">TARGETS:</strong> ${r.target.map(escapeHTML).join(", ")}</p>
      <button class="rig-guide-button" type="button" data-open-rig-guide="${escapeHTML(r.name)}">OPEN FIELD GUIDE <span aria-hidden="true">↗</span></button>
      ${r.fm ? `<a class="rig-link guide-link" target="_blank" rel="noopener noreferrer" href="https://fishingmad.com.au/?s=${encodeURIComponent(r.fm)}">FISHINGMAD GUIDES ↗</a>` : ""}</div></article>`;
  }).join("");
  $$("[data-open-rig-guide]", grid).forEach(button => button.addEventListener("click", () => openRigGuide(button.dataset.openRigGuide)));
}
const RIG_GUIDE_TECHNIQUES = {
  "Running Sinker Rig": "Let the sinker hold or track along the bottom while the bait moves naturally. Keep enough line contact to notice a bite without making the bait feel pinned.",
  "Easy Rig (Slider)": "Let the sinker settle, then work the bait close to the bottom along sand or channel edges. Reposition if the sinker starts dragging into snags.",
  "Snelled Hook Rig (Snapper)": "Keep the whole bait straight and present it steadily near the bottom. Avoid sharp jerks that can tear a soft bait free.",
  "Paternoster Rig": "Keep the sinker on the bottom so the dropper hooks sit above it. Lift slightly to clear snags and reset if current sweeps the rig out of position.",
  "Float Rig": "Set the float so the bait sits at the depth fish are feeding. Watch for dips or sideways movement, then adjust depth if the bait is dragging or riding too high.",
  "Feeder Rig": "Cast repeatedly to the same patch so the feeder releases groundbait in one area. Keep the hook bait close to the feed and watch the line or rod tip for bites.",
  "Live-bait Rig": "Keep the bait lively and the line controlled. Set drag and leader strength for the target fish and nearby structure; avoid leaving a live bait unattended."
};
function openRigGuide(name) {
  const rig = state.rigs.find(item => item.name === name);
  if (!rig) {
    console.error("[VicFish] Could not open a field guide for an unknown rig:", name);
    toast("That rig guide is unavailable. Refresh the library and try again.");
    return;
  }
  const isLure = rig.cat !== "bait";
  const visual = `<div class="rig-guide-visual rig-guide-photo">${rigPhoto(rig, true)}<span>${isLure ? "LURE" : "BAIT RIG"} · ${escapeHTML(rig.water.toUpperCase())}</span></div>`;
  const specItems = (rig.spec || "").split("|").map(item => {
    const separator = item.indexOf(":");
    return separator < 0
      ? { label: "NOTE", value: item.trim() }
      : { label: item.slice(0, separator).trim().toUpperCase(), value: item.slice(separator + 1).trim() };
  }).filter(item => item.value);
  const techniqueItems = specItems.filter(item => /^(ACTION|RETRIEVE)$/.test(item.label));
  const conditionItems = specItems.filter(item => /^(BEST|WATER|WHEN|DEPTH)$/.test(item.label));
  const tackle = [
    ...specItems.filter(item => !/^(ACTION|RETRIEVE|BEST|WATER|WHEN|DEPTH|TARGETS?)$/.test(item.label))
      .map(item => `${item.label}: ${item.value}`),
    ...(rig.leader ? [`Suggested leader: ${rig.leader}`] : [])
  ];
  const whereItFits = [rig.water, ...conditionItems.map(item => `${item.label}: ${item.value}`)].filter(Boolean).join(" · ");
  $("#rigGuideContent").innerHTML = `<div class="rig-guide-layout">
    ${visual}
    <div class="rig-guide-copy"><span class="section-kicker">RIG &amp; LURE FIELD GUIDE</span>
      <h2 id="rigGuideTitle">${escapeHTML(rig.name.toUpperCase())}</h2>
      <p class="rig-guide-intro">${escapeHTML(rig.desc)}</p>
      <div class="rig-guide-facts">
        <article><strong>SET IT UP</strong><p>${escapeHTML(rig.use)}</p></article>
        <article><strong>WORK THE PRESENTATION</strong><p>${escapeHTML(techniqueItems.length ? techniqueItems.map(item => `${item.label}: ${item.value}`).join(" · ") : RIG_GUIDE_TECHNIQUES[rig.name] || "Let the rig or lure work at the depth described; adjust retrieve, weight and line tension to suit current, cover and fish response.")}</p></article>
        <article><strong>WHEN IT FITS</strong><p>${escapeHTML(whereItFits || rig.water)}</p></article>
      </div>
      ${tackle.length ? `<section><h3>TACKLE CHECKLIST</h3><div class="rig-guide-targets">${tackle.map(item => `<span>${escapeHTML(item)}</span>`).join("")}</div></section>` : ""}
      <section><h3>SUITABLE TARGETS</h3><div class="rig-guide-targets">${rig.target.map(target => `<span>${escapeHTML(target)}</span>`).join("")}</div></section>
      <p class="rig-guide-note">General starting advice only. Match tackle and presentation to local conditions, target size and structure; check current regulations.</p>
      ${rig.fm ? `<a class="rig-link" target="_blank" rel="noopener noreferrer" href="https://fishingmad.com.au/?s=${encodeURIComponent(rig.fm)}">RELATED FISHINGMAD GUIDE ↗</a>` : ""}
    </div>
  </div>`;
  openModal("rigGuideModal");
}
function setupPaddleGuideIllustration() {
  const target = $(".paddle-guide-art");
  if (!target) return;
  const rig = RIGS.find(item => item.name === "Paddle-tail Soft Plastic");
  if (!rig) {
    console.error("[VicFish] Paddle-tail field guide illustration is unavailable because its lure definition is missing.");
    return;
  }
  target.innerHTML = lureIllustration(rig);
}

/* ---------- GLOBAL SEARCH ---------- */
function setupSearch() {
  const input = $("#globalSearch"), box = $("#searchResults"); if (!input) return;
  function run() {
    const q = input.value.trim().toLowerCase();
    if (!q) { box.classList.remove("active"); return; }
    const entries = [
      ...state.species.filter(f => (f.name + " " + f.sci + " " + f.tip).toLowerCase().includes(q)).slice(0, 5).map(f => ({ t: "Fish", n: f.name, go: () => openSpecies(f.name) })),
      ...state.waterways.filter(w => (w.name + " " + w.region).toLowerCase().includes(q)).slice(0, 5).map(w => ({ t: "Waterway", n: w.name, go: () => { selectWaterway(w); $("#waterways").scrollIntoView({ behavior: "smooth" }); } })),
      ...state.rigs.filter(r => r.name.toLowerCase().includes(q)).slice(0, 4).map(r => ({ t: "Rig", n: r.name, go: () => $("#rigs").scrollIntoView({ behavior: "smooth" }) }))
    ];
    box.innerHTML = entries.length
      ? entries.map((e, i) => `<div class="search-result" data-i="${i}"><span>${escapeHTML(e.n)}</span><span>${e.t} ↗</span></div>`).join("")
      : `<div class="search-result">No matching results.</div>`;
    $$(".search-result[data-i]", box).forEach(el => el.addEventListener("click", () => { entries[el.dataset.i].go(); box.classList.remove("active"); }));
    box.classList.add("active");
  }
  input.addEventListener("input", run);
  $("#globalSearchButton")?.addEventListener("click", run);
  input.addEventListener("keydown", e => { if (e.key === "Enter") { run(); $(".search-result[data-i]", box)?.click(); } });
  document.addEventListener("click", e => { if (!e.target.closest(".quick-search-section")) box.classList.remove("active"); });
}

/* ---------- CATCH LOG ---------- */
function loadLocalCatches() {
  try { const s = JSON.parse(localStorage.getItem(LS_KEY)); state.catches = Array.isArray(s) ? s : []; }
  catch { state.catches = []; }
  return state.catches;
}
function saveLocalCatches() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state.catches.filter(c => !c.cloud))); }
  catch { toast("Storage is full. Try smaller photos."); }
}
function renderSpeciesOptions() {
  $("#catchSpecies").innerHTML = `<option value="">Choose a species</option>` +
    [...state.species].filter(f => f.status !== "protected").sort((a, b) => a.name.localeCompare(b.name))
      .map(f => `<option value="${escapeHTML(f.name)}">${escapeHTML(f.name)}</option>`).join("");
}
function setToday() {
  const d = $("#catchDate"); if (!d || d.value) return;
  const n = new Date(); d.value = new Date(n - n.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function setupPhoto() {
  $("#catchPhoto")?.addEventListener("change", e => {
    const file = e.target.files?.[0]; if (!file) return;
    if (!file.type.startsWith("image/")) return toast("Please select an image file.");
    if (file.size > 8 * 1024 * 1024) { e.target.value = ""; return toast("Choose an image under 8 MB."); }
    state.file = file;
    if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
    state.previewUrl = URL.createObjectURL(file);
    $("#photoPreview").innerHTML = `<img src="${state.previewUrl}" alt="Catch photo preview">`;
  });
}
function compressImage(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onerror = () => rej(new Error("Could not read photo."));
    r.onload = () => {
      const img = new Image();
      img.onerror = () => rej(new Error("Could not process photo."));
      img.onload = () => {
        const k = Math.min(1, 1100 / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", .76));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}
function setupCatchForm() {
  $("#catchForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const form = e.target, msg = $("#catchFormMessage"), btn = $('button[type="submit"]', form);
    const species = $("#catchSpecies").value, length = $("#catchLength").value, location = $("#catchLocation").value.trim();
    const date = $("#catchDate").value, notes = $("#catchNotes").value.trim(), vis = $("#catchVisibility").value;
    if (!species || !location || !date) return say(msg, "Please complete species, location and date.", true);
    if (length && !(Number(length) > 0 && Number(length) <= 500)) return say(msg, "Enter a valid length in cm.", true);
    btn.disabled = true; btn.textContent = "SAVING...";
    try {
      if (state.sb && state.user) {
        const path = state.file ? await uploadPhoto(state.file) : null;
        const { data, error } = await state.sb.from("catches").insert({
          user_id: state.user.id, species, length_cm: length ? Number(length) : null,
          waterway: location, catch_date: date, notes, photo_path: path, visibility: vis
        }).select().single();
        if (error) throw error;
        const urls = await signPaths([path]);
        state.catches.unshift({ id: data.id, species, length: data.length_cm, location, date, notes, vis, photo: urls.get(path) || null, path, cloud: true });
        loadFeed(); loadMapCatches();
      } else {
        const photo = state.file ? await compressImage(state.file) : null;
        state.catches.unshift({ id: crypto.randomUUID(), species, length: length ? Number(length) : null, location, date, notes, vis: "private", photo, cloud: false });
        saveLocalCatches();
      }
      renderCatches(); form.reset(); setToday();
      state.file = null; if (state.previewUrl) URL.revokeObjectURL(state.previewUrl); state.previewUrl = null;
      $("#photoPreview").innerHTML = "";
      say(msg, state.user ? "Catch saved." : "Saved on this device. Log in to save it to your account.");
      toast("Your catch has been recorded.");
    } catch (err) {
      console.error(err); say(msg, err.message || "Could not save catch.", true);
    } finally { btn.disabled = false; btn.textContent = "SAVE CATCH ↗"; }
  });
}
const VIS = { public: "EVERYONE", followers: "FOLLOWERS", private: "ONLY ME" };
function renderCatches() {
  const list = $("#catchList"), c = state.catches;
  $("#totalCatches").textContent = c.length;
  $("#speciesCaught").textContent = new Set(c.map(i => i.species)).size;
  const lens = c.map(i => Number(i.length)).filter(n => n > 0);
  $("#largestCatch").textContent = lens.length ? Math.max(...lens) + "cm" : "—";
  $("#catchCountLabel").textContent = c.length + (c.length === 1 ? " ENTRY" : " ENTRIES");
  if (!c.length) { list.innerHTML = `<div class="empty-state"><span>✦</span><strong>YOUR JOURNEY STARTS HERE.</strong><p>Your saved catches will appear here.</p></div>`; return; }
  list.innerHTML = c.map(i => `<article class="catch-item">
    ${i.photo ? `<img src="${escapeHTML(i.photo)}" alt="${escapeHTML(i.species)}" loading="lazy">` : `<div class="catch-thumb">✦</div>`}
    <div class="catch-item-info"><strong>${escapeHTML(i.species)}</strong>
      <span>${escapeHTML(i.location)} · ${fmtDate(i.date)}<span class="vis-badge">${VIS[i.vis] || "ONLY ME"}</span></span></div>
    <span class="catch-item-length">${i.length ? escapeHTML(i.length) + "cm" : "—"}</span>
    <button class="catch-delete" data-id="${escapeHTML(i.id)}" aria-label="Delete catch">×</button></article>`).join("");
  $$(".catch-delete", list).forEach(b => b.addEventListener("click", () => deleteCatch(b.dataset.id)));
}
async function deleteCatch(id) {
  const item = state.catches.find(x => String(x.id) === String(id)); if (!item || !confirm("Delete this catch?")) return;
  try {
    if (item.cloud) {
      const { error } = await state.sb.from("catches").delete().eq("id", id).eq("user_id", state.user.id);
      if (error) throw error;
      if (item.path) await state.sb.storage.from(BUCKET).remove([item.path]);
    }
    state.catches = state.catches.filter(x => String(x.id) !== String(id));
    if (!item.cloud) saveLocalCatches();
    renderCatches(); toast("Catch deleted.");
  } catch (e) { console.error(e); toast("Could not delete catch."); }
}

/* ---------- CATCH & ANGLER SEARCH ---------- */
function parseCatchQuery(q) {
  q = q.toLowerCase(); let min = null, max = null, m;
  if ((m = q.match(/(?:under|below|less than|smaller than|<)\s*(\d+)/))) max = +m[1];
  if ((m = q.match(/(?:over|above|more than|bigger than|larger than|>)\s*(\d+)/))) min = +m[1];
  if (min === null && max === null && (m = q.match(/(\d+)\s*(?:cm)?/))) { min = Math.max(0, +m[1] - 5); max = +m[1] + 5; }
  const text = q.replace(/(under|below|less than|smaller than|over|above|more than|bigger than|larger than)/g, " ")
    .replace(/[<>]/g, " ").replace(/\d+\s*(cm)?/g, " ").replace(/\s+/g, " ").trim();
  return { min, max, text };
}
function panelHTML(title, rows, empty) {
  return `<div class="search-panel-head">${title}</div>` + (rows.length ? rows.join("") : `<div class="empty-state"><strong>${empty}</strong></div>`);
}
const catchRow = c => `<div class="catch-row"><strong>${escapeHTML(c.species)}</strong><span>${escapeHTML(c.location || "Victoria")} · ${fmtDate(c.date)}</span><em>${c.length ? escapeHTML(c.length) + " cm" : "—"}</em><small>${VIS[c.vis] || ""}</small></div>`;
async function runCatchSearch() {
  const panel = $("#searchPanel"), q = $("#catchSearch").value.trim(); if (!q) return;
  const { min, max, text } = parseCatchQuery(q);
  const ok = c => (!text || String(c.species).toLowerCase().includes(text.replace(/s$/, ""))) &&
    (min === null || Number(c.length) >= min) && (max === null || (Number(c.length) > 0 && Number(c.length) <= max));
  let rows = state.catches.filter(c => !c.cloud).filter(ok);
  if (state.sb) {
    let qb = state.sb.from("catches").select("species,length_cm,waterway,catch_date,visibility").order("created_at", { ascending: false }).limit(60);
    if (text) qb = qb.ilike("species", `%${text.replace(/s$/, "").replace(/[%_]/g, "")}%`);
    if (min !== null) qb = qb.gte("length_cm", min);
    if (max !== null) qb = qb.lte("length_cm", max);
    const { data, error } = await qb;
    if (error) console.error(error.message);
    rows = rows.concat((data || []).map(r => ({ species: r.species, length: r.length_cm, location: r.waterway, date: r.catch_date, vis: r.visibility })));
  }
  const range = min !== null && max !== null ? `${min}–${max} cm` : min !== null ? `over ${min} cm` : max !== null ? `under ${max} cm` : "any size";
  panel.hidden = false;
  panel.innerHTML = panelHTML(`CATCHES: ${escapeHTML(text || "all species")} · ${range} · ${rows.length} found`, rows.map(catchRow), "NO MATCHING CATCHES YET.");
}
async function runProfileSearch() {
  const panel = $("#searchPanel"), q = $("#profileSearch").value.trim().replace(/[%_]/g, ""); if (!q) return;
  if (!state.sb) return toast("Angler search needs cloud accounts.");
  const { data, error } = await state.sb.from("profiles").select("id,username,display_name").ilike("username", `%${q}%`).limit(20);
  if (error) { console.error(error.message); return toast("Could not search anglers."); }
  let following = new Set();
  if (state.user) {
    const f = await state.sb.from("follows").select("following_id").eq("follower_id", state.user.id);
    following = new Set((f.data || []).map(r => r.following_id));
  }
  panel.hidden = false;
  panel.innerHTML = panelHTML(`ANGLERS MATCHING “${escapeHTML(q)}”`, (data || []).map(p => `
    <div class="catch-row"><strong>${escapeHTML(p.display_name || p.username)}</strong><span>@${escapeHTML(p.username)}</span>
      <button class="button button-small button-outline" data-view="${p.id}">VIEW CATCHES</button>
      ${state.user && p.id !== state.user.id ? `<button class="button button-small" data-follow="${p.id}">${following.has(p.id) ? "UNFOLLOW" : "FOLLOW"}</button>` : ""}</div>`), "NO ANGLERS FOUND.");
}
function setupCommunitySearch() {
  $("#catchSearchButton")?.addEventListener("click", runCatchSearch);
  $("#catchSearch")?.addEventListener("keydown", e => { if (e.key === "Enter") runCatchSearch(); });
  $("#profileSearchButton")?.addEventListener("click", runProfileSearch);
  $("#profileSearch")?.addEventListener("keydown", e => { if (e.key === "Enter") runProfileSearch(); });
  $("#searchPanel")?.addEventListener("click", async e => {
    const f = e.target.closest("[data-follow]"), v = e.target.closest("[data-view]");
    if (f && state.user) {
      const id = f.dataset.follow, unfollow = f.textContent === "UNFOLLOW";
      const { error } = unfollow
        ? await state.sb.from("follows").delete().eq("follower_id", state.user.id).eq("following_id", id)
        : await state.sb.from("follows").insert({ follower_id: state.user.id, following_id: id });
      if (error) return toast("Could not update follow.");
      f.textContent = unfollow ? "FOLLOW" : "UNFOLLOW"; toast(unfollow ? "Unfollowed." : "Following!");
    }
    if (v) {
      const { data } = await state.sb.from("catches").select("species,length_cm,waterway,catch_date,visibility").eq("user_id", v.dataset.view).order("created_at", { ascending: false }).limit(40);
      $("#searchPanel").insertAdjacentHTML("beforeend", panelHTML("THEIR VISIBLE CATCHES", (data || []).map(r => catchRow({ species: r.species, length: r.length_cm, location: r.waterway, date: r.catch_date, vis: r.visibility })), "NOTHING VISIBLE TO YOU YET."));
    }
  });
}

/* ---------- MAP: catch counts on pins ---------- */
async function loadMapCatches() {
  if (!state.sb) return;
  const { data } = await state.sb.from("catches").select("waterway,species").limit(1000);
  const by = new Map();
  (data || []).forEach(r => {
    const k = String(r.waterway || "").toLowerCase(); if (!k) return;
    const e = by.get(k) || { n: 0, sp: {} }; e.n++; e.sp[r.species] = (e.sp[r.species] || 0) + 1; by.set(k, e);
  });
  state.mapCatchCounts = by;
  (state.markers || new Map()).forEach((mk, name) => {
    const w = state.waterways.find(x => x.name === name), e = by.get(name.toLowerCase());
    if (!w) return;
    mk.setIcon(waterwayPinIcon(w.type, state.selected?.name === name, e?.n || 0));
    mk.setZIndexOffset(state.selected?.name === name ? 1000 : e ? 100 : 0);
    mk.setPopupContent(waterwayMarkerPopup(w, e));
  });
}

/* ---------- LIKES + FORUM ---------- */
function setupSocial() {
  $("#communityFeed")?.addEventListener("click", async e => {
    const b = e.target.closest("[data-like]"); if (!b) return;
    if (!state.user) { setAuthMode("login"); return openModal("authModal"); }
    const id = b.dataset.like, liked = b.classList.contains("liked");
    const { error } = liked
      ? await state.sb.from("likes").delete().eq("catch_id", id).eq("user_id", state.user.id)
      : await state.sb.from("likes").insert({ catch_id: id, user_id: state.user.id });
    if (error) return toast("Could not update like.");
    b.classList.toggle("liked"); const n = $("span", b); n.textContent = Math.max(0, Number(n.textContent) + (liked ? -1 : 1));
  });
}
/* ---------- FORUM ---------- */
const FORUM_CATS = ["Where to fish", "Rigs & lures", "Species ID", "Regulations", "Catch report", "General"];
state.forum = { posts: [], replies: [], profs: [], cat: "all", sort: "new", q: "", open: new Set() };
/* the topic is stored inside the title as "[Topic] Title", so the database needs no changes */
const splitTitle = t => { const m = /^\[([^\]]{2,24})\]\s*(.*)$/.exec(t || ""); return m ? { cat: m[1], title: m[2] } : { cat: "General", title: t || "" }; };
const timeAgo = v => {
  const sec = Math.max(1, (Date.now() - new Date(v)) / 1000); if (sec < 60) return "just now";
  const m = sec / 60; if (m < 60) return Math.floor(m) + "m ago"; const h = m / 60; if (h < 24) return Math.floor(h) + "h ago";
  const d = h / 24; if (d < 7) return Math.floor(d) + "d ago"; return new Date(v).toLocaleDateString("en-AU", { day: "numeric", month: "short" });
};
const hueOf = name => [...String(name)].reduce((a, c) => a + c.charCodeAt(0), 0) % 70 + 55;       // yellow-to-green family
const avatar = name => `<span class="fx-avatar" style="--h:${hueOf(name)}">${escapeHTML(String(name).charAt(0).toUpperCase() || "A")}</span>`;

function setupForum() {
  const f = state.forum;
  const sel = $("#forumCategory"); if (sel) sel.innerHTML = FORUM_CATS.map(c => `<option>${escapeHTML(c)}</option>`).join("");
  $("#forumLoginButton")?.addEventListener("click", () => { setAuthMode("login"); openModal("authModal"); });
  $("#forumSearch")?.addEventListener("input", e => { f.q = e.target.value.trim().toLowerCase(); renderForum(); });
  $("#forumCats")?.addEventListener("click", e => { const b = e.target.closest("[data-cat]"); if (b) { f.cat = b.dataset.cat; renderForum(); } });
  $("#forumSort")?.addEventListener("click", e => {
    const b = e.target.closest("[data-sort]"); if (!b) return;
    f.sort = b.dataset.sort; $$("#forumSort button").forEach(x => x.classList.toggle("active", x === b)); renderForum();
  });
  $("#forumForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const msg = $("#forumMessage"), cat = $("#forumCategory").value, title = $("#forumTitle").value.trim(), body = $("#forumBody").value.trim();
    if (!state.user || !state.sb) return say(msg, "Log in to post.", true);
    if (title.length < 3) return say(msg, "Give your post a short title.", true);
    const { error } = await state.sb.from("forum_posts").insert({ user_id: state.user.id, title: cat === "General" ? title : `[${cat}] ${title}`, body });
    if (error) return say(msg, error.message, true);
    e.target.reset(); say(msg, "Posted!"); toast("Your post is live."); loadForum();
  });
  const list = $("#forumList");
  list?.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("[data-reply-box]")) { e.preventDefault(); $(`[data-reply="${e.target.dataset.replyBox}"]`)?.click(); } });
  list?.addEventListener("click", async ev => {
    const tg = ev.target.closest("[data-toggle]"), rb = ev.target.closest("[data-reply]"), dp = ev.target.closest("[data-del-post]"), dr = ev.target.closest("[data-del-reply]");
    if (tg) { const id = tg.dataset.toggle; f.open.has(id) ? f.open.delete(id) : f.open.add(id); renderForum(); return; }
    if (rb) {
      const box = $(`[data-reply-box="${rb.dataset.reply}"]`), body = box?.value.trim(); if (!body || !state.user) return;
      f.open.add(rb.dataset.reply);
      const { error } = await state.sb.from("forum_replies").insert({ post_id: rb.dataset.reply, user_id: state.user.id, body });
      if (error) return toast("Could not post reply."); loadForum(); return;
    }
    if (dp && confirm("Delete this post?")) { await state.sb.from("forum_posts").delete().eq("id", dp.dataset.delPost); loadForum(); }
    if (dr && confirm("Delete this reply?")) { await state.sb.from("forum_replies").delete().eq("id", dr.dataset.delReply); loadForum(); }
  });
}
async function loadForum() {
  const list = $("#forumList"); if (!list) return;
  if (!state.sb) { list.innerHTML = `<div class="fx-empty"><strong>THE FORUM NEEDS CLOUD ACCOUNTS.</strong></div>`; return; }
  const { data: posts, error } = await state.sb.from("forum_posts").select("*").order("created_at", { ascending: false }).limit(100);
  if (error) { console.error(error.message); return; }
  const f = state.forum; f.posts = posts || []; f.replies = []; f.profs = [];
  if (f.posts.length) {
    const r = await state.sb.from("forum_replies").select("*").in("post_id", f.posts.map(p => p.id)).order("created_at");
    f.replies = r.data || [];
    const ids = [...new Set([...f.posts, ...f.replies].map(x => x.user_id))];
    const pr = await state.sb.from("profiles").select("id,username").in("id", ids);
    f.profs = pr.data || [];
  }
  renderForum();
}
function renderForum() {
  const list = $("#forumList"), f = state.forum; if (!list) return;
  const who = id => f.profs.find(p => p.id === id)?.username || "angler";
  const repsOf = id => f.replies.filter(r => r.post_id === id);
  const items = f.posts.map(p => ({ ...p, ...splitTitle(p.title), n: repsOf(p.id).length }));
  const counts = {}; items.forEach(p => { counts[p.cat] = (counts[p.cat] || 0) + 1; });
  const cats = $("#forumCats");
  if (cats) cats.innerHTML = [["all", "All topics", items.length], ...FORUM_CATS.map(c => [c, c, counts[c] || 0])]
    .map(([k, label, n]) => `<button type="button" class="${f.cat === k ? "active" : ""}" data-cat="${escapeHTML(k)}"><span>${escapeHTML(label)}</span><b>${n}</b></button>`).join("");
  const stats = $("#forumStats"); if (stats) stats.innerHTML = `<strong>${items.length}</strong> posts · <strong>${f.replies.length}</strong> replies`;
  const shown = items.filter(p => (f.cat === "all" || p.cat === f.cat) && (!f.q || (p.title + " " + p.body).toLowerCase().includes(f.q)));
  shown.sort(f.sort === "hot" ? (a, b) => b.n - a.n || new Date(b.created_at) - new Date(a.created_at) : (a, b) => new Date(b.created_at) - new Date(a.created_at));
  if (!shown.length) { list.innerHTML = `<div class="fx-empty"><span>✦</span><strong>${items.length ? "NOTHING MATCHES." : "NO POSTS YET."}</strong><p>${items.length ? "Try another topic or search." : "Be the first to ask the community."}</p></div>`; return; }
  list.innerHTML = shown.map(p => {
    const user = who(p.user_id), open = f.open.has(String(p.id)), reps = repsOf(p.id), mine = p.user_id === state.user?.id;
    return `<article class="fx-post${open ? " open" : ""}">
      ${avatar(user)}
      <div class="fx-main">
        <div class="fx-top"><span class="fx-cat">${escapeHTML(p.cat)}</span><span class="fx-time">${timeAgo(p.created_at)}</span>${mine ? `<button class="catch-delete" data-del-post="${escapeHTML(p.id)}" aria-label="Delete post">×</button>` : ""}</div>
        <h3>${escapeHTML(p.title)}</h3>
        <p class="fx-meta">@${escapeHTML(user)}</p>
        <p class="fx-body">${escapeHTML(p.body)}</p>
        <button type="button" class="fx-toggle" data-toggle="${escapeHTML(p.id)}"><span>↳</span> ${p.n} ${p.n === 1 ? "REPLY" : "REPLIES"} <i>${open ? "▴" : "▾"}</i></button>
        <div class="fx-replies"${open ? "" : " hidden"}>
          ${reps.map(r => `<div class="fx-reply">${avatar(who(r.user_id))}<div><span class="fx-rmeta"><b>@${escapeHTML(who(r.user_id))}</b> · ${timeAgo(r.created_at)}</span><p>${escapeHTML(r.body)}</p></div>${r.user_id === state.user?.id ? `<button class="catch-delete" data-del-reply="${escapeHTML(r.id)}" aria-label="Delete reply">×</button>` : ""}</div>`).join("") || `<p class="fx-none">No replies yet. Be the first to help out.</p>`}
          ${state.user ? `<div class="fx-rform"><input data-reply-box="${escapeHTML(p.id)}" maxlength="3000" placeholder="Write a reply..."><button class="button button-small" data-reply="${escapeHTML(p.id)}">REPLY ↗</button></div>` : `<p class="fx-none">Log in to reply.</p>`}
        </div>
      </div>
    </article>`;
  }).join("");
}

/* ---------- NEAREST WATERWAY ---------- */
function setupNearMe() {
  $("#nearMeButton")?.addEventListener("click", () => {
    if (!navigator.geolocation) return toast("Location isn't available in this browser.");
    navigator.geolocation.getCurrentPosition(pos => {
      const { latitude: la, longitude: lo } = pos.coords, rad = x => x * Math.PI / 180;
      let best = null, bd = Infinity;
      state.waterways.forEach(w => {
        const c = COORDS[w.name]; if (!c) return;
        const a = Math.sin(rad(c[0] - la) / 2) ** 2 + Math.cos(rad(la)) * Math.cos(rad(c[0])) * Math.sin(rad(c[1] - lo) / 2) ** 2;
        const d = 12742 * Math.asin(Math.sqrt(a));
        if (d < bd) { bd = d; best = w; }
      });
      if (best) { selectWaterway(best, true); toast(`Nearest waterway: ${best.name} (about ${Math.round(bd)} km)`); }
    }, () => toast("Couldn't get your location. Allow location access (works best through Live Server)."), { timeout: 10000 });
  });
}

/* ---------- MAP BUTTONS ---------- */
function setupMapSwitch() {
  $("#mapReset")?.addEventListener("click", () => {
    state.selected = null; renderWaterways();
    state.locationPhotoRequest++;
    emphasizeWaterwayMarker(null);
    if (state.map) { state.map.closePopup?.(); state.map.flyTo([-37.1, 145.2], 7, { duration: 1 }); }
    const l = $("#mapLocationLabel"); if (l) l.textContent = "VICTORIA, AUSTRALIA";
  });
}
