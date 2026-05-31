document.addEventListener('DOMContentLoaded', function(){



























































var LOGO='https://www.biotiva.de/cdn/shop/files/Biotiva_Logo_RGB_V2_f1ffc201-87f3-4590-9fcb-771ce0b260fc.png';

// ── INGREDIENT DATABASE ────────────────────────────────────────────────────────
// dose = empfohlener Ausgangswert (60% NRV als Basis)
// maxSafe = BfR/EFSA Höchstmenge für NEM (harter Stopper, User kann nicht darüber)
// softMax = empfohlene Tageshöchstmenge (Score-Ausgabe wird hier gekappt, User kann bis maxSafe)
// noUpperLimit = true → EFSA/BfR kein UL definiert, Warnung erst bei sehr hohen Werten
// ── NÄHRSTOFFE (vollständige Liste mit Health Claims) ────────────────────────
// ── NÄHRSTOFF-DATENBANK (Vitamin_ID.csv → vollständige Einträge) ────────────
// Jeder Eintrag: id, name, type='nutrient', nrv, unit, maxSafe, softMax,
//   claim (EU 432/2012), goals[], se_weights (Scoring-Regeln)
// Pflanzliche Quellen werden als separate DB-Einträge geführt (type='plant')
// mit std (Standardisierungsgrad) und ref_nutrient (zeigt auf Nährstoff-ID)

var NUTRIENTS = [

  // ── VITAMINE ──────────────────────────────────────────────────────────────
  {id:'vit_a',       name:'Vitamin A',              nrv:0.8,   unit:'mg', softMax:0.8,  maxSafe:3.0,
   claim:'Vitamin A trägt zur Erhaltung normaler Sehkraft und zur normalen Funktion des Immunsystems bei.',
   goals:['Haut','Immunsystem'],
   se:{sun:{'kaum':1.2,'selten':0.6}, diet:{'vegan':1.5,'vegetarisch':0.8}, goals:{'Haut':1.5,'Immunsystem':1.0}}},

  {id:'vit_b1',      name:'Thiamin (Vitamin B1)',    nrv:1.1,   unit:'mg', softMax:null, maxSafe:null, noUpperLimit:true,
   claim:'Thiamin trägt zu einem normalen Energiestoffwechsel und zur normalen Herzfunktion bei.',
   goals:['Energie','Konzentration'],
   se:{alc:{'>=7':1.5,'>=4':0.8}, stress:{'>=4':0.8}, goals:{'Energie':1.2,'Konzentration':0.8}}},

  {id:'vit_b2',      name:'Riboflavin (Vitamin B2)', nrv:1.4,   unit:'mg', softMax:null, maxSafe:null, noUpperLimit:true,
   claim:'Riboflavin trägt zur Verringerung von Müdigkeit und Erschöpfung und zum Schutz der Zellen vor oxidativem Stress bei.',
   goals:['Energie','Haut'],
   se:{sport:{'>=3':0.8}, goals:{'Energie':1.2,'Haut':0.8}}},

  {id:'vit_b3',      name:'Niacin (Vitamin B3)',     nrv:16,    unit:'mg', softMax:16,   maxSafe:900,
   claim:'Niacin trägt zu einem normalen Energiestoffwechsel und zur normalen Funktion des Nervensystems bei.',
   goals:['Energie','Haut','Konzentration'],
   se:{alc:{'>=4':0.8}, goals:{'Energie':1.0,'Haut':1.5,'Konzentration':0.8}}},

  {id:'vit_b5',      name:'Pantothensäure (B5)',     nrv:6,     unit:'mg', softMax:null, maxSafe:null, noUpperLimit:true,
   claim:'Pantothensäure trägt zu einem normalen Energiestoffwechsel und zur normalen Synthese von Steroidhormonen bei.',
   goals:['Energie','Stress'],
   se:{stress:{'>=3':0.8}, goals:{'Energie':1.0,'Stress':1.2}}},

  {id:'vit_b6',      name:'Vitamin B6',              nrv:1.4,   unit:'mg', softMax:0.9,  maxSafe:25,
   claim:'Vitamin B6 trägt zur normalen Funktion des Nervensystems und zur Regulierung der Hormontätigkeit bei.',
   goals:['Konzentration','Stress','Energie'],
   se:{stress:{'>=4':1.0}, alc:{'>=7':1.2}, goals:{'Konzentration':1.2,'Stress':1.0,'Energie':0.8}}},

  {id:'vit_b12',     name:'Vitamin B12',             nrv:2.5,   unit:'µg',softMax:null, maxSafe:null, noUpperLimit:true,
   claim:'Vitamin B12 trägt zur Verringerung von Müdigkeit und Erschöpfung und zur normalen Funktion des Nervensystems bei.',
   goals:['Energie','Konzentration'],
   base_score:3.0,
   mandatory_conditions:[{signal:'diet',condition:'vegan',weight:9,grade:'A',source:'EFSA NDA 2015'},
                          {signal:'diet',condition:'vegetarisch',weight:6,grade:'A',source:'Pawlak 2013'}],
   se:{diet:{'vegan':9,'vegetarisch':6}, goals:{'Energie':1.2,'Konzentration':0.8}}},

  {id:'biotin',      name:'Biotin (Vitamin B7)',      nrv:0.05,  unit:'mg', softMax:null, maxSafe:null, noUpperLimit:true,
   claim:'Biotin trägt zur Erhaltung normaler Haare, Haut und Schleimhäute bei.',
   goals:['Haare','Haut'],
   se:{goals:{'Haare':2.5,'Haut':1.5}}},

  {id:'folat',       name:'Folat (Vitamin B9)',       nrv:0.2,   unit:'mg', softMax:0.2,  maxSafe:1.0,
   claim:'Folat trägt zur normalen Bildung von Blut und zur normalen Funktion des Immunsystems bei.',
   goals:['Energie'],
   mandatory_conditions:[{signal:'sex',condition:'weiblich',weight:2.0,grade:'A',source:'BfR 013/2014'},
                          {signal:'sex',condition:'schwanger',weight:5.0,grade:'A',source:'WHO 2006'}],
   se:{sex:{'weiblich':2.0,'schwanger':5.0}, goals:{'Energie':0.8}}},

  {id:'vit_c',       name:'Vitamin C',               nrv:80,    unit:'mg', softMax:1000, maxSafe:2000,
   claim:'Vitamin C trägt zur normalen Kollagenbildung für die Funktion von Haut, Knochen und Knorpeln bei.',
   goals:['Immunsystem','Haut','Energie'],
   se:{smoke:{'ja':2.5,'selten':1.2}, sun:{'kaum':0.5}, veg:{'<=2':1.2}, goals:{'Immunsystem':1.5,'Haut':1.2,'Energie':0.8}}},

  {id:'vit_d',       name:'Vitamin D',               nrv:0.005, unit:'mg', softMax:0.02, maxSafe:0.1,
   claim:'Vitamin D trägt zur normalen Funktion des Immunsystems und zur Erhaltung normaler Knochen und Zähne bei.',
   goals:['Immunsystem','Knochen'],
   mandatory_conditions:[{signal:'diet',condition:'vegan',weight:3.0,grade:'B',source:'Crowe 2011 EPIC-Oxford'}],
   base_score:1.5,
   se:{sun:{'kaum':3.5,'selten':2.0}, age:{'>50':2.5,'>35':1.2}, bmi:{'adipositas':2.5,'übergewicht':1.0},
       lacto:{'ja':0.8}, diet:{'vegan':3.0}, goals:{'Immunsystem':1.5,'Knochen':1.2}}},

  {id:'vit_e',       name:'Vitamin E',               nrv:12,    unit:'mg', softMax:30,   maxSafe:300,
   claim:'Vitamin E trägt zum Schutz der Zellen vor oxidativem Stress bei.',
   goals:['Sport','Immunsystem'],
   se:{smoke:{'ja':1.5,'selten':0.7}, goals:{'Sport':1.2,'Immunsystem':0.8}}},

  {id:'vit_k',       name:'Vitamin K',               nrv:0.075, unit:'mg', softMax:0.025,maxSafe:0.025,
   claim:'Vitamin K trägt zur normalen Blutgerinnung und zur Erhaltung normaler Knochen bei.',
   goals:['Knochen'],
   se:{age:{'>45':2.0,'>35':0.5}, lacto:{'ja':0.5}, goals:{'Knochen':2.5}}},

  // ── MINERALSTOFFE ─────────────────────────────────────────────────────────
  {id:'calcium',     name:'Calcium',                 nrv:800,   unit:'mg', softMax:800,  maxSafe:2500,
   claim:'Calcium wird für die Erhaltung normaler Knochen und Zähne sowie die normale Muskelfunktion benötigt.',
   goals:['Knochen'],
   se:{lacto:{'ja':2.0}, age:{'>50':1.5}, goals:{'Knochen':2.0}}},

  {id:'chlorid',     name:'Chlorid',                 nrv:800,   unit:'mg', softMax:null, maxSafe:null, noUpperLimit:true,
   claim:'Chlorid trägt zur normalen Verdauung bei.',
   goals:['Darm'],
   se:{goals:{'Darm':0.5}}},

  {id:'chrom',       name:'Chrom',                   nrv:0.04,  unit:'mg', softMax:0.04, maxSafe:0.25,
   claim:'Chrom trägt zur Aufrechterhaltung eines normalen Blutzuckerspiegels bei.',
   goals:['Energie'],
   se:{bmi:{'übergewicht':1.0,'adipositas':1.5}, goals:{'Energie':0.8}}},

  {id:'eisen',       name:'Eisen',                   nrv:14,    unit:'mg', softMax:14,   maxSafe:45,
   claim:'Eisen trägt zur Verringerung von Müdigkeit und Erschöpfung und zur normalen Bildung roter Blutkörperchen bei.',
   goals:['Energie'],
   mandatory_conditions:[{signal:'diet',condition:'vegan',weight:3.0,grade:'A',source:'EFSA NDA 2017'},
                          {signal:'diet',condition:'vegetarisch',weight:2.0,grade:'A',source:'EFSA NDA 2017'}],
   se:{diet:{'vegan':3.0,'vegetarisch':2.0}, sex:{'weiblich':1.5}, goals:{'Energie':1.5}}},

  {id:'fluorid',     name:'Fluorid',                 nrv:3.5,   unit:'mg', softMax:3.5,  maxSafe:7.0,
   claim:'Fluorid trägt zur Erhaltung der Zahnmineralisierung bei.',
   goals:[],
   se:{}},

  {id:'jod',         name:'Jod',                     nrv:0.15,  unit:'mg', softMax:0.1,  maxSafe:0.5,
   claim:'Jod trägt zur normalen Funktion der Schilddrüse und zum normalen Energiestoffwechsel bei.',
   goals:['Energie','Konzentration'],
   se:{diet:{'vegan':2.0,'vegetarisch':1.0}, fish:{'<=1':1.2}, goals:{'Energie':0.8,'Konzentration':0.8}}},

  {id:'kalium',      name:'Kalium',                  nrv:2000,  unit:'mg', softMax:null, maxSafe:null, noUpperLimit:true,
   claim:'Kalium trägt zur normalen Muskelfunktion und zur Aufrechterhaltung eines normalen Blutdrucks bei.',
   goals:['Sport','Herz'],
   se:{sport:{'>=4':1.5,'>=2':0.8}, goals:{'Sport':1.2,'Herz':1.5}}},

  {id:'kupfer',      name:'Kupfer',                  nrv:1,     unit:'mg', softMax:1.0,  maxSafe:5.0,
   claim:'Kupfer trägt zur normalen Funktion des Nervensystems und des Immunsystems bei.',
   goals:['Immunsystem','Haare'],
   se:{goals:{'Immunsystem':0.8,'Haare':1.0}}},

  {id:'magnesium',   name:'Magnesium',               nrv:375,   unit:'mg', softMax:250,  maxSafe:250,
   claim:'Magnesium trägt zur Verringerung von Müdigkeit und Erschöpfung, zur normalen Muskelfunktion und zur Erhaltung normaler Knochen bei.',
   goals:['Sport','Schlaf','Stress','Knochen'],
   se:{sport:{'>=3':2.0,'>=2':1.0}, stress:{'>=4':1.8,'>=3':1.0}, sleep:{'<6':1.5},
       goals:{'Sport':1.5,'Schlaf':2.0,'Stress':1.5,'Knochen':0.8}}},

  {id:'mangan',      name:'Mangan',                  nrv:2,     unit:'mg', softMax:2.0,  maxSafe:11,
   claim:'Mangan trägt zur Erhaltung normaler Knochen und zum normalen Energiestoffwechsel bei.',
   goals:['Knochen'],
   se:{goals:{'Knochen':1.0}}},

  {id:'selen',       name:'Selen',                   nrv:0.055, unit:'mg', softMax:0.055,maxSafe:0.3,
   claim:'Selen trägt zum Schutz der Zellen vor oxidativem Stress und zur normalen Funktion des Immunsystems bei.',
   goals:['Immunsystem','Haare'],
   se:{smoke:{'ja':1.5,'selten':0.7}, goals:{'Immunsystem':1.2,'Haare':1.8}}},

  {id:'zink',        name:'Zink',                    nrv:10,    unit:'mg', softMax:6.5,  maxSafe:25,
   claim:'Zink trägt zur Erhaltung normaler Haare, Haut und Nägel sowie zur normalen Funktion des Immunsystems bei.',
   goals:['Immunsystem','Haut','Haare'],
   se:{diet:{'vegan':1.5,'vegetarisch':0.8}, goals:{'Immunsystem':1.5,'Haut':1.5,'Haare':1.5}}},

  // ── FETTSÄUREN & SPEZIALSUBSTANZEN ───────────────────────────────────────
  // ── BALLASTSTOFFE & FUNKTIONSSTOFFE ───────────────────────────────────────
  {id:'cholin',       name:'Cholin',                 nrv:null,  unit:'mg', softMax:550,  maxSafe:3500,
   claim:'Cholin trägt zur normalen Leberfunktion und zum normalen Fettstoffwechsel bei.',
   goals:['Konzentration','Leber'],
   se:{alc:{'>=4':1.5}, goals:{'Konzentration':1.2,'Leber':1.5}}},

  {id:'glucomannan',  name:'Glucomannan',            nrv:null,  unit:'g',  softMax:null, maxSafe:null, noUpperLimit:true,
   claim:'Glucomannan trägt im Rahmen einer kalorienarmen Ernährung zur Gewichtsabnahme bei.',
   goals:['Herz','Darm'],
   se:{bmi:{'übergewicht':1.5,'adipositas':2.5}, goals:{'Herz':1.2,'Darm':1.8}}},

  {id:'proteine',     name:'Proteine',               nrv:null,  unit:'g',  softMax:40,   maxSafe:null, noUpperLimit:true,
   claim:'Protein trägt zur Erhaltung und zum Wachstum der Muskelmasse sowie zur Erhaltung normaler Knochen bei.',
   goals:['Sport','Knochen'],
   se:{sport:{'>=3':2.5,'>=2':1.2}, diet:{'vegan':1.5}, goals:{'Sport':3.0,'Knochen':0.8}}},

  // ── SPEZIFISCHE BALLASTSTOFFE ─────────────────────────────────────────────
  {id:'guarkernmehl', name:'Guarkernmehl',           nrv:null,  unit:'g',  softMax:null, maxSafe:null, noUpperLimit:true,
   claim:'Guarkernmehl als Ballaststoff trägt zur Aufrechterhaltung eines normalen Cholesterinspiegels im Blut bei.',
   goals:['Herz','Darm'],
   se:{bmi:{'übergewicht':1.2,'adipositas':2.0}, goals:{'Herz':1.0,'Darm':1.5}}},

  // ── SPEZIALFUNKTIONEN ─────────────────────────────────────────────────────
  ];


// ── PFLANZLICHE QUELLEN (Rohstoffe mit Standardisierungsgrad) ────────────────
// ── PFLANZLICHE QUELLEN (type='plant') ──────────────────────────────────────
// Jede Quelle hat:
//   ref_nutrients: [{nutrient_id, std (Anteil 0-1)}]  ← mehrere Nährstoffe möglich
//   Die Dose bezieht sich auf das PULVER (nicht den Nährstoff)
//   Nährstoff-Menge = powder_dose × std
// Botanical-Quellen bleiben separat als type='bot'

var PLANT_SOURCES = [
  // ── Vorhandene umgebaut ──────────────────────────────────────────────────
  {id:'chlorella',     name:'Chlorella Pulver',
   type:'plant', pk:20,
   dose:3000,  unit:'mg', step:250,
   desc:'Mikroalge reich an B12, Eisen und Chlorophyll.',
   scope:'Darm | Entgiftung | vegane Ernährung'},

  {id:'spirulina',     name:'Spirulina Pulver',
   type:'plant', pk:15,
   dose:3000,  unit:'mg', step:250,
   desc:'Spirulina – reich an Proteinen, B-Vitaminen und Mineralien.',
   scope:'Energie | Vitalität | vegane Ernährung'},

  {id:'acai',          name:'Açaí Beeren Pulver',
   type:'plant', pk:60,
   dose:2000,  unit:'mg', step:250,
   desc:'Açaí – reich an Antioxidantien und Omega-Fettsäuren.',
   scope:'Zellschutz | Energie | Haut'},

  // ── Neue Pflanzliche Quellen ─────────────────────────────────────────────
  {id:'brennnessel',   name:'Brennnessel Pulver',
   type:'plant', pk:8,
   dose:2000,  unit:'mg', step:100,
   desc:'Brennnessel – reich an Eisen, Calcium und Magnesium.',
   scope:'Energie | Knochen | vegane Ernährung'},

  {id:'hanfsamen',     name:'Hanfsamen-Protein',
   type:'plant', pk:12,
   dose:30000, unit:'mg', step:1000,
   desc:'Hanfsamen – vollständiges pflanzliches Protein mit Omega-3.',
   scope:'Sport | vegane Ernährung | Haare'},

  ];


// ── BOTANICALS (unverändert) ──────────────────────────────────────────────────
var BOTANICALS = [
  {id:'ashwagandha', name:'Ashwagandha',         type:'bot',dose:300, unit:'mg',step:50, pk:10, nrv:null,softMax:600,  maxSafe:600,
   desc:'Ashwagandha – Adaptogen für Stress und Erschöpfung.',scope:'Stress | Schlaf | Sport',
   claim:'Ashwagandha (Withania somnifera) wird traditionell zur Unterstützung bei Stress und zur Förderung von Energie und Vitalität verwendet.'},
  {id:'reishi',      name:'Reishi Vitalpilz',    type:'bot',dose:500, unit:'mg',step:50, pk:30, nrv:null,softMax:null, maxSafe:null, noUpperLimit:true,
   desc:'Reishi – Immunsystem und Stressresistenz.',scope:'Immunsystem | Stress | Schlaf',
   claim:'Reishi (Ganoderma lucidum) wird in der traditionellen asiatischen Medizin zur Unterstützung des Immunsystems eingesetzt.'},
  {id:'hericium',    name:'Hericium',            type:'bot',dose:500, unit:'mg',step:50, pk:30, nrv:null,softMax:null, maxSafe:null, noUpperLimit:true,
   desc:'Igelstachelbart-Pilz für Konzentration.',scope:'Konzentration | Nervensystem',
   claim:'Hericium erinaceus wird traditionell zur Unterstützung der kognitiven Funktion und des Nervensystems verwendet.'},
  {id:'kurkuma',     name:'Kurkuma',             type:'bot',dose:500, unit:'mg',step:50, pk:10, nrv:null,softMax:null, maxSafe:null, noUpperLimit:true,
   desc:'Kurkuma mit natürlichem Curcumin.',scope:'Gelenke | Darm | Entzündung',
   claim:'Kurkuma (Curcuma longa) enthält Curcuminoide, die traditionell entzündungshemmende Eigenschaften zugeschrieben werden.'},
  {id:'ginseng',     name:'Ginseng',             type:'bot',dose:200, unit:'mg',step:25, pk:40, nrv:null,softMax:null, maxSafe:null, noUpperLimit:true,
   desc:'Koreanischer Ginseng – Energie und Leistungsfähigkeit.',scope:'Energie | Konzentration | Immunsystem',
   claim:'Ginseng (Panax ginseng) wird traditionell zur Unterstützung von Energie, Ausdauer und geistiger Leistungsfähigkeit eingesetzt.'},
  {id:'matcha',      name:'Matcha / Grüner Tee', type:'bot',dose:200, unit:'mg',step:25, pk:40, nrv:null,softMax:null, maxSafe:null, noUpperLimit:true,
   desc:'Matcha mit L-Theanin. Klarer Fokus.',scope:'Konzentration | Energie',
   claim:'Matcha enthält L-Theanin und Koffein, die zu Konzentration und Wachheit beitragen können.'},
  {id:'moringa_bot', name:'Moringa Botanical',   type:'bot',dose:1000,unit:'mg',step:100,pk:15, nrv:null,softMax:null, maxSafe:null, noUpperLimit:true,
   desc:'Moringa Oleifera – Nährstoffdichte.',scope:'Energie | Immunsystem',
   claim:'Moringa oleifera ist reich an Vitaminen und Mineralstoffen und wird traditionell zur allgemeinen Vitalität eingesetzt.'},
  {id:'rote_beete',  name:'Rote Beete',          type:'bot',dose:2000,unit:'mg',step:100,pk:15, nrv:null,softMax:null, maxSafe:null, noUpperLimit:true,
   desc:'Rote Beete – Ausdauer und Durchblutung.',scope:'Sport | Ausdauer | Energie',
   claim:'Rote Beete enthält natürliche Nitrate und wird traditionell zur Unterstützung der sportlichen Ausdauer verwendet.'},
  {id:'maca',        name:'Maca Pulver',         type:'bot',dose:1500,unit:'mg',step:250,pk:20, nrv:null,softMax:null, maxSafe:null, noUpperLimit:true,
   desc:'Maca aus den Anden – Energiebooster.',scope:'Energie | Libido | Sport',
   claim:'Maca (Lepidium meyenii) wird traditionell zur Steigerung von Energie, Ausdauer und Wohlbefinden eingesetzt.'},
  {id:'mariendistel',name:'Mariendistel Extrakt',type:'bot',dose:400, unit:'mg',step:50, pk:30, nrv:null,softMax:null, maxSafe:null, noUpperLimit:true,
   desc:'Silymarin aus Mariendistel für Leber.',scope:'Leber | Entgiftung',
   claim:'Mariendistel (Silybum marianum) wird traditionell zur Unterstützung der Leberfunktion eingesetzt.'},
  {id:'baldrian',    name:'Baldrian Extrakt',    type:'bot',dose:400, unit:'mg',step:50, pk:25, nrv:null,softMax:600,  maxSafe:600,
   desc:'Baldrian – natürliches Schlafmittel.',scope:'Schlaf | Entspannung',
   claim:'Baldrian wird traditionell zur Unterstützung des Ein- und Durchschlafens sowie zur Förderung von Entspannung eingesetzt.'},
  {id:'cordyceps',   name:'Cordyceps Pilz',      type:'bot',dose:500, unit:'mg',step:50, pk:35, nrv:null,softMax:null, maxSafe:null, noUpperLimit:true,
   desc:'Cordyceps – Sauerstoffverwertung und Ausdauer.',scope:'Sport | Ausdauer | Energie',
   claim:'Cordyceps sinensis wird traditionell zur Unterstützung von Energie, Ausdauer und sportlicher Leistungsfähigkeit eingesetzt.'},
  {id:'schisandra',  name:'Schisandra Beeren',   type:'bot',dose:500, unit:'mg',step:50, pk:30, nrv:null,softMax:null, maxSafe:null, noUpperLimit:true,
   desc:'Schisandra – Adaptogen für Stress und Leber.',scope:'Stress | Konzentration | Leber',
   claim:'Schisandra chinensis wird traditionell als Adaptogen zur Unterstützung von Stressresistenz und Leberfunktion eingesetzt.'},
  {id:'schwarzpfeffer',name:'Schwarzer Pfeffer (Piperin)',type:'bot',dose:5,unit:'mg',step:1,pk:80,nrv:null,softMax:20,maxSafe:20,
   desc:'Piperin steigert Bioverfügbarkeit anderer Wirkstoffe.',scope:'Bioverfügbarkeit',
   claim:'Piperin aus schwarzem Pfeffer steigert die Bioverfügbarkeit von Curcumin um bis zu 2000%.'},
];

// ── UNIFIED DB für Abwärtskompatibilität ─────────────────────────────────────
// Baut eine einheitliche DB aus NUTRIENTS, PLANT_SOURCES und BOTANICALS
// Nutzt ref_nutrients um Nährstoff-Werte in Pflanzliche Quellen einzutragen
function buildDB(){
  // activeIds: set by importCSV, null = alle Zutaten aktiv
  // NUTRIENTS sind immer vollständig — nur plant+bot werden gefiltert
  function isActive(id, type){
    if(type==='nutrient') return true;
    if(!window._activeIds) return true;  // kein Filter gesetzt = alles aktiv
    return window._activeIds.indexOf(id)>=0;
  }

  var db = [];
  
  // Nährstoffe als direkte Zutaten (ohne Rohstoff-Zwischenschicht)
  NUTRIENTS.forEach(function(n){
    if(!isActive(n.id,'nutrient'))return;
    db.push({
      id: n.id, name: n.name, type:'nutrient',
      nutrient: n.name,
      dose: n.nrv || 0,
      unit: n.unit,
      step: n.nrv ? Math.max(n.nrv * 0.05, 0.001) : 1,
      pk: 0,
      nrv: n.nrv,
      softMax: n.softMax,
      maxSafe: n.maxSafe,
      noUpperLimit: n.noUpperLimit || false,
      base_score: n.base_score || 0,
      scope: (n.goals||[]).join(' | '),
      desc: n.claim || '',
      claim: n.claim || '',
      goals: n.goals || [],
      se_def: n.se || {},
      mandatory_conditions: n.mandatory_conditions || [],
    });
  });
  
  // Pflanzliche Quellen mit Nährstoff-Referenz
  PLANT_SOURCES.forEach(function(p){
    if(!isActive(p.id,'plant'))return;
    // Primärer Nährstoff = erster ref_nutrients Eintrag
    var primaryNut = p.ref_nutrients && p.ref_nutrients[0];
    var nutObj = primaryNut ? NUTRIENTS.find(function(n){return n.id===primaryNut.id;}) : null;
    db.push({
      id: p.id, name: p.name, type:'plant',
      nutrient: nutObj ? nutObj.name : null,
      base_score: nutObj ? (nutObj.base_score||0) : 0,
      dose: p.dose,
      unit: p.unit,
      step: p.step,
      pk: p.pk,
      nrv: nutObj ? nutObj.nrv : null,
      softMax: nutObj ? nutObj.softMax : null,
      maxSafe: nutObj ? nutObj.maxSafe : null,
      noUpperLimit: nutObj ? (nutObj.noUpperLimit||false) : false,
      scope: p.scope || '',
      desc: p.desc || '',
      claim: (nutObj ? nutObj.claim : '') || '',
      goals: nutObj ? (nutObj.goals||[]) : [],
      ref_nutrients: p.ref_nutrients || [],
      std: primaryNut ? primaryNut.std : 1,
      se_def: nutObj ? (nutObj.se||{}) : {},
      mandatory_conditions: nutObj ? (nutObj.mandatory_conditions||[]) : [],
    });
  });
  
  // Botanicals
  BOTANICALS.forEach(function(b){
    if(!isActive(b.id,'bot'))return;
    db.push(b);
  });
  
  return db;
}

var DB = buildDB();


// ═══════════════════════════════════════════════════════════════════════════
// SHOPIFY INTEGRATION + AGB + EMAIL
// ═══════════════════════════════════════════════════════════════════════════

// ── Konfiguration ──────────────────────────────────────────────────────────
var SHOPIFY_DOMAIN   = 'biotiva.de';           // Shopify-Domain
var SHOPIFY_PRODUCT_ID = ''; // Shopify Produkt-ID (im Shopify Admin eintragen)
var SHOPIFY_VARIANT_ID = ''; // Shopify Varianten-ID
var INTERNAL_EMAIL   = 'germekoliver@gmail.com';
var EMAILJS_SERVICE  = '';   // EmailJS Service-ID (optional)
var EMAILJS_TEMPLATE = '';   // EmailJS Template-ID (optional)
var EMAILJS_KEY      = '';   // EmailJS Public Key (optional)

// ── AGB-Zustimmung Status ──────────────────────────────────────────────────
var agbAccepted = false;

function toggleAgb(cb){
  agbAccepted = cb.checked;
  var btn = document.getElementById('b-cart-btn-main');
  if(btn){
    btn.style.opacity = agbAccepted ? '1' : '0.5';
    btn.style.cursor  = agbAccepted ? 'pointer' : 'not-allowed';
  }
}

// ── State speichern für Zurück-Button ──────────────────────────────────────
function saveStateForReturn(){
  try {
    var state = {
      ans:  S.ans,
      amt:  S.amt,
      sc:   S.sc,
      step: 'r',
      ts:   Date.now()
    };
    sessionStorage.setItem('biotiva_state', JSON.stringify(state));
  } catch(e){}
}

function restoreState(){
  try {
    var raw = sessionStorage.getItem('biotiva_state');
    if(!raw) return false;
    var state = JSON.parse(raw);
    if(Date.now() - state.ts > 3600000) return false; // 1h timeout
    S.ans  = state.ans;
    S.amt  = state.amt;
    S.sc   = state.sc;
    S.step = 'r';
    agbAccepted = false;
    render();
    return true;
  } catch(e){ return false; }
}

// ── Shopify: Artikel in den Warenkorb ──────────────────────────────────────
function addToShopifyCart(){
  if(!agbAccepted){
    toast('Bitte stimme zunächst den AGB zu.');
    return;
  }

  var rname = S.ans.rezepturname || 'Meine Biotiva Rezeptur';
  var activeItems = DB.filter(function(it){
    return avails[it.id] && !disabled[it.id] && S.amt[it.id] > 0;
  });

  // Build Line Item Properties for Shopify
  var properties = { '_Rezepturname': rname };
  activeItems.forEach(function(it){
    properties[names[it.id]] = fa(S.amt[it.id], it.unit) + ' ' + it.unit + '/Tag';
  });

  // Calculate total monthly weight and price
  var totalG  = activeItems.reduce(function(s,it){return s+toMg(S.amt[it.id],it.unit);},0)/1000*30;
  var totalPr = activeItems.reduce(function(s,it){return s+pd(it);},0)*30;
  properties['_Gesamtmenge (30 Tage)'] = totalG.toFixed(0) + ' g';
  properties['_Rohstoffkosten/Monat']  = '€ ' + totalPr.toFixed(2);
  properties['_Kunden-Email'] = S.ans.email || '';

  saveStateForReturn();

  // Check if Shopify variant ID is configured
  if(SHOPIFY_VARIANT_ID){
    fetch('/cart/add.js', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({
        items:[{
          id: SHOPIFY_VARIANT_ID,
          quantity: 1,
          properties: properties
        }]
      })
    })
    .then(function(r){ return r.json(); })
    .then(function(){
      sendOrderEmail(rname, activeItems);
      window.location.href = '/cart';
    })
    .catch(function(err){
      toast('Fehler beim Hinzufügen zum Warenkorb: ' + err.message);
    });
  } else {
    // Fallback: open cart page with URL params (for testing/embedding)
    sendOrderEmail(rname, activeItems);
    toast('Warenkorb-Integration: Bitte Shopify Variant-ID konfigurieren.');
  }
}

// ── E-Mail an interne Adresse ──────────────────────────────────────────────
function sendOrderEmail(rezepturname, activeItems){
  var rname = rezepturname || S.ans.rezepturname || 'Meine Biotiva Rezeptur';
  var email = S.ans.email || '(keine E-Mail angegeben)';
  var now   = new Date().toLocaleDateString('de-DE', {day:'2-digit',month:'2-digit',year:'numeric'});

  // Build ingredient list
  var ingredientLines = activeItems.map(function(it){
    var line = '• ' + names[it.id] + ': ' + fa(S.amt[it.id],it.unit) + ' ' + it.unit + '/Tag';
    if(it.powderDose && it.nrv){
      var cp = it.powderDose * (S.amt[it.id] / it.nrv);
      line += ' (Pulver: ' + cp.toFixed(1) + ' ' + (it.powderUnit||it.unit) + ')';
    }
    return line;
  }).join('\n');

  var totalG  = activeItems.reduce(function(s,it){return s+toMg(S.amt[it.id],it.unit);},0)/1000;
  var totalPr = activeItems.reduce(function(s,it){return s+pd(it);},0);

  var body = [
    'BIOTIVA – NEUE REZEPTUR-BESTELLUNG',
    '=====================================',
    '',
    'Datum: ' + now,
    'Kunden-E-Mail: ' + email,
    'Rezepturname: ' + rname,
    '',
    'ZUTATENLISTE (Tagesdosis):',
    ingredientLines,
    '',
    'Gesamtmenge/Tag: ' + totalG.toFixed(2) + ' g',
    'Rohstoffpreis/Tag: € ' + totalPr.toFixed(2),
    'Rohstoffpreis/Monat (30 Tage): € ' + (totalPr*30).toFixed(2),
    '',
    'Quiz-Angaben:',
    'Alter: ' + (S.ans.age||'') + ' Jahre',
    'Geschlecht: ' + (S.ans.sex||''),
    'Ernährung: ' + (S.ans.diet||''),
    'Sport: ' + (S.ans.sport||'') + 'x/Woche',
    'Stress: ' + (S.ans.stress||'') + '/5',
    'Ziele: ' + (S.ans.goals||[]).join(', '),
  ].join('\n');

  // Option A: mailto-Link (öffnet lokales E-Mail-Programm)
  var subject = encodeURIComponent('Biotiva Rezeptur: ' + rname + ' | ' + email);
  var bodyEnc = encodeURIComponent(body);
  var mailtoUrl = 'mailto:' + INTERNAL_EMAIL + '?subject=' + subject + '&body=' + bodyEnc;

  // Option B: EmailJS (wenn konfiguriert — kein Backend nötig)
  if(EMAILJS_KEY && typeof emailjs !== 'undefined'){
    emailjs.init(EMAILJS_KEY);
    emailjs.send(EMAILJS_SERVICE, EMAILJS_TEMPLATE, {
      to_email:   INTERNAL_EMAIL,
      rezeptur:   rname,
      kunde_email:email,
      zutaten:    body,
      datum:      now
    }).catch(function(e){console.warn('EmailJS error:',e);});
    return;
  }

  // Fallback: mailto öffnen (automatisch im Hintergrund)
  try {
    var a = document.createElement('a');
    a.href = mailtoUrl;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch(e) { console.warn('mailto failed:', e); }
}

// ── AGB-Text & Warenkorb-Bereich rendern ──────────────────────────────────
function renderCartSection(rname){
  var h = '';

  // AGB-Checkbox
  h += '<div style="background:#f4f8f4;border:1px solid #d0e8d0;border-radius:10px;padding:16px 18px;margin-bottom:16px">';
  h += '<label style="display:flex;align-items:flex-start;gap:10px;cursor:pointer;font-size:12px;color:#3a5a3a;line-height:1.5">';
  h += '<input type="checkbox" id="agb-cb" onchange="toggleAgb(this)" style="margin-top:2px;flex-shrink:0;width:16px;height:16px;accent-color:#1a3318">';
  h += '<span style="font-size:12px;color:#2a4a2a;line-height:1.6">';
  h += 'Ich bestätige, dass mein Produkt ‘Puraveda by Biotiva’ individuell nach meinen persönlichen Angaben hergestellt wird. ';
  h += 'Ich habe die ';
  h += '<a href="https://www.biotiva.de/agb" target="_blank" style="color:#1a3318;font-weight:700">Besonderen Geschäftsbedingungen</a>';
  h += ' sowie die ';
  h += '<a href="https://www.biotiva.de/agb" target="_blank" style="color:#1a3318;font-weight:700">Allgemeinen Geschäftsbedingungen</a>';
  h += ' der Good Organics GmbH gelesen und akzeptiere diese. ';
  h += 'Insbesondere ist mir bekannt, dass gemäß § 312g Abs. 2 Nr. 1 BGB <strong>kein gesetzliches Widerrufsrecht</strong> besteht.';
  h += '</span>';
  h += '</label>';
  h += '</div>';

  // Warenkorb-Button
  h += '<button id="b-cart-btn-main" onclick="addToShopifyCart()" ';
  h += 'style="display:block;width:100%;padding:16px;background:#1a3318;color:#fff;border:none;border-radius:10px;';
  h += 'font-size:16px;font-weight:700;cursor:not-allowed;font-family:inherit;opacity:0.5;transition:opacity .2s">';
  h += '&#128722; &ldquo;' + rname + '&rdquo; in den Warenkorb';
  h += '</button>';

  // Zurück-Button (State-Restore)
  h += '<div style="display:flex;gap:10px;margin-top:10px;justify-content:center">';
  h += '<button class="b-btn b-btn-ghost" style="font-size:12px;padding:8px 16px" ';
  h += 'onclick="S.step=QUIZ.length-1;agbAccepted=false;render()">';
  h += '&#8592; Zutaten anpassen';
  h += '</button>';
  h += '<button class="b-btn b-btn-ghost" style="font-size:12px;padding:8px 16px" onclick="restart()">';
  h += '&#8635; Quiz neu starten';
  h += '</button>';
  h += '</div>';

  return h;
}


var QUIZ=[
  {id:'age',   sec:'Demografie',  type:'range', label:'Wie alt bist du?',min:18,max:80,val:35,unit:'Jahre'},
  {id:'sex',   sec:'Demografie',  type:'single',label:'Geschlecht',opts:['Männlich','Weiblich','Keine Angabe']},
  {id:'bmi',   sec:'Demografie',  type:'single',label:'BMI-Bereich',opts:['Untergewicht','Normal','Übergewicht','Adipositas']},
  {id:'rezepturname',sec:'Dein Profil',type:'text',label:'Wie soll deine Rezeptur heißen?',
   placeholder:'z. B. „Oliver Daily Pack“',
   hint:'Dieser Name erscheint auf deiner personalisierten Tüte.',
   sub:'Gib deiner Mischung einen individuellen Namen'},
  {id:'sport', sec:'Lifestyle',   type:'range', label:'Sport & Bewegung (Tage / Woche)',min:0,max:7,val:2,unit:'Tage'},
  {id:'stress',sec:'Lifestyle',   type:'range', label:'Stresslevel',min:1,max:5,val:2,unit:'/5',lbl:['Ausgeglichen','Sehr hoch']},
  {id:'sun',   sec:'Lifestyle',   type:'single',label:'Wie viel Sonne täglich?',opts:['Täglich > 30 min','Selten (< 30 min)','Kaum / Büro']},
  {id:'sleep', sec:'Lifestyle',   type:'range', label:'Schlafdauer pro Nacht',min:4,max:10,val:7,unit:'h'},
  {id:'smoke', sec:'Lifestyle',   type:'single',label:'Rauchst du?',opts:['Nein','Selten','Ja']},
  {id:'diet',  sec:'Ernährung', type:'single',label:'Ernährungsweise',opts:['Allesesser','Vegetarisch','Vegan']},
  {id:'lacto', sec:'Ernährung', type:'single',label:'Laktoseintoleranz?',opts:['Nein','Ja']},
  {id:'fish',  sec:'Ernährung', type:'range', label:'Fischkonsum (Port./Woche)',min:0,max:7,val:1,unit:'×'},
  {id:'alc',   sec:'Ernährung', type:'range', label:'Alkohol (Port./Woche)',min:0,max:14,val:2,unit:'×'},
  {id:'veg',   sec:'Ernährung', type:'range', label:'Obst & Gemüse (Port./Tag)',min:0,max:10,val:3,unit:'×'},
  {id:'email', sec:'Dein Profil', type:'email', label:'Deine E-Mail-Adresse',
   placeholder:'name@beispiel.de',
   hint:'Für Bestellbestätigung und Rezeptur-Dokumentation.',
   sub:'Wir senden dir deine Rezeptur zu'},
  {id:'gesundheit', sec:'Gesundheit', type:'multi',
   label:'Trifft eine oder mehrere der folgenden Aussagen auf Dich zu?',
   opts:['Ich bin schwanger.',
         'Ich stille aktuell.',
         'Ich nehme regelmäßig Medikamente ein.',
         'Bei mir wurde eine Erkrankung ärztlich diagnostiziert.',
         'Keine der genannten Aussagen trifft auf mich zu.'],
   optional:true},
  {id:'goals', sec:'Meine Ziele', type:'multi', label:'Was möchtest du erreichen?',
   opts:['Energie & Vitalität','Immunsystem stärken','Schlaf verbessern','Sporterholung',
         'Konzentration & Fokus','Knochen & Gelenke','Haut & Schönheit','Haare & Nägel',
         'Stress & Resilienz','Darm & Verdauung','Leber & Entgiftung','Herz & Gefäße']},
];

// ── SCORING ENGINE ────────────────────────────────────────────────────────────

var INTERACTIONS=[
  // Synergien → score-boosting
  {ids:['flechten','sea_lettuce','vitK2'], type:'syn', factor:1.3,
   label:'Vit.D3 + Mg + K2',
   note:'D3 fördert Calcium-Aufnahme, K2 leitet Calcium in Knochen, Mg aktiviert D3 – optimale Knochen-Kombination.'},
  {ids:['moringa','acerola'], type:'syn', factor:1.4,
   label:'Eisen + Vit.C',
   note:'Vitamin C erhöht die Eisen-Bioverfügbarkeit erheblich – eine der am besten belegten Nährstoff-Wechselwirkungen.'},
  {ids:['curcumin_ex','schwarzpfeffer'], type:'syn', factor:2.0,
   label:'Curcumin + Piperin',
   note:'Piperin steigert die Curcumin-Aufnahme deutlich – im gemeinsamen Pulver direkt wirksam.'},
  {ids:['ashwagandha','sea_lettuce'], type:'syn', factor:1.2,
   label:'Ashwagandha + Mg',
   note:'Mg unterstützt Schlaf und Entspannung synergistisch mit Ashwagandha.'},
  {ids:['omega3_algen','hericium'], type:'syn', factor:1.2,
   label:'Omega-3 + Hericium',
   note:'Komplementäre Wirkung für kognitive Funktion und Nervenschutz.'},
  {ids:['cordyceps','rote_beete'], type:'syn', factor:1.3,
   label:'Cordyceps + Rote Beete',
   note:'Kombinierte Ausdauer-Unterstützung durch Sauerstoffverwertung und Nitrat.'},
  {ids:['baldrian','passionsblume'], type:'syn', factor:1.3,
   label:'Baldrian + Passionsblume',
   note:'Klassische Kombination für Schlaf und Entspannung.'},
  {ids:['kurkuma','schwarzpfeffer'], type:'syn', factor:1.8,
   label:'Kurkuma + Piperin',
   note:'Piperin steigert Bioverfügbarkeit des Curcumins in Kurkuma.'},
  // Antagonismen → Dosiswarnung (Dosis der zweiten Zutat wird im Score gesenkt)
  {ids:['guave','moringa'], type:'ant', affectedId:'guave', factor:0.7,
   note:'Zink und Eisen konkurrieren um Transportmoleküle – bei gemeinsamer Einnahme wird Zink-Dosis konservativ gehalten.'},
  {ids:['sea_lettuce','moringa'], type:'ant', affectedId:'sea_lettuce', factor:0.8,
   note:'Magnesium kann die Eisenabsorption bei gleichzeitiger Einnahme reduzieren.'},
];

// ── EVIDENZ-MODELL ─────────────────────────────────────────────────────────────
// Jede Regel dokumentiert: Quelle, Evidenzgrad, Logik, Pflicht-Flag
// Evidenzgrad: A = RCT/Meta-Analyse, B = Kohortenstudie/EFSA-Opinion, C = Expertenkonsens/Tradition
// mandatory: true = Zutat erscheint unabhängig von Zielen wenn Bedingung erfüllt

// ═══════════════════════════════════════════════════════════════════════════
// BIOTIVA SCORING MODELL v3
// 3 Schichten:
//   1. ROHWAREN-BASIS   — NRV, Einheit, softMax aus Rohwarenliste
//   2. EVIDENZ-REGELN   — EVIDENCE Array: signal→gewicht mit Quellennachweis  
//   3. WISSENSCHAFTLICHES SCORING — SE Funktionen: Ist-Situation + Ziele
// ═══════════════════════════════════════════════════════════════════════════

// ── SCHICHT 1: QUIZ-SIGNAL-MAPPING ─────────────────────────────────────────
// Definiert alle auswertbaren Quiz-Signale und ihre möglichen Werte
// Dies ist die "Ist-Situation" des Nutzers

var SIGNALS = {
  age:    { type:'range', desc:'Alter in Jahren' },
  sex:    { type:'single', opts:['Männlich','Weiblich','Keine Angabe'] },
  bmi:    { type:'single', opts:['Untergewicht','Normal','Übergewicht','Adipositas'] },
  sport:  { type:'range', desc:'Sporttage/Woche', min:0, max:7 },
  stress: { type:'range', desc:'Stresslevel 1-5', min:1, max:5 },
  sun:    { type:'single', opts:['Täglich ü30 min','Selten (<30 min)','Kaum / Büro'] },
  sleep:  { type:'range', desc:'Schlafdauer in h', min:4, max:10 },
  smoke:  { type:'single', opts:['Nein','Selten','Ja'] },
  diet:   { type:'single', opts:['Allesesser','Vegetarisch','Vegan','Pescetarisch'] },
  lacto:  { type:'single', opts:['Nein','Ja'] },
  fish:   { type:'range', desc:'Fischmahlzeiten/Woche', min:0, max:7 },
  alc:    { type:'range', desc:'Alkohol Einheiten/Woche', min:0, max:14 },
  veg:    { type:'range', desc:'Portionen Obst/Gemüse/Tag', min:0, max:10 },
  goals:  { type:'multi', desc:'Persönliche Ziele' },
};

// ── SCHICHT 2: EVIDENZ-REGELN ───────────────────────────────────────────────
// Jede Regel: welches Signal → welche Zutat bekommt welches Gewicht
// Basis: peer-reviewed Literatur, EFSA-Opinions, DGE/BfR Empfehlungen

var EVIDENCE_RULES = [
  // VITAMIN D
  {id:'ev_vd_sun1', ingredient:'vit_d', signal:'sun', condition:'kaum',   weight:3.5, grade:'A', mandatory:false,
   source:'EFSA NDA 2016: Cutaneous synthesis requires UVB >290nm; office workers near zero synthesis.',
   rationale:'Büro/Kaum Sonne: keine endogene D3-Synthese → starker Mangel-Marker.'},
  {id:'ev_vd_sun2', ingredient:'vit_d', signal:'sun', condition:'selten', weight:2.0, grade:'A', mandatory:false,
   source:'RKI 2016: 61% der deutschen Bevölkerung Vitamin-D-Mangel im Winter.',
   rationale:'Selten Sonne in DE (47-55°N): erhebliches Defizitrisiko.'},
  {id:'ev_vd_age1', ingredient:'vit_d', signal:'age',  condition:'>50',   weight:2.5, grade:'A', mandatory:false,
   source:'EFSA NDA 2016: Skin synthesis capacity decreases ~50% from age 20 to 70.',
   rationale:'Ab 50: Hautsynthese-Kapazität stark reduziert, Supplementierung empfohlen.'},
  {id:'ev_vd_age2', ingredient:'vit_d', signal:'age',  condition:'>35',   weight:1.0, grade:'B', mandatory:false,
   source:'Holick 2007 (NEJM): Progressive decline in cutaneous synthesis starts around age 35.',
   rationale:'Ab 35: Hautsynthese nimmt graduell ab.'},
  {id:'ev_vd_bmi',  ingredient:'vit_d', signal:'bmi',  condition:'adipositas', weight:2.5, grade:'A', mandatory:false,
   source:'Earthman et al. 2012 (Obesity Reviews): Adipose tissue sequesters Vit D, reduces bioavailability 30-55%.',
   rationale:'Adipositas: Vitamin D im Fettgewebe eingelagert → deutlich erhöhter Bedarf.'},
  {id:'ev_vd_vegan',ingredient:'vit_d', signal:'diet',  condition:'vegan',  weight:1.5, grade:'B', mandatory:true,
   source:'Crowe et al. 2011 (EPIC-Oxford): Vegans show lowest Vitamin D levels of all dietary groups.',
   rationale:'Vegan: keine tierischen D3-Quellen. Pflicht-Supplementierung.'},

  // VITAMIN B12
  {id:'ev_b12_veg',  ingredient:'vit_b12', signal:'diet', condition:'vegan',       weight:9.0, grade:'A', mandatory:true,
   source:'EFSA NDA 2015: B12 found almost exclusively in animal products. High deficiency risk in vegans.',
   rationale:'Vegan: kein B12 aus Nahrung möglich. Höchste Priorität.'},
  {id:'ev_b12_veg2', ingredient:'vit_b12', signal:'diet', condition:'vegetarisch', weight:6.0, grade:'A', mandatory:true,
   source:'Pawlak et al. 2013 (Nutrition Reviews): 52% of vegetarians are B12 deficient.',
   rationale:'Vegetarisch: hohe B12-Mängelrate belegt.'},
  {id:'ev_b12_age',  ingredient:'vit_b12', signal:'age',  condition:'>50',         weight:1.5, grade:'B', mandatory:false,
   source:'EFSA NDA 2015: Atrophic gastritis reduces B12 absorption in older adults.',
   rationale:'Ab 50: reduzierte Magenproduktion → schlechtere B12-Resorption.'},

  // FOLAT
  {id:'ev_fol_female', ingredient:'folat', signal:'sex', condition:'weiblich',   weight:2.0, grade:'A', mandatory:false,
   source:'BfR Stellungnahme 013/2014: Frauen im gebärfähigen Alter 400µg/Tag.',
   rationale:'Frauen: erhöhter Bedarf durch menstruelle Verluste.'},
  {id:'ev_fol_preg',   ingredient:'folat', signal:'sex', condition:'schwanger',  weight:5.0, grade:'A', mandatory:true,
   source:'WHO 2006: Perikonzeptionelle Folsäure zur NTD-Prävention. Grade 1++.',
   rationale:'Schwangerschaft: 400-800µg/Tag präkonzeptionell zwingend.'},

  // OMEGA-3 (DHA/EPA)
  // MAGNESIUM
  {id:'ev_mg_sport', ingredient:'magnesium', signal:'sport', condition:'>=3', weight:2.0, grade:'A', mandatory:false,
   source:'Zhang et al. 2017 (Nutrients): Athletes lose significantly more Mg through sweat (up to 70mg/h).',
   rationale:'Sport ≥3×/Woche: erhebliche Mg-Verluste über Schweiß.'},
  {id:'ev_mg_stress',ingredient:'magnesium', signal:'stress',condition:'>=4', weight:1.8, grade:'B', mandatory:false,
   source:'Pickering et al. 2020 (Nutrients): Chronic stress increases urinary Mg excretion via cortisol.',
   rationale:'Hoher Stress: erhöhte Cortisol-Ausschüttung → vermehrte Mg-Ausscheidung.'},
  {id:'ev_mg_sleep', ingredient:'magnesium', signal:'sleep', condition:'<6',  weight:1.5, grade:'B', mandatory:false,
   source:'Abbasi et al. 2012 (J Res Med Sci): Mg supplementation improves sleep quality.',
   rationale:'Schlaf <6h: Magnesiummangel als mögliche Ursache.'},

  // EISEN
  {id:'ev_fe_vegan', ingredient:'eisen', signal:'diet', condition:'vegan',       weight:3.0, grade:'A', mandatory:true,
   source:'EFSA NDA 2017: Non-heme iron bioavailability 2-20% vs heme iron 15-35%.',
   rationale:'Vegan: nur Non-Häm-Eisen mit schlechterer Bioverfügbarkeit.'},
  {id:'ev_fe_veg',   ingredient:'eisen', signal:'diet', condition:'vegetarisch', weight:2.0, grade:'A', mandatory:false,
   source:'Hunt 2003 (Am J Clin Nutr): Vegetarians have lower iron stores despite adequate intake.',
   rationale:'Vegetarisch: trotz ausreichender Zufuhr oft niedrigere Eisenspeicher.'},
  {id:'ev_fe_female',ingredient:'eisen', signal:'sex',  condition:'weiblich',    weight:1.5, grade:'A', mandatory:false,
   source:'WHO 2001: Women of reproductive age have higher iron requirements due to menstrual losses.',
   rationale:'Frauen: monatliche Eisenverluste erhöhen Bedarf.'},

  // VITAMIN C
  {id:'ev_vc_smoke', ingredient:'vit_c', signal:'smoke', condition:'ja',    weight:2.5, grade:'A', mandatory:false,
   source:'EFSA NDA 2013: Smokers require 35mg/day more Vit C due to oxidative stress.',
   rationale:'Rauchen: Vitamin-C-Verbrauch durch oxidativen Stress +35mg/Tag.'},
  {id:'ev_vc_smoke2',ingredient:'vit_c', signal:'smoke', condition:'selten',weight:1.2, grade:'B', mandatory:false,
   source:'Lykkesfeldt & Poulsen 2010: Even occasional smoking increases Vit C turnover.',
   rationale:'Gelegentliches Rauchen erhöht Vit-C-Bedarf messbar.'},
  {id:'ev_vc_veg',   ingredient:'vit_c', signal:'veg',   condition:'<=2',   weight:1.2, grade:'B', mandatory:false,
   source:'DGE 2017: <2 Portionen Obst/Gemüse/Tag unterschreitet Vit-C-Bedarf.',
   rationale:'Wenig Obst/Gemüse: natürliche Vit-C-Zufuhr wahrscheinlich unter 75mg/Tag.'},

  // JOD
  {id:'ev_iod_vegan',ingredient:'jod', signal:'diet', condition:'vegan',       weight:2.0, grade:'A', mandatory:false,
   source:'Leung et al. 2011 (Thyroid): Vegans have significantly lower urinary iodine.',
   rationale:'Vegan: kein Fisch/Milch → Jodversorgung häufig unzureichend.'},
  {id:'ev_iod_fish', ingredient:'jod', signal:'fish', condition:'<=1',          weight:1.5, grade:'B', mandatory:false,
   source:'BfR 2012: Fisch ist wichtigste natürliche Jodquelle in Deutschland.',
   rationale:'Fisch ≤1×/Woche: natürliche Jodzufuhr <150µg/Tag wahrscheinlich.'},

  // ZINK
  {id:'ev_zn_vegan', ingredient:'zink', signal:'diet', condition:'vegan',       weight:1.5, grade:'A', mandatory:false,
   source:'Hotz & Brown 2004 (Food Nutr Bull): Phytates in plant foods reduce zinc bioavailability 50%.',
   rationale:'Vegan: Phytate-Gehalt reduziert Zinkbioverfügbarkeit erheblich.'},
  {id:'ev_zn_sport', ingredient:'zink', signal:'sport', condition:'>=4',        weight:1.0, grade:'B', mandatory:false,
   source:'Micheletti et al. 2001 (Sports Med): Athletes show higher zinc losses via sweat and urine.',
   rationale:'Intensiver Sport: erhöhte Zinkverluste über Schweiß.'},

  // SELEN
  {id:'ev_se_smoke', ingredient:'selen', signal:'smoke', condition:'ja',   weight:1.5, grade:'B', mandatory:false,
   source:'Combs & Lu 2001 (Cancer): Smoking increases oxidative stress and selenium turnover.',
   rationale:'Rauchen: erhöhter Selenverbrauch als Antioxidans.'},

  // VITAMIN K
  {id:'ev_vk_age',  ingredient:'vit_k', signal:'age',   condition:'>45',  weight:2.0, grade:'A', mandatory:false,
   source:'Knapen et al. 2013 (Osteoporosis Int): Vitamin K2 (MK-7) significantly improves bone strength.',
   rationale:'Ab 45: Knochendichteabnahme beginnt, K2 aktiviert Osteocalcin.'},
  {id:'ev_vk_lacto',ingredient:'vit_k', signal:'lacto', condition:'ja',   weight:0.5, grade:'B', mandatory:false,
   source:'Schurgers et al. 2007 (Blood): Dairy is the primary food source of Vitamin K2.',
   rationale:'Laktoseintoleranz: kein Käse/Milch → reduzierte K2-Aufnahme.'},

  // ASHWAGANDHA
  {id:'ev_ash_stress',ingredient:'ashwagandha', signal:'stress', condition:'>=3', weight:1.5, grade:'A', mandatory:false,
   source:'Chandrasekhar et al. 2012 (Indian J Psych Med): KSM-66 reduces cortisol by 27.9% vs placebo (RCT).',
   rationale:'Stress ≥3: Ashwagandha zeigt signifikante Cortisol-Reduktion in RCT.'},

  // BALDRIAN
  {id:'ev_bal_sleep',ingredient:'baldrian', signal:'sleep', condition:'<6', weight:2.0, grade:'B', mandatory:false,
   source:'Bent et al. 2006 (Am J Medicine): Meta-analysis 16 RCTs: Valerian may improve sleep quality.',
   rationale:'Schlaf <6h: Baldrian zeigt moderate schlaffördernde Wirkung.'},

  // MARIENDISTEL
  {id:'ev_mar_alc', ingredient:'mariendistel', signal:'alc', condition:'>=4', weight:1.5, grade:'B', mandatory:false,
   source:'Abenavoli et al. 2010 (Phytotherapy Research): Silymarin has hepatoprotective effects.',
   rationale:'Alkohol ≥4×/Woche: Silymarin evidenzbasiert hepatoprotektiv.'},

  // CORDYCEPS
  {id:'ev_cor_sport',ingredient:'cordyceps', signal:'sport', condition:'>=4', weight:2.0, grade:'B', mandatory:false,
   source:'Chen et al. 2010 (J Alternative Med): Cordyceps improves VO2max and aerobic capacity.',
   rationale:'Sport ≥4×/Woche: Cordyceps steigert Sauerstoffverwertung.'},

  // CALCIUM
  {id:'ev_ca_lacto', ingredient:'calcium', signal:'lacto', condition:'ja',   weight:2.5, grade:'A', mandatory:false,
   source:'EFSA NDA 2015: Dairy is the primary calcium source; lactose intolerance reduces intake significantly.',
   rationale:'Laktoseintoleranz: Hauptquelle Milchprodukte entfällt.'},
  {id:'ev_ca_age',   ingredient:'calcium', signal:'age',   condition:'>50',  weight:1.5, grade:'A', mandatory:false,
   source:'NIH Consensus 1994: Calcium requirements increase after age 50 due to reduced absorption.',
   rationale:'Ab 50: Calciumabsorption nimmt ab, erhöhter Bedarf.'},

  // KREATIN
  // MELATONIN
  ];

// Lookup-Map für schnellen Zugriff
var EVIDENCE_MAP = {};
EVIDENCE_RULES.forEach(function(ev){
  if(!EVIDENCE_MAP[ev.ingredient]) EVIDENCE_MAP[ev.ingredient]=[];
  EVIDENCE_MAP[ev.ingredient].push(ev);
});

var MANDATORY_INGREDIENTS = EVIDENCE_RULES
  .filter(function(ev){return ev.mandatory;})
  .map(function(ev){return {ingredient:ev.ingredient, signal:ev.signal, condition:ev.condition};});

// ── SCHICHT 3: WISSENSCHAFTLICHES SCORING ───────────────────────────────────
// Berechnet Score für eine Zutat basierend auf:
//   A. Evidenz-Regeln (Ist-Situation → nachgewiesener Bedarf)
//   B. Ziel-Gewichte (persönliche Ziele → Relevanz)
//   C. Basis-Score (universeller Grundbedarf, unabhängig von Situation)

// Ziel-Mapping: Quiz-Option → Score-Schlüssel
var GOAL_MAP = {
  'Energie':        ['Energie & Vitalität','Energie & Vitalitaet'],
  'Immunsystem':    ['Immunsystem stärken','Immunsystem staerken'],
  'Schlaf':         ['Schlaf verbessern'],
  'Sport':          ['Sporterholung'],
  'Konzentration':  ['Konzentration & Fokus'],
  'Knochen':        ['Knochen & Gelenke'],
  'Haut':           ['Haut & Schönheit','Haut & Schoenheit'],
  'Haar':           ['Haare & Nägel','Haare & Naegel'],
  'Stress':         ['Stress & Resilienz'],
  'Darm':           ['Darm & Verdauung'],
  'Leber':          ['Leber & Entgiftung'],
  'Herz':           ['Herz & Gefäße','Herz & Gefaesse'],
};

function hasGoal(ans, goalKey){
  var userGoals = ans.goals || [];
  var patterns = GOAL_MAP[goalKey] || [goalKey];
  return userGoals.some(function(g){
    return patterns.some(function(p){
      return g.toLowerCase().indexOf(p.toLowerCase()) >= 0 ||
             p.toLowerCase().indexOf(g.toLowerCase()) >= 0;
    });
  });
}

function evidenceScore(ingredientId, ans){
  var rules = EVIDENCE_MAP[ingredientId] || [];
  var score = 0;
  rules.forEach(function(ev){
    var val = ans[ev.signal];
    if(val === undefined || val === null) return;
    var vs = typeof val === 'string' ? val.toLowerCase() : val;
    var match = false;
    switch(ev.condition){
      case 'vegan':        match = typeof vs==='string' && vs.indexOf('vegan')>=0; break;
      case 'vegetarisch':  match = typeof vs==='string' && vs.indexOf('vegetarisch')>=0; break;
      case 'weiblich':     match = vs==='weiblich'; break;
      case 'schwanger':    match = typeof vs==='string' && vs.indexOf('schwanger')>=0; break;
      case 'adipositas':   match = typeof vs==='string' && vs.indexOf('adipositas')>=0; break;
      case 'übergewicht':  match = typeof vs==='string' && (vs.indexOf('übergewicht')>=0||vs.indexOf('bergewicht')>=0); break;
      case 'ja':           match = vs==='ja'; break;
      case 'selten':       match = vs==='selten'; break;
      case 'kaum':         match = typeof vs==='string' && (vs.indexOf('kaum')>=0||vs.indexOf('büro')>=0||vs.indexOf('buro')>=0); break;
      default:
        var n = typeof val === 'number' ? val : parseFloat(val);
        if(!isNaN(n)){
          if(ev.condition==='>=5') match=n>=5;
          else if(ev.condition==='>=4') match=n>=4;
          else if(ev.condition==='>=3') match=n>=3;
          else if(ev.condition==='>=2') match=n>=2;
          else if(ev.condition==='>50')  match=n>50;
          else if(ev.condition==='>45')  match=n>45;
          else if(ev.condition==='>40')  match=n>40;
          else if(ev.condition==='>35')  match=n>35;
          else if(ev.condition==='<=2')  match=n<=2;
          else if(ev.condition==='<=1')  match=n<=1;
          else if(ev.condition==='<6')   match=n<6;
          else if(ev.condition==='<5')   match=n<5;
        }
    }
    if(match) score += ev.weight;
  });
  return score;
}

// Gebaut auf allen 3 Schichten
var SE = {};

function buildScoringModel(){
  // ── Nährstoffe & Pflanzliche Quellen ──────────────────────────────────────
  // Format: evidenceScore() + Signal-Gewichte + Goal-Gewichte + Basis

  SE['vit_a']     = function(a){return evidenceScore('vit_a',a)     +w(a,'sun','kaum',1.2,'selten',0.5,0)+(hasGoal(a,'Haut')?1.5:0)+(hasGoal(a,'Immunsystem')?1.0:0);};
  SE['vit_b1']    = function(a){return evidenceScore('vit_b1',a)    +w(a,'alc',function(v){return v>=7;},1.5,function(v){return v>=4;},0.8,0)+w(a,'stress',function(v){return v>=4;},0.5)+(hasGoal(a,'Energie')?1.2:0)+(hasGoal(a,'Konzentration')?0.8:0);};
  SE['vit_b2']    = function(a){return evidenceScore('vit_b2',a)    +w(a,'sport',function(v){return v>=3;},0.8)+w(a,'stress',function(v){return v>=3;},0.5)+(hasGoal(a,'Energie')?1.2:0)+(hasGoal(a,'Haut')?0.8:0);};
  SE['vit_b3']    = function(a){return evidenceScore('vit_b3',a)    +w(a,'alc',function(v){return v>=4;},0.8)+w(a,'stress',function(v){return v>=3;},0.5)+(hasGoal(a,'Energie')?1.0:0)+(hasGoal(a,'Haut')?1.5:0)+(hasGoal(a,'Konzentration')?0.8:0);};
  SE['vit_b5']    = function(a){return evidenceScore('vit_b5',a)    +w(a,'stress',function(v){return v>=3;},1.0)+(hasGoal(a,'Energie')?1.0:0)+(hasGoal(a,'Stress')?1.2:0);};
  SE['vit_b6']    = function(a){return evidenceScore('vit_b6',a)    +w(a,'stress',function(v){return v>=4;},1.0)+w(a,'alc',function(v){return v>=7;},1.2)+(hasGoal(a,'Konzentration')?1.2:0)+(hasGoal(a,'Stress')?1.0:0)+(hasGoal(a,'Energie')?0.8:0);};
  SE['vit_b12']   = function(a){return 3.0+evidenceScore('vit_b12',a)+w(a,'age',function(v){return v>50;},1.5)+(hasGoal(a,'Energie')?1.2:0)+(hasGoal(a,'Konzentration')?0.8:0);};
  SE['biotin']    = function(a){return evidenceScore('biotin',a)    +(hasGoal(a,'Haar')?2.5:0)+(hasGoal(a,'Haut')?1.5:0);};
  SE['folat']     = function(a){return evidenceScore('folat',a)     +(hasGoal(a,'Energie')?0.8:0);};
  SE['vit_c']     = function(a){return evidenceScore('vit_c',a)     +(hasGoal(a,'Immunsystem')?1.5:0)+(hasGoal(a,'Haut')?1.2:0)+(hasGoal(a,'Energie')?0.8:0);};
  SE['vit_d']     = function(a){return 1.5+evidenceScore('vit_d',a) +w(a,'lacto','ja',0.8)+(hasGoal(a,'Immunsystem')?1.5:0)+(hasGoal(a,'Knochen')?1.2:0);};
  SE['vit_e']     = function(a){return evidenceScore('vit_e',a)     +w(a,'smoke','ja',1.5,'selten',0.7,0)+(hasGoal(a,'Sport')?1.2:0)+(hasGoal(a,'Immunsystem')?0.8:0);};
  SE['vit_k']     = function(a){return evidenceScore('vit_k',a)     +(hasGoal(a,'Knochen')?2.5:0);};
  SE['calcium']   = function(a){return evidenceScore('calcium',a)   +(hasGoal(a,'Knochen')?2.0:0);};
  SE['chlorid']   = function(a){return 0.3+(hasGoal(a,'Darm')?0.5:0);};
  SE['chrom']     = function(a){return evidenceScore('chrom',a)     +w(a,'bmi',function(v){return typeof v==='string'&&(v.indexOf('adipositas')>=0||v.indexOf('bergewicht')>=0);},1.5)+(hasGoal(a,'Energie')?0.8:0);};
  SE['eisen']     = function(a){return evidenceScore('eisen',a)     +(hasGoal(a,'Energie')?1.5:0);};
  SE['fluorid']   = function(a){return 0.2;};
  SE['jod']       = function(a){return evidenceScore('jod',a)       +w(a,'fish',function(v){return v<=2;},0.8)+(hasGoal(a,'Energie')?0.8:0)+(hasGoal(a,'Konzentration')?0.8:0);};
  SE['kalium']    = function(a){return evidenceScore('kalium',a)    +w(a,'sport',function(v){return v>=4;},1.5,function(v){return v>=2;},0.8,0)+(hasGoal(a,'Sport')?1.2:0)+(hasGoal(a,'Herz')?1.5:0);};
  SE['kupfer']    = function(a){return evidenceScore('kupfer',a)    +(hasGoal(a,'Immunsystem')?0.8:0)+(hasGoal(a,'Haar')?1.0:0);};
  SE['magnesium'] = function(a){return evidenceScore('magnesium',a) +w(a,'sport',function(v){return v>=2;},1.0)+w(a,'stress',function(v){return v>=3;},1.0)+(hasGoal(a,'Sport')?1.5:0)+(hasGoal(a,'Schlaf')?2.0:0)+(hasGoal(a,'Stress')?1.5:0)+(hasGoal(a,'Knochen')?0.8:0);};
  SE['mangan']    = function(a){return evidenceScore('mangan',a)    +(hasGoal(a,'Knochen')?1.0:0);};
      SE['selen']     = function(a){return evidenceScore('selen',a)     +w(a,'diet','vegan',0.5)+(hasGoal(a,'Immunsystem')?1.2:0)+(hasGoal(a,'Haar')?1.8:0);};
  SE['zink']      = function(a){return evidenceScore('zink',a)      +w(a,'sport',function(v){return v>=3;},0.8)+(hasGoal(a,'Immunsystem')?1.5:0)+(hasGoal(a,'Haut')?1.5:0)+(hasGoal(a,'Haar')?1.5:0);};
                SE['cholin']    = function(a){return evidenceScore('cholin',a)    +w(a,'alc',function(v){return v>=4;},1.5)+(hasGoal(a,'Konzentration')?1.2:0)+(hasGoal(a,'Leber')?1.5:0);};
  SE['glucomannan']= function(a){return evidenceScore('glucomannan',a)+w(a,'bmi',function(v){return typeof v==='string'&&v.indexOf('adipositas')>=0;},2.0)+(hasGoal(a,'Herz')?1.2:0)+(hasGoal(a,'Darm')?1.8:0);};
          SE['proteine']  = function(a){return evidenceScore('proteine',a)  +w(a,'sport',function(v){return v>=3;},2.5,function(v){return v>=2;},1.2,0)+w(a,'diet','vegan',1.5)+(hasGoal(a,'Sport')?3.0:0)+(hasGoal(a,'Knochen')?0.8:0);};
        SE['guarkernmehl']= function(a){return evidenceScore('guarkernmehl',a)+w(a,'bmi',function(v){return typeof v==='string'&&v.indexOf('adipositas')>=0;},1.5)+(hasGoal(a,'Darm')?1.5:0);};
                    
  // ── Pflanzliche Quellen ───────────────────────────────────────────────────
                              SE['chlorella']   = function(a){return evidenceScore('vit_b12',a)  +w(a,'diet','vegan',0.8)+(hasGoal(a,'Darm')?1.5:0)+(hasGoal(a,'Immunsystem')?0.8:0)+w(a,'alc',function(v){return v>=5;},0.5);};
  SE['spirulina']   = function(a){return evidenceScore('eisen',a)    +w(a,'diet','vegan',1.5)+(hasGoal(a,'Energie')?1.2:0)+(hasGoal(a,'Immunsystem')?1.0:0)+(hasGoal(a,'Sport')?0.5:0);};
  SE['acai']        = function(a){return 0.5+w(a,'smoke','ja',1.0,'selten',0.5,0)+(hasGoal(a,'Haut')?1.5:0)+(hasGoal(a,'Energie')?1.0:0);};
              SE['brennnessel'] = function(a){return evidenceScore('eisen',a)    +w(a,'diet','vegan',1.0,'vegetarisch',0.5,0)+(hasGoal(a,'Energie')?0.8:0)+(hasGoal(a,'Knochen')?0.5:0);};
  SE['hanfsamen']   = function(a){return evidenceScore('proteine',a) +w(a,'sport',function(v){return v>=3;},1.0)+w(a,'diet','vegan',1.2)+(hasGoal(a,'Sport')?1.5:0)+(hasGoal(a,'Haar')?0.8:0);};
      
  // ── Botanicals ─────────────────────────────────────────────────────────────
  SE['ashwagandha'] = function(a){return evidenceScore('ashwagandha',a)+w(a,'stress',function(v){return v>=4;},1.0)+w(a,'sleep',function(v){return v<6;},1.0)+(hasGoal(a,'Stress')?2.0:0)+(hasGoal(a,'Schlaf')?1.0:0)+(hasGoal(a,'Sport')?0.5:0);};
  SE['reishi']      = function(a){return 0.5+w(a,'stress',function(v){return v>=3;},0.5)+(hasGoal(a,'Immunsystem')?1.5:0)+(hasGoal(a,'Stress')?1.2:0)+(hasGoal(a,'Schlaf')?0.5:0);};
  SE['hericium']    = function(a){return 0.5+w(a,'age',function(v){return v>40;},0.5)+(hasGoal(a,'Konzentration')?2.0:0)+(hasGoal(a,'Stress')?1.0:0);};
  SE['kurkuma']     = function(a){return 0.5+w(a,'sport',function(v){return v>=3;},0.5)+(hasGoal(a,'Knochen')?1.5:0)+(hasGoal(a,'Immunsystem')?0.8:0)+(hasGoal(a,'Darm')?0.8:0);};
  SE['ginseng']     = function(a){return 0.5+w(a,'age',function(v){return v>50;},0.8)+(hasGoal(a,'Energie')?1.5:0)+(hasGoal(a,'Konzentration')?1.0:0)+(hasGoal(a,'Immunsystem')?0.8:0);};
  SE['matcha']      = function(a){return 0.5+(hasGoal(a,'Konzentration')?1.5:0)+(hasGoal(a,'Energie')?1.0:0)+(hasGoal(a,'Immunsystem')?0.5:0);};
  SE['moringa_bot'] = function(a){return 0.5+w(a,'diet','vegan',1.0)+(hasGoal(a,'Energie')?1.2:0)+(hasGoal(a,'Immunsystem')?0.8:0);};
  SE['rote_beete']  = function(a){return 0.5+w(a,'sport',function(v){return v>=3;},1.0)+(hasGoal(a,'Sport')?1.5:0)+(hasGoal(a,'Energie')?0.8:0);};
  SE['maca']        = function(a){return 0.5+w(a,'stress',function(v){return v>=3;},0.8)+(hasGoal(a,'Energie')?1.5:0)+(hasGoal(a,'Sport')?1.2:0);};
  SE['mariendistel']= function(a){return evidenceScore('mariendistel',a)+w(a,'alc',function(v){return v>=7;},2.0,function(v){return v>=4;},0.5,0)+(hasGoal(a,'Leber')?2.5:0)+(hasGoal(a,'Darm')?0.5:0);};
  SE['baldrian']    = function(a){return evidenceScore('baldrian',a) +w(a,'sleep',function(v){return v<6;},1.0)+(hasGoal(a,'Schlaf')?2.5:0)+(hasGoal(a,'Stress')?1.0:0);};
      SE['cordyceps']   = function(a){return evidenceScore('cordyceps',a)+w(a,'sport',function(v){return v>=4;},1.0,function(v){return v>=2;},0.5,0)+(hasGoal(a,'Sport')?2.0:0)+(hasGoal(a,'Energie')?1.2:0);};
  SE['schisandra']  = function(a){return 0.5+w(a,'stress',function(v){return v>=3;},1.0)+(hasGoal(a,'Stress')?1.5:0)+(hasGoal(a,'Konzentration')?1.0:0)+(hasGoal(a,'Leber')?1.0:0);};
  SE['schwarzpfeffer']= function(a){var hC=!disabled['curcumin_ex']&&avails['curcumin_ex'];var hK=!disabled['kurkuma']&&avails['kurkuma'];return (hC||hK)?3.0:0.1;};

  // Fallback für alle nicht explizit definierten IDs (z.B. neue per CSV)
  DB.forEach(function(it){
    if(!SE[it.id]){
      SE[it.id]=function(itRef){ return function(a){
        var score=evidenceScore(itRef.id,a);
        (itRef.goals||[]).forEach(function(gk){if(hasGoal(a,gk))score+=1.0;});
        return score;
      };}(it);
    }
  });
}
buildScoringModel();



// ── HELPERS ───────────────────────────────────────────────────────────────────
function w(ans,qid,c1,v1,c2,v2,def){
  if(def===undefined)def=0;
  var raw=ans[qid];if(raw===undefined)return 0;
  var val=typeof raw==='string'?raw.toLowerCase():raw;
  if(typeof c1==='function'){if(c1(val))return v1;}
  else if(c1&&val.toString().toLowerCase().indexOf(c1.toLowerCase())>=0)return v1;
  if(typeof c2==='function'){if(c2(val))return v2;}
  else if(c2&&val.toString().toLowerCase().indexOf(c2.toLowerCase())>=0)return v2;
  return def;
}
function g(ans,key,v,def){
  if(def===undefined)def=0;
  var gs=ans.goals||[];
  return gs.some(function(x){return x.toLowerCase().indexOf(key.toLowerCase())>=0;})?v:def;
}
function toMg(a,u){return u==='g'?a*1000:u==='µg'?a/1000:a;}
function fa(v,u){
  if(u==='g')return v<10?v.toFixed(2):v.toFixed(1);
  if(v<1)return v.toFixed(3);
  if(v<10)return v.toFixed(1);
  return Math.round(v).toLocaleString('de-DE');
}

// ── STATE ─────────────────────────────────────────────────────────────────────
var prices={},avails={},disabled={},names={},descs={},claims={};
DB.forEach(function(it){
  prices[it.id]=it.pk;
  avails[it.id]=true;
  disabled[it.id]=false;
  names[it.id]=it.name;
  descs[it.id]=it.desc||'';
  claims[it.id]=it.claim||'';
});

// ── PERSISTENCE ───────────────────────────────────────────────────────────────
var STORE_KEY='biotiva_admin_v4';
function saveAdmin(){
  var data={prices:prices,avails:avails,names:names,descs:descs,claims:claims};
  try{localStorage.setItem(STORE_KEY,JSON.stringify(data));}catch(e){}
}
function loadAdmin(){
  try{
    var raw=localStorage.getItem(STORE_KEY);
    if(!raw)return;
    var data=JSON.parse(raw);
    ['prices','avails','names','descs','claims'].forEach(function(field){
      if(!data[field])return;
      Object.keys(data[field]).forEach(function(k){
        if(field==='prices'&&prices.hasOwnProperty(k))prices[k]=data[field][k];
        else if(field==='avails'&&avails.hasOwnProperty(k))avails[k]=data[field][k];
        else if(field==='names'&&names.hasOwnProperty(k)){names[k]=data[field][k];var it=DB.find(function(x){return x.id===k;});if(it)it.name=data[field][k];}
        else if(field==='descs'&&descs.hasOwnProperty(k))descs[k]=data[field][k];
        else if(field==='claims'&&claims.hasOwnProperty(k))claims[k]=data[field][k];
      });
    });
  }catch(e){}
}
function clearAdmin(){
  try{localStorage.removeItem(STORE_KEY);}catch(e){} window._activeIds=null;
  DB.forEach(function(it){prices[it.id]=it.pk;avails[it.id]=true;names[it.id]=it.name;descs[it.id]=it.desc||'';claims[it.id]=it.claim||'';});
  if(adminOpen)renderAdmin();
  showSave();
}
loadAdmin();

var S={step:0,ans:{},sc:{},amt:{},done:false};

// ── CORE FUNCTIONS ────────────────────────────────────────────────────────────
function pd(it){if(!avails[it.id]||disabled[it.id]||!prices[it.id])return 0;return prices[it.id]*toMg(S.amt[it.id],it.unit)/1e6;}
function powderMg(it){var nMg=toMg(S.amt[it.id],it.unit);if(!it.std||it.std>=0.999)return nMg;return nMg/it.std;}
function powderG(it){return powderMg(it)/1000;}
function nrvP(it){
  if(!it.nrv) return null;
  var amt = S.amt[it.id];
  // Pflanzliche Quelle: Nährstoffmenge = Pulvermenge × Standardisierungsgrad
  if(it.type==='plant' && it.ref_nutrients && it.ref_nutrients.length>0){
    var primaryStd = it.ref_nutrients[0].std || it.std || 1;
    var nutrientAmt = amt * primaryStd;  // mg Nährstoff im Pulver
    // NRV des referenzierten Nährstoffs holen
    var refNut = NUTRIENTS.find(function(n){return n.id===it.ref_nutrients[0].id;});
    var refNrv = refNut ? refNut.nrv : it.nrv;
    return refNrv ? (nutrientAmt / refNrv) * 100 : null;
  }
  return (amt / it.nrv) * 100;
}

// Apply interaction factors to computed scores (Punkt 5: Wechselwirkungen im Scoring)
function applyInteractions(sc){
  var activeIds=Object.keys(sc).filter(function(k){return (sc[k]||0)>0&&avails[k]&&!disabled[k];});
  INTERACTIONS.forEach(function(intr){
    var relevant=intr.ids.filter(function(id){return activeIds.indexOf(id)>=0;});
    if(relevant.length<intr.ids.length)return; // not all active
    if(intr.type==='syn'){
      intr.ids.forEach(function(id){
        if(sc[id]!==undefined)sc[id]=Math.min(sc[id]*intr.factor,10);
      });
    } else if(intr.type==='ant'&&intr.affectedId){
      if(sc[intr.affectedId]!==undefined)sc[intr.affectedId]*=intr.factor;
    }
  });
  return sc;
}

function calcSc(){
  var sc={};
  Object.keys(SE).forEach(function(k){try{sc[k]=Math.min(SE[k](S.ans)||0,10);}catch(e){sc[k]=0;}});
  return applyInteractions(sc);
}

function initAmt(sc){
  // Check all mandatory rules against current answers
  var mandatoryIds={};
  // MANDATORY_INGREDIENTS from EVIDENCE_RULES (mandatory:true)
  MANDATORY_INGREDIENTS.forEach(function(ev){
    var val=S.ans[ev.signal];
    if(val===undefined)return;
    var vs=typeof val==='string'?val.toLowerCase():val;
    var match=false;
    if(ev.condition==='vegan'       && vs.indexOf('vegan')>=0)      match=true;
    if(ev.condition==='vegetarisch' && vs.indexOf('vegetarisch')>=0) match=true;
    if(ev.condition==='schwanger'   && vs.indexOf('schwanger')>=0)  match=true;
    if(ev.condition==='adipositas'  && vs.indexOf('adipositas')>=0) match=true;
    if(match) mandatoryIds[ev.ingredient]=true;
  });
  // Also from NUTRIENTS.mandatory_conditions
  DB.forEach(function(it){
    (it.mandatory_conditions||[]).forEach(function(mc){
      var val=S.ans[mc.signal];
      if(val===undefined)return;
      var vs=typeof val==='string'?val.toLowerCase():val;
      var match=false;
      if(mc.condition==='vegan'       && vs.indexOf('vegan')>=0)       match=true;
      if(mc.condition==='vegetarisch' && vs.indexOf('vegetarisch')>=0) match=true;
      if(mc.condition==='weiblich'    && vs==='weiblich')               match=true;
      if(mc.condition==='schwanger'   && vs.indexOf('schwanger')>=0)   match=true;
      if(match) mandatoryIds[it.id]=true;
    });
  });

  DB.forEach(function(it){
    if(!avails[it.id]||disabled[it.id]){S.amt[it.id]=0;return;}
    var score=sc[it.id]||0;
    var isMandatory=!!mandatoryIds[it.id];
    if(score<=0&&!isMandatory){S.amt[it.id]=0;return;}
    var scoreFactor=0.4+0.6*(Math.min(score,10)/10);
    var raw=parseFloat((it.dose*scoreFactor).toFixed(6));
    // softMax-Logik: für Pflanzliche Quellen Nährstoff-Anteil berücksichtigen
    var effectiveSoftMax=it.softMax;
    if(it.type==='plant'&&it.ref_nutrients&&it.ref_nutrients.length>0){
      var pStd=it.ref_nutrients[0].std||it.std||1;
      var refN=NUTRIENTS.find(function(n){return n.id===it.ref_nutrients[0].id;});
      if(refN&&refN.nrv){
        // Standard-Empfehlung: 100% NRV als Obergrenze
        effectiveSoftMax=refN.nrv/pStd;
      }
      if(refN&&refN.softMax){
        // Sicherheitsgrenze: hardcap auf softMax des Nährstoffs
        var hardMax=refN.softMax/pStd;
        effectiveSoftMax=effectiveSoftMax?Math.min(effectiveSoftMax,hardMax):hardMax;
      }
    }
    if(effectiveSoftMax!==null&&effectiveSoftMax!==undefined){raw=Math.min(raw,effectiveSoftMax);}
    raw=Math.max(raw,it.step);
    if(isMandatory){raw=Math.max(raw,it.nrv||it.step);}
    S.amt[it.id]=raw;
  });
}

// Check if amount exceeds BfR/EFSA guidance
function checkLimit(it){
  var amt=S.amt[it.id];
  // Hard cap: user cannot exceed maxSafe
  if(it.maxSafe!==null&&it.maxSafe!==undefined&&amt>it.maxSafe){return{blocked:true,max:it.maxSafe,unit:it.unit};}
  // Soft warning: approaching softMax
  if(it.softMax!==null&&it.softMax!==undefined&&amt>it.softMax*0.9){return{warn:true,max:it.softMax,unit:it.unit};}
  return null;
}

// ── ACTIONS ───────────────────────────────────────────────────────────────────
function adj(id,d){
  if(!avails[id]||disabled[id])return;
  var it=DB.find(function(x){return x.id===id;});
  var nv=Math.max(it.step,parseFloat((S.amt[id]+d*it.step).toFixed(6)));
  // Hard cap: maxSafe of ingredient or ref nutrient
  var hardMax=it.maxSafe;
  if(!hardMax&&it.type==='plant'&&it.ref_nutrients&&it.ref_nutrients.length>0){
    var rn=NUTRIENTS.find(function(n){return n.id===it.ref_nutrients[0].id;});
    if(rn&&rn.maxSafe){
      var pStd2=it.ref_nutrients[0].std||it.std||1;
      hardMax=rn.maxSafe/pStd2;
    }
  }
  if(hardMax!==null&&hardMax!==undefined){nv=Math.min(nv,hardMax);}
  S.amt[id]=nv;
  render();
}
function toggleDisable(id){
  disabled[id]=!disabled[id];
  if(disabled[id]){S.amt[id]=0;}
  else{var it=DB.find(function(x){return x.id===id;});var sc=Math.min(S.sc[it.id]||0,10);var raw=Math.max(parseFloat((it.dose*(0.4+0.6*(sc/10))).toFixed(6)),it.step);if(it.softMax)raw=Math.min(raw,it.softMax);S.amt[id]=raw;}
  render();
}
function pick(qid,val){S.ans[qid]=val;setTimeout(function(){if(S.step<QUIZ.length-1){S.step++;render();}},210);}
function toggle(val,qid){
  var key=qid||'goals';
  if(!S.ans[key])S.ans[key]=[];
  var i=S.ans[key].indexOf(val);
  if(i>-1){S.ans[key].splice(i,1);}
  else{
    if(val.indexOf('Keine')>=0){S.ans[key]=[];}
    else{S.ans[key]=S.ans[key].filter(function(v){return v.indexOf('Keine')<0;});}
    S.ans[key].push(val);
  }
  render();
}
function rng(qid,v){S.ans[qid]=+v;render();}
function next(){
  if(S.step===QUIZ.length-1){
    S.sc=calcSc();initAmt(S.sc);
    // Show flower loader for 3.5s
    var app=document.getElementById('b-app');
    if(app) app.innerHTML=renderLoader();
    window.scrollTo({top:0,behavior:'smooth'});
    setTimeout(function(){
      S.step='r';
      render();
      window.scrollTo({top:0,behavior:'smooth'});
    },5000);
  } else {
    S.step++;
    render();
    window.scrollTo({top:0,behavior:'smooth'});
  }
}
function back(){if(S.step>0&&S.step!=='r'){S.step--;render();}}
function restart(){S.step=0;S.ans={};S.sc={};S.amt={};S.done=false;render();}
function updateStd(id,val){var it=DB.find(function(x){return x.id===id;});if(!it)return;var n=parseFloat((val||'').replace(',','.').replace('%',''));if(!isNaN(n)&&n>0)it.std=(n>1?n/100:n);saveAdmin();showSave();}
function updatePrice(id,val){prices[id]=parseFloat(val)||0;saveAdmin();showSave();}
function updateName(id,val){var it=DB.find(function(x){return x.id===id;});if(it&&val.trim()){it.name=val.trim();names[id]=val.trim();}saveAdmin();showSave();}
function updateDesc(id,val){descs[id]=val;saveAdmin();showSave();}
function updateClaim(id,val){claims[id]=val;saveAdmin();showSave();}
function toggleAvail(id){
  avails[id]=!avails[id];var av=avails[id];
  var btn=document.getElementById('avbtn-'+id);
  var row=document.getElementById('arow-'+id);
  var inp=document.getElementById('price-'+id);
  var st=document.getElementById('avstat-'+id);
  if(btn)btn.className='b-avail-toggle '+(av?'on':'off');
  if(row)row.className=av?'':'b-unavail-row';
  if(inp)inp.disabled=!av;
  if(st){st.textContent=av?'Verfügbar':'Nicht verfügbar';st.style.color=av?'#3a6a3a':'#c0392b';}
  saveAdmin();showSave();
}
function showSave(){var b=document.getElementById('saveBadge');if(!b)return;b.classList.add('show');clearTimeout(window._st);window._st=setTimeout(function(){b.classList.remove('show');},2500);}
function toast(msg){var t=document.getElementById('b-toast');if(!t)return;t.textContent=msg;t.classList.add('show');setTimeout(function(){t.classList.remove('show');},3800);}

function cart(){
  var rname=S.ans.rezepturname||'Meine Biotiva Rezeptur';
  var email=S.ans.email||'';
  var items=DB.filter(function(it){return avails[it.id]&&!disabled[it.id]&&S.amt[it.id]>0;}).map(function(it){
    return{id:it.id,name:names[it.id]+(it.nutrient?' ('+it.nutrient+')':' (Botanical)'),
      daily_dose:fa(S.amt[it.id],it.unit)+' '+it.unit,
      monthly_g:(toMg(S.amt[it.id],it.unit)/1000*30).toFixed(2)+' g',
      price_per_day:'€ '+pd(it).toFixed(2),desc:descs[it.id]};
  });
  var payload={store:'https://www.biotiva.de',rezeptur_name:rname,customer_email:email,bag_label:rname,
    note:'Pers. Rezeptur: '+rname+(email?' | '+email:''),items:items,
    bag_print:{line1:rname,line2:'Personalisierte Tagesdosis',line3:'biotiva.de – 100% Organic'}};
  console.log('[Biotiva Shopify]',JSON.stringify(payload,null,2));
  S.done=true;render();
  toast('"'+rname+'" wurde in den Warenkorb gelegt!');
  setTimeout(function(){window.open('https://www.biotiva.de/cart','_blank');},900);
}

// ── CLAIM SUMMARY TEXT (Punkt 2) ──────────────────────────────────────────────
// Generates a flowing text based on goals + active ingredients with their EU claims
function buildClaimSummary(){
  var goals=S.ans.goals||[];
  var sex=(S.ans.sex||'').toLowerCase();
  var age=S.ans.age||35;
  var diet=(S.ans.diet||'').toLowerCase();
  var stress=S.ans.stress||2;
  var sleep=S.ans.sleep||7;
  var sport=S.ans.sport||0;

  // Collect active ingredients with their claims
  var activeWithClaims=DB.filter(function(it){
    return !disabled[it.id]&&avails[it.id]&&S.amt[it.id]>0&&claims[it.id];
  });

  if(!activeWithClaims.length)return '';

  // Build context sentence from quiz answers
  var contextParts=[];
  if(goals.length){
    var goalStr=goals.slice(0,3).map(function(g){return g.toLowerCase();}).join(', ');
    contextParts.push('Du hast als Ziele '+goalStr+' angegeben');
  }
  if(diet.indexOf('vegan')>=0)contextParts.push('du ernährst dich vegan');
  else if(diet.indexOf('vegetarisch')>=0)contextParts.push('du ernährst dich vegetarisch');
  if(stress>=4)contextParts.push('dein Stresslevel ist erhöht');
  if(sleep<6)contextParts.push('du schläfst weniger als 6 Stunden');
  if(sport>=4)contextParts.push('du bist sportlich sehr aktiv');

  var contextSentence=contextParts.length?contextParts.join(', ')+'. ':
    'Auf Basis deiner persönlichen Angaben ';

  // Group claims by goal relevance
  var claimLines=activeWithClaims.slice(0,8).map(function(it){
    return names[it.id]+': '+claims[it.id];
  });

  var out='<div style="padding:14px 16px;background:#f4f8f4;border-left:3px solid #3a6a3a;border-radius:0 8px 8px 0;font-size:12px;color:#2a4a2a;line-height:1.7;margin-bottom:14px">';
  out+='<div style="font-weight:700;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#5a8a5a;margin-bottom:6px">Wissenschaftliche Grundlage deiner Rezeptur</div>';
  out+='<p style="margin-bottom:8px">'+contextSentence;
  out+='Deine Rezeptur wurde auf Basis dieser Ausgangslage zusammengestellt. ';
  out+='Die nachfolgenden Aussagen sind gemäß EU-Verordnung Nr. 432/2012 als Health Claims zugelassen und beschreiben die physiologischen Wirkungen der enthaltenen Nährstoffe:</p>';
  out+='<ul style="list-style:none;padding:0;margin:0">';
  claimLines.forEach(function(line){
    out+='<li style="padding:3px 0;border-bottom:1px solid #d8e8d8;display:flex;gap:6px"><span style="color:#3a6a3a;flex-shrink:0">&#10003;</span><span>'+line+'</span></li>';
  });
  out+='</ul>';
  out+='<p style="margin-top:8px;font-size:10px;color:#7a9a7a">Quelle: Verordnung (EU) Nr. 432/2012 – Liste der zugelassenen gesundheitsbezogenen Angaben über Lebensmittel. Diese Angaben dürfen nur für Zutaten verwendet werden, die den festgelegten Mengenbedingungen entsprechen.</p>';
  out+='</div>';
  return out;
}

// ── ADMIN ─────────────────────────────────────────────────────────────────────


var csvErrors=[];

function parseCSV(text){
  var lines=text.replace(/\r\n/g,'\n').replace(/\r/g,'\n').split('\n');
  if(!lines.length)return[];
  var sep=lines[0].split(';').length>lines[0].split(',').length?';':',';
  var headers=splitCSVLine(lines[0],sep).map(function(h){
    return h.trim().toLowerCase().replace(/[^a-z0-9_]/g,'');
  });
  var rows=[];
  for(var i=1;i<lines.length;i++){
    var line=lines[i].trim();
    if(!line)continue;
    var cols=splitCSVLine(line,sep);
    var obj={};
    headers.forEach(function(h,j){obj[h]=(cols[j]||'').trim().replace(/^["']|["']$/g,'');});
    rows.push(obj);
  }
  return rows;
}

function splitCSVLine(line,sep){
  var result=[],cur='',inQ=false;
  for(var i=0;i<line.length;i++){
    var ch=line[i];
    if(ch==='"'&&!inQ){inQ=true;continue;}
    if(ch==='"'&&inQ){inQ=false;continue;}
    if(ch===sep&&!inQ){result.push(cur);cur='';continue;}
    cur+=ch;
  }
  result.push(cur);
  return result;
}

function parseNum(v){
  var n=parseFloat((v||'').toString().replace(',','.'));
  return isNaN(n)?null:n;
}

function importCSV(csvText){
  csvErrors=[];
  var rows=parseCSV(csvText);
  var added=0,updated=0,skipped=0,removed=0;

  // Collect valid IDs from the upload
  var uploadedIds=[];
  rows.forEach(function(row){
    if(row.id&&row.name) uploadedIds.push(row.id);
  });

  // Set active plant+bot IDs for this session
  var plantBotIds=uploadedIds.filter(function(id){
    var row=rows.find(function(r){return r.id===id;});
    return row&&(row.type==='plant'||row.type==='bot');
  });
  window._activeIds=plantBotIds;
  removed = DB.filter(function(it){return uploadedIds.indexOf(it.id)<0;}).length;

  // Rebuild DB with only the uploaded IDs active
  var savedPrices={};
  Object.keys(prices).forEach(function(k){savedPrices[k]=prices[k];});
  DB.length=0;
  buildDB().forEach(function(it){DB.push(it);});
  // Reset ALL avails to false (including items removed from DB)
  Object.keys(avails).forEach(function(k){ avails[k]=false; });
  // Restore prices/avails/names for surviving items
  DB.forEach(function(it){
    if(savedPrices[it.id]!==undefined)prices[it.id]=savedPrices[it.id];
    // nutrients always available; plant/bot only if in upload
    if(it.type==='nutrient'||uploadedIds.indexOf(it.id)>=0){
      avails[it.id]=true;
    }
    if(disabled[it.id]===undefined)disabled[it.id]=false;
    if(!names[it.id])names[it.id]=it.name;
  });

  rows.forEach(function(row,i){
    var lineNum=i+2;
    if(!row.id||!row.name){
      csvErrors.push('Zeile '+lineNum+': id oder name fehlt.');
      skipped++;return;
    }
    var type=(row.type||'').toLowerCase();
    if(type!=='plant'&&type!=='bot'&&type!=='nutrient'){
      csvErrors.push('Zeile '+lineNum+' ('+row.id+'): type muss plant, bot oder nutrient sein.');
      skipped++;return;
    }
    var dose=parseNum(row.dose);
    if(dose===null){
      csvErrors.push('Zeile '+lineNum+' ('+row.id+'): dose fehlt oder ungültig.');
      skipped++;return;
    }
    var step=parseNum(row.step)||10;
    // Sanity check: if step is absurdly large (Excel Tausender corruption), recalculate
    var refDose=dose||nrv||1;
    if(step>refDose*100) step=parseFloat((Math.max(refDose*0.05,0.001)).toFixed(6));
    var pk=parseNum(row.pk)||0;
    var nrv=parseNum(row.nrv);
    var softMax=parseNum(row.softmax);
    var maxSafe=parseNum(row.maxsafe);
    var unit=row.unit||'mg';
    var existing=DB.find(function(x){return x.id===row.id;});
    if(existing){
      existing.name=row.name;
      if(row.nutrient!==undefined)existing.nutrient=row.nutrient||null;
      existing.dose=dose;existing.unit=unit;existing.step=step;existing.pk=pk;
      existing.nrv=nrv;existing.softMax=softMax;existing.maxSafe=maxSafe;
      var sv5=parseFloat((row.std||'').replace('%','').replace(',','.'));if(!isNaN(sv5)&&sv5>0)existing.std=(sv5>1?sv5/100:sv5);
      if(row.scope)existing.scope=row.scope.replace(/\|/g,',').trim();
      names[row.id]=row.name;
      if(row.desc!==undefined&&row.desc!=='')descs[row.id]=row.desc;
      if(row.claim!==undefined&&row.claim!=='')claims[row.id]=row.claim;
      prices[row.id]=pk;
      updated++;
    }else{
      DB.push({
        id:row.id,name:row.name,type:type,nutrient:row.nutrient||null,
        dose:dose,unit:unit,step:step,pk:pk,nrv:nrv,
        softMax:softMax,maxSafe:maxSafe,noUpperLimit:false,
        std:(function(){var sv6=parseFloat((row.std||'').replace('%','').replace(',','.'));return(!isNaN(sv6)&&sv6>0)?(sv6>1?sv6/100:sv6):1;})(),
        scope:(row.scope||'').replace(/\|/g,',').trim(),
        desc:row.desc||'',claim:row.claim||'',goals:[]
      });
      names[row.id]=row.name;
      descs[row.id]=row.desc||'';
      claims[row.id]=row.claim||'';
      prices[row.id]=pk;
      avails[row.id]=true;
      disabled[row.id]=false;
      added++;
    }
  });
  saveAdmin();
  var msg='Importiert: '+added+' neu, '+updated+' aktualisiert, '+removed+' entfernt';
  if(skipped)msg+=', '+skipped+' übersprungen';
  if(csvErrors.length)msg+=' — '+csvErrors.length+' Hinweis(e) unten';
  // Rebuild SE for any new items
  DB.forEach(function(it){if(!SE[it.id]){SE[it.id]=function(a){var score=calcScoreFromEvidence(it.id,a);var userGoals=a.goals||[];(it.goals||[]).forEach(function(gk){if(userGoals.some(function(g){return g.toLowerCase().indexOf(gk.toLowerCase())>=0;})){score+=1.0;}});return score;};}});
  return msg;
}

function handleCSVFile(input){
  var file=input.files[0];
  if(!file)return;
  var reader=new FileReader();
  reader.onload=function(e){
    var result=importCSV(e.target.result);
    var status=document.getElementById('csv-status');
    var errBox=document.getElementById('csv-errors');
    if(status){
      status.textContent=result;
      status.style.color=csvErrors.length?'#c0392b':'#3a6a3a';
      status.style.display='block';
    }
    if(errBox){
      errBox.innerHTML=csvErrors.length
        ?('<ul style="margin:6px 0 0;padding-left:16px">'
          +csvErrors.map(function(e){return'<li>'+e+'</li>';}).join('')
          +'</ul>')
        :'';
    }
    renderAdmin();
    if(S.step==='r'){S.sc=calcSc();initAmt(S.sc);render();}
  };
  reader.readAsText(file,'UTF-8');
}

function exportCSV(){
  var header='id;name;type;nutrient;dose;unit;step;pk;nrv;softMax;maxSafe;noUpperLimit;std;powderDose;powderUnit;scope;desc;claim';
  var rows=DB.map(function(it){
    function esc(s){return'"'+(s||'').replace(/"/g,'""').replace(/\n/g,' ')+'"';}
    return[
      it.id,
      esc(names[it.id]||it.name),
      it.type,
      it.nutrient||'',
      it.dose,it.unit,it.step,
      prices[it.id]||0,
      it.nrv||'',
      it.softMax!==null&&it.softMax!==undefined?it.softMax:'',
      it.maxSafe!==null&&it.maxSafe!==undefined?it.maxSafe:'',
      it.noUpperLimit?'true':'',
      it.std?Math.round(it.std*10000)/100+'%':'100%',
      (it.std&&it.std<0.999)?+(toMg(it.dose,it.unit)/it.std/1000).toFixed(4):'',
      (it.std&&it.std<0.999)?(it.unit==='g'?'g':'mg'):'',
      esc((it.scope||'').replace(/,/g,'|')),
      esc(descs[it.id]||''),
      esc(claims[it.id]||'')
    ].join(';');
  });
  var csv=header+'\n'+rows.join('\n');
  var blob=new Blob(['﻿'+csv],{type:'text/csv;charset=utf-8'});
  var url=URL.createObjectURL(blob);
  var a=document.createElement('a');
  a.href=url;
  a.download='biotiva_rohwaren.csv';
  a.click();
  URL.revokeObjectURL(url);
}

var adminOpen=false;
var adminTab='plant';
function toggleAdmin(){
  adminOpen=!adminOpen;
  document.getElementById('adminToggle').className='b-admin-toggle'+(adminOpen?' active':'');
  var p=document.getElementById('admin-panel');
  p.style.display=adminOpen?'block':'none';
  if(adminOpen)renderAdmin();
}
function switchAdminTab(tab){adminTab=tab;renderAdmin();}


function renderAdmin(){
  var items=adminTab==='csv'?[]:DB.filter(function(x){
    return adminTab==='plant'?(x.type==='plant'||x.type==='nutrient'):(x.type==='bot');
  });

  var rows='';
  items.forEach(function(it){
    var av=avails[it.id];
    rows+='<tr class="'+(av?'':'b-unavail-row')+'" id="arow-'+it.id+'">';
    rows+='<td style="min-width:120px"><input class="b-admin-input" style="width:140px;text-align:left" type="text"';
    rows+=' value="'+names[it.id].replace(/"/g,'&quot;')+'"';
    rows+=' oninput="updateName(this.dataset.id,this.value)" data-id="'+it.id+'"></td>';
    rows+='<td style="font-size:10px;color:#7a9a7a;max-width:90px">'+(it.nutrient||it.scope||'')+'</td>';
    rows+='<td><input class="b-admin-input" type="text" style="width:52px;text-align:right"';
    rows+=' value="'+Math.round((it.std||1)*10000)/100+'"';
    rows+=' oninput="updateStd(this.dataset.id,this.value)" data-id="'+it.id+'" title="Std.%"></td>';
    rows+='<td><div style="display:flex;align-items:center;gap:4px">';
    rows+='<input class="b-admin-input" type="number" min="0" step="0.5" id="price-'+it.id+'"';
    rows+=' value="'+(prices[it.id]||0)+'"';
    rows+=' oninput="updatePrice(this.dataset.id,this.value)" data-id="'+it.id+'"'+(av?'':' disabled')+'>';
    rows+='<span style="font-size:10px;color:#7a9a7a">&euro;/kg</span></div></td>';
    rows+='<td><button class="b-avail-toggle '+(av?'on':'off')+'" id="avbtn-'+it.id+'"';
    rows+=' onclick="toggleAvail(this.dataset.id)" data-id="'+it.id+'"></button></td>';
    rows+='</tr>';
    rows+='<tr'+(av?'':' class="b-unavail-row"')+'>';
    rows+='<td colspan="4" style="padding:4px 8px 10px">';
    rows+='<div style="font-size:10px;color:#9a8a2a;font-weight:700;margin-bottom:3px">Rezeptur-Beschreibung:</div>';
    rows+='<textarea class="b-admin-input" style="width:100%;height:50px;resize:vertical;text-align:left;line-height:1.4"';
    rows+=' oninput="updateDesc(this.dataset.id,this.value)" data-id="'+it.id+'">';
    rows+=(descs[it.id]||'').replace(/</g,'&lt;');
    rows+='</textarea>';
    rows+='<div style="font-size:10px;color:#7a9a7a;font-weight:700;margin:4px 0 3px">EU Health Claim:</div>';
    rows+='<input class="b-admin-input" type="text" style="width:100%;text-align:left"';
    rows+=' value="'+(claims[it.id]||'').replace(/"/g,'&quot;')+'"';
    rows+=' oninput="updateClaim(this.dataset.id,this.value)" data-id="'+it.id+'">';
    rows+='</td></tr>';
  });

  var pCnt=DB.filter(function(x){return x.type==='plant';}).length;
  var bCnt=DB.filter(function(x){return x.type==='bot';}).length;

  function ts(t){
    var on=(adminTab===t);
    return 'padding:8px 20px;border:none;cursor:pointer;font-family:inherit;'
      +'background:'+(on?'#fff':'transparent')+';'
      +'color:'+(on?'#1a3318':'#7a9a7a')+';'
      +'font-weight:'+(on?'700':'400')+';'
      +'border-bottom:2px solid '+(on?'#1a3318':'transparent');
  }

  var el=document.getElementById('admin-panel');
  if(!el)return;

  var h='<div class="b-admin" style="margin-top:16px">';

  h+='<div class="b-admin-header">';
  h+='<div>';
  h+='<div class="b-admin-title">&#9881; Rohwaren-Verwaltung</div>';
  h+='<div class="b-admin-subtitle">Namen, Preise, Beschreibungen &ndash; wird automatisch gespeichert</div>';
  h+='</div>';
  h+='<div style="display:flex;align-items:center;gap:10px">';
  h+='<button onclick="clearAdmin()" style="font-size:11px;padding:4px 10px;border-radius:6px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#a8c8a8;cursor:pointer;font-family:inherit">Zurücksetzen</button>';
  h+='<span class="b-save-badge" id="saveBadge">&#10003; Gespeichert</span>';
  h+='</div>';
  h+='</div>';

  h+='<div style="display:flex;border-bottom:1px solid #e8f2e8;background:#f8fdf8">';
  h+='<button data-tab="plant" onclick="switchAdminTab(this.dataset.tab)" style="'+ts('plant')+'">Vitamine & Nährstoffe ('+pCnt+')</button>';
  h+='<button data-tab="bot" onclick="switchAdminTab(this.dataset.tab)" style="'+ts('bot')+'">Botanicals ('+bCnt+')</button>';
  h+='<button data-tab="csv" onclick="switchAdminTab(this.dataset.tab)" style="'+ts('csv')+'">&#128196; CSV Import / Export</button>'+
    '<button data-tab="evidence" onclick="switchAdminTab(this.dataset.tab)" style="'+ts('evidence')+'">&#128203; Evidenz-Modell</button>';
  h+='</div>';

  h+='<div class="b-admin-body" style="padding:12px 20px">';
  if(adminTab==='csv'){
    h+=renderCSVPanel();
  }else if(adminTab==='evidence'){
    h+=renderEvidencePanel();
  }else{
    h+='<table class="b-admin-table" style="width:100%">';
    h+='<thead><tr>';
    h+='<th style="min-width:150px">Name</th>';
    h+='<th>Nährstoff / Anwendung</th>';
    h+='<th title="Std.">Std.%</th>';
    h+='<th>&euro;/kg</th>';
    h+='<th>Verfügbar</th>';
    h+='</tr></thead>';
    h+='<tbody>'+rows+'</tbody>';
    h+='</table>';
  }
  h+='</div>';
  h+='</div>';

  el.innerHTML=h;
}



function renderCSVPanel(){
  var docs=[
    ['id','ja','Eindeutiger Bezeichner (a-z, 0-9, _)','acerola'],
    ['name','ja','Anzeigename der Zutat','Acerola'],
    ['type','ja','plant = Pflanzliche Quelle, bot = Botanical','plant'],
    ['nutrient','nein','Nährstoff (bei plant)','Vitamin C'],
    ['dose','ja','Empfohlene Tagesdosis (Nährstoff-Menge)','282'],
    ['unit','ja','Einheit: mg, g oder µg','mg'],
    ['step','nein','Schrittgröße für +/− Button','10'],
    ['pk','nein','Preis in €/kg','40'],
    ['nrv','nein','NRV-Referenzwert (gleiche Einheit wie dose)','80'],
    ['softMax','nein','Score-Ausgabe-Höchstmenge (BfR-Empfehlung)','800'],
    ['maxSafe','nein','Harter Sicherheitsstopper (User-Maximum)','2000'],
    ['std','nein','Standardisierungsgrad in % (z.B. 4 = 4 % Wirkstoff im Pulver)','4'],
    ['scope','nein','Anwendungsbereich, mehrere mit | trennen','Immunsystem | Haut'],
    ['desc','nein','Beschreibungstext in der Rezeptur','Natürliche Quelle ...'],
    ['claim','nein','EU Health Claim (Reg. 432/2012)','Vitamin C trägt zur ...'],
  ];
  var docRows=docs.map(function(r){
    return('<tr>'
      +'<td style="padding:4px 8px;border:1px solid #e8f4e8;font-weight:700;color:#1a3318;font-family:monospace;font-size:11px">'+r[0]+'</td>'
      +'<td style="padding:4px 8px;border:1px solid #e8f4e8;color:'+(r[1]==='ja'?'#c0392b':'#7a9a7a')+'">'+r[1]+'</td>'
      +'<td style="padding:4px 8px;border:1px solid #e8f4e8;color:#5a7a5a;font-size:11px">'+r[2]+'</td>'
      +'<td style="padding:4px 8px;border:1px solid #e8f4e8;color:#9aaa9a;font-family:monospace;font-size:10px">'+r[3]+'</td>'
      +'</tr>');
  }).join('');

  return(''
    +'<div style="padding:18px 0">'
    +'<div style="font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#9a8a2a;border-bottom:1px solid #e8f2e8;padding-bottom:6px;margin-bottom:14px">CSV-Datei hochladen</div>'
    +'<div style="background:#f4f8f4;border:2px dashed #3a6a3a;border-radius:10px;padding:24px;text-align:center;margin-bottom:14px">'
    +'<div style="font-size:15px;font-weight:700;color:#1a3318;margin-bottom:6px">&#128196; CSV hochladen</div>'
    +'<div style="font-size:12px;color:#7a9a7a;margin-bottom:16px">UTF-8, Semikolon oder Komma als Trennzeichen<br>Vorhandene Zutaten werden aktualisiert, neue werden hinzugefügt</div>'
    +'<input type="file" id="csv-file-input" accept=".csv,.txt" style="display:none" onchange="handleCSVFile(this)">'
    +'<button onclick="document.getElementById(\'csv-file-input\').click()" style="padding:11px 28px;background:#1a3318;color:#fff;border:none;border-radius:6px;cursor:pointer;font-family:inherit;font-size:14px;font-weight:700">Datei wählen …</button>'
    +'</div>'
    +'<div id="csv-status" style="display:none;padding:10px 14px;border-radius:6px;background:#e4f0e4;font-size:13px;font-weight:700;margin-bottom:8px"></div>'
    +'<div id="csv-errors" style="font-size:11px;color:#c0392b;margin-bottom:16px"></div>'
    +'<div style="font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#9a8a2a;border-bottom:1px solid #e8f2e8;padding-bottom:6px;margin-bottom:12px">Aktuelle Liste exportieren</div>'
    +'<p style="font-size:12px;color:#7a9a7a;margin-bottom:12px">Alle Zutaten inkl. Admin-Änderungen als CSV herunterladen:</p>'
    +'<button onclick="exportCSV()" style="padding:10px 22px;background:#3a6a3a;color:#fff;border:none;border-radius:6px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;margin-bottom:24px">&#11123; biotiva_rohwaren.csv herunterladen</button>'
    +'<div style="font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#9a8a2a;border-bottom:1px solid #e8f2e8;padding-bottom:6px;margin-bottom:12px">Spalten-Referenz</div>'
    +'<table style="width:100%;border-collapse:collapse">'
    +'<thead><tr style="background:#f0f8f0">'
    +'<th style="padding:5px 8px;text-align:left;border:1px solid #e0f0e0;font-size:11px">Spalte</th>'
    +'<th style="padding:5px 8px;text-align:left;border:1px solid #e0f0e0;font-size:11px">Pflicht</th>'
    +'<th style="padding:5px 8px;text-align:left;border:1px solid #e0f0e0;font-size:11px">Beschreibung</th>'
    +'<th style="padding:5px 8px;text-align:left;border:1px solid #e0f0e0;font-size:11px">Beispiel</th>'
    +'</tr></thead>'
    +'<tbody>'+docRows+'</tbody></table>'
    +'</div>'
  );
}

function getInteractions(){
  var activeIds=DB.filter(function(it){
    return !disabled[it.id]&&avails[it.id]&&S.amt[it.id]>0;
  }).map(function(it){return it.id;});
  var syns=[],ants=[];
  INTERACTIONS.forEach(function(intr){
    var relevant=intr.ids.filter(function(id){return activeIds.indexOf(id)>=0;});
    if(relevant.length>=intr.ids.length){
      if(intr.type==='syn')syns.push(intr);
    }
    if(intr.type==='ant'){
      var antRelevant=intr.ids.filter(function(id){return activeIds.indexOf(id)>=0;});
      if(antRelevant.length>=2||(intr.ids.length===1&&antRelevant.length===1))ants.push(intr);
    }
  });
  return{syns:syns,ants:ants};
}

function renderInteractions(){
  var ia=getInteractions(),out='';
  if(ia.syns.length){
    out+='<div style="padding:10px 12px;background:#e4f0e4;border:1px solid #c0d8c0;border-radius:8px;font-size:11px;color:#1a3318;margin-bottom:8px"><strong>&#10003; Aktive Synergien:</strong><br>';
    ia.syns.forEach(function(s){out+='<div style="margin-top:4px">&#128154; <b>'+s.label+'</b> &mdash; '+s.note+'</div>';});
    out+='</div>';
  }
  if(ia.ants.length){
    out+='<div style="padding:10px 12px;background:#fff8e1;border:1px solid #ffe082;border-radius:8px;font-size:11px;color:#8a6a00;margin-bottom:8px"><strong>&#9888; Wechselwirkungs-Hinweise:</strong><br>';
    ia.ants.forEach(function(a){out+='<div style="margin-top:4px">&#128312; <b>'+a.label+'</b> &mdash; '+a.note+'</div>';});
    out+='</div>';
  }
  return out;
}

function nrvBar(it){
  if(disabled[it.id])return '<div style="margin-top:8px;font-size:11px;color:#888;font-style:italic">\u2014 Aus Rezeptur entfernt</div>';
  if(!avails[it.id])return '<div style="margin-top:8px;font-size:11px;color:#c0392b;font-weight:700">\u26a0 Derzeit nicht verf\u00fcgbar</div>';
  var lim=checkLimit(it);
  var limWarn='';
  if(lim&&lim.over){limWarn='<div style="margin-top:5px;padding:4px 8px;background:#fdf0ef;border:1px solid #f5c6c6;border-radius:5px;font-size:10px;color:#c0392b;font-weight:700">\u26ab \u00dcBER BfR-H\u00d6CHSTMENGE! Max: '+lim.max+' '+lim.unit+'</div>';}
  else if(lim&&lim.near){limWarn='<div style="margin-top:5px;padding:4px 8px;background:#fff8e1;border:1px solid #ffe082;border-radius:5px;font-size:10px;color:#8a6a00">\u26a0 Nahe BfR-H\u00f6chstmenge: '+lim.max+' '+lim.unit+'</div>';}

  var id=it.id;
  var amt=S.amt[id]||0;
  var stepSize=it.step||1;
  var minVal=stepSize;
  var maxVal=it.maxSafe||(it.softMax||(it.nrv||it.dose||1)*5);
  // Snap maxVal to step boundary
  maxVal=Math.ceil(maxVal/stepSize)*stepSize;

  // NRV label
  var nrvLabel=it.nrv?'<div style="font-size:9px;color:#8a9a8a;margin-bottom:2px;margin-top:6px">Empfohlene Tagesdosis: '+it.nrv+'\u00a0'+it.unit+' gem. EFSA</div>':'';

  // Percentage for fill color
  var pct=it.nrv?(amt/it.nrv)*100:null;
  var trackColor=pct===null?'#c8b84a':pct>=100?'#9a8a1a':pct>=15?'#3a6a3a':'#e67e22';

  // 100% NRV marker position on slider
  var markerHTML='';
  if(it.nrv&&maxVal>0){
    var markerLeft=Math.min((it.nrv/maxVal)*100,98);
    markerLeft=Math.max(markerLeft,2);
    markerHTML='<div style="position:relative;height:14px;margin-top:2px">'
      +'<div style="position:absolute;left:'+markerLeft.toFixed(1)+'%;transform:translateX(-50%);font-size:8px;color:#1a3318;font-weight:700;white-space:nowrap">100%</div>'
      +'</div>';
  }

  // Low-dose warning
  var lowWarn='';
  if(pct!==null&&pct>0&&pct<15){
    lowWarn='<div style="margin-top:3px;padding:3px 8px;background:#fff3e0;border:1px solid #ffe0b2;border-radius:5px;font-size:10px;color:#e65100">'
      +'\u26a0 Unter 15\u00a0% der Tagesdosis \u2013 Wirksamkeit nicht gesichert.'
      +'</div>';
  }

  // HTML range input — same look as quiz
  var fillPct=maxVal>0?Math.min((amt/maxVal)*100,100):0;
  var sliderStyle='background:linear-gradient(to right,'+trackColor+' '+fillPct.toFixed(1)+'%,#d8e8d8 '+fillPct.toFixed(1)+'%)';

  return nrvLabel
    +'<div class="b-nrv-wrap">'
    +'<div style="position:relative">'
    +markerHTML
    +'<div class="b-slider-row" style="margin-bottom:0">'
    +'<input class="b-slider b-dose-slider" type="range"'
    +' min="'+minVal+'" max="'+maxVal+'" step="'+stepSize+'" value="'+amt+'"'
    +' data-id="'+id+'" style="'+sliderStyle+'"'
    +' oninput="adjSlider(this)">'
    +'</div>'
    +'</div>'
    +lowWarn+limWarn
    +'</div>';
}

function powderLabel(it){
  if(!it.powderDose||!it.nrv||!S.amt[it.id]||S.amt[it.id]<=0) return '';
  var cp=it.powderDose*(S.amt[it.id]/it.nrv);
  var pu=it.powderUnit||it.unit||'mg';
  var ps=cp>=1000?(cp/1000).toFixed(2)+' g':parseFloat(cp.toFixed(1))+' '+pu;
  var pct=it.std&&it.std<0.999?' ('+Math.round(it.std*100)+'% Wirkstoff)':'';
  return '<div style="margin-top:3px;font-size:10px;color:#8a7a2a;background:#faf6e8;padding:2px 7px;border-radius:4px;display:inline-block">Pulver: <b>'+ps+'</b>'+pct+'</div>';
}



function adjSlider(input){
  var id=input.dataset.id;
  var val=parseFloat(input.value);
  var it=DB.find(function(x){return x.id===id;});
  if(!it) return;
  S.amt[id]=val;
  // Update slider fill color live
  var pct=it.nrv?(val/it.nrv)*100:null;
  var col=pct===null?'#c8b84a':pct>=100?'#9a8a1a':pct>=15?'#3a6a3a':'#e67e22';
  var maxVal=parseFloat(input.max)||1;
  var fillPct=Math.min((val/maxVal)*100,100);
  input.style.background='linear-gradient(to right,'+col+' '+fillPct.toFixed(1)+'%,#d8e8d8 '+fillPct.toFixed(1)+'%)';
  // Update amount display live
  var amtEl=document.querySelector('[data-live-id="'+id+'"]');
  if(amtEl) amtEl.textContent=fa(val,it.unit)+' '+it.unit;
  // Update price live
  var priceEl=document.querySelector('[data-live-price="'+id+'"]');
  if(priceEl){var pr=pd(it);priceEl.textContent=pr>0?'€ '+pr.toFixed(2)+'/Tag':'';}
  // Debounce full re-render for totals
  clearTimeout(adjSlider._t);
  adjSlider._t=setTimeout(function(){render();},600);
}



function renderLoader(){
  var cx=60,cy=60;
  var petals='';

  // Outer petals: 13 petals, ellipse offset from center
  var outerN=13, outerRx=6, outerRy=22, outerDist=28;
  for(var i=0;i<outerN;i++){
    var angle=i*(360/outerN);
    petals+='<ellipse cx="'+cx+'" cy="'+(cy-outerDist)+'" rx="'+outerRx+'" ry="'+outerRy+'"'
      +' fill="#e8b84a" opacity="0.92"'
      +' transform="rotate('+angle+' '+cx+' '+cy+')"'
      +'/>';
  }
  // Inner petals: 8 shorter petals between outer ring
  var innerN=8, innerRx=5, innerRy=14, innerDist=18;
  for(var j=0;j<innerN;j++){
    var angle2=j*(360/innerN)+22;
    petals+='<ellipse cx="'+cx+'" cy="'+(cy-innerDist)+'" rx="'+innerRx+'" ry="'+innerRy+'"'
      +' fill="#c8941a" opacity="0.80"'
      +' transform="rotate('+angle2+' '+cx+' '+cy+')"'
      +'/>';
  }
  // Seed disc
  petals+='<circle cx="'+cx+'" cy="'+cy+'" r="14" fill="#3a1a0a"/>';
  // Seed pattern dots
  var seeds=[[60,54],[56,57],[64,57],[54,61],[66,61],[57,65],[63,65],[60,68]];
  seeds.forEach(function(p){
    petals+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="1.5" fill="#6a3a1a" opacity="0.7"/>';
  });

  return '<div style="display:flex;flex-direction:column;align-items:center;'
    +'justify-content:center;min-height:80vh;gap:24px;padding:40px 20px">'
    +'<svg viewBox="0 0 120 120" width="130" height="130" xmlns="http://www.w3.org/2000/svg">'
    +'<g class="b-sunflower">'+petals+'</g>'
    +'</svg>'
    +'<div style="text-align:center">'
    +'<div style="font-size:17px;font-weight:700;color:#1a3318;margin-bottom:8px">'
    +'Deine Rezeptur wird berechnet …</div>'
    +'<div style="font-size:13px;color:#7a9a7a;line-height:1.6">'
    +'Wir analysieren deine Angaben<br>'
    +'und stellen dein persönliches Daily Pack zusammen.</div>'
    +'</div>'
    +'</div>';
}

function card(it,i){
  var av=avails[it.id],dis=disabled[it.id],p=pd(it),id=it.id;
  // Nicht verfügbare Zutaten komplett ausblenden
  if(!av) return '';
  if(!S.amt[id]||S.amt[id]<=0) return '';
  var h='<div class="b-item'+(av?'':' unavailable')+'" style="animation-delay:'+(i*25)+'ms">';
  h+='<div class="b-item-top"><div style="min-width:0">';
  h+='<div class="b-item-name">'+it.name+'</div>';
  h+='<div class="b-item-badges">';
  h+=it.type==='nutrient'?'':it.nutrient?'<span class="b-badge-nut">'+it.nutrient+'</span>':'<span class="b-badge-bot">Botanical</span>';
  if(!av)h+='<span class="b-badge-unavail">&#9888; Nicht verf&#252;gbar</span>';
  h+='</div>'+nrvBar(it)+powderLabel(it)+'<div class="b-claim">'+it.claim+'</div></div>';
  h+='<div style="display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex-shrink:0;padding-top:2px">';
  if(av){
    var dAttr=dis?' disabled':'';
    h+='<div class="b-stepper">';
    h+='<button class="b-stp minus"'+dAttr+' onclick="adj(this.dataset.id,-1)" data-id="'+id+'">&#8722;</button>';
    h+='<span class="b-amtval" data-live-id="'+id+'" style="'+(dis?'text-decoration:line-through;color:#bbb':'')+'">'+(dis?'&mdash;':fa(S.amt[id],it.unit)+' '+it.unit)+'</span>';
    h+='<button class="b-stp"'+dAttr+' onclick="adj(this.dataset.id,1)" data-id="'+id+'">+</button>';
    h+='</div>';
    h+='<button onclick="toggleDisable(this.dataset.id)" data-id="'+id+'" style="margin-top:4px;font-size:10px;padding:2px 8px;border-radius:10px;cursor:pointer;font-family:inherit;display:block;text-align:center;border:1px solid '+(dis?'#3a6a3a':'#e0b0b0')+';background:'+(dis?'#e4f0e4':'#fdf0ef')+';color:'+(dis?'#1a3318':'#c0392b')+'">'+(dis?'+ Hinzuf\u00fcgen':'&#215; Entfernen')+'</button>';
    if(!dis&&p>0)h+='<span class="b-price-lbl" data-live-price="'+id+'">&#8364; '+p.toFixed(2)+'/Tag</span>';
  }
  h+='</div></div></div>';
  return h;
}


function exportEvidence(){
  var header='id;ingredient;signal;condition;weight;grade;mandatory;source;rationale;claim';
  var rows=EVIDENCE_RULES.map(function(ev){
    function esc(v){return '"'+(v||'').replace(/"/g,'""').replace(/\n/g,' ')+'"';}
    return[ev.id,ev.ingredient,ev.signal,ev.condition,ev.weight,
      ev.grade,ev.mandatory?'true':'false',
      esc(ev.source),esc(ev.rationale),esc(ev.claim)
    ].join(';');
  });
  var csv=header+'\n'+rows.join('\n');
  var blob=new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'});
  var url=URL.createObjectURL(blob);
  var a=document.createElement('a');
  a.href=url;a.download='biotiva_evidenz.csv';a.click();
  URL.revokeObjectURL(url);
}

function importEvidence(csvText){
  var errList=[];
  var lines=csvText.replace(/\r\n/g,'\n').replace(/\r/g,'\n').split('\n');
  var sep=lines[0].indexOf(';')>lines[0].indexOf(',')&&lines[0].indexOf(';')>=0?';':',';
  var headers=splitCSVLine(lines[0],sep).map(function(h){
    return h.trim().toLowerCase().replace(/[^a-z]/g,'');
  });
  var updated=0,added=0,skipped=0;
  for(var i=1;i<lines.length;i++){
    var line=lines[i].trim();if(!line)continue;
    var cols=splitCSVLine(line,sep);
    var r={};
    headers.forEach(function(h,j){r[h]=(cols[j]||'').trim().replace(/^["']|["']$/g,'');});
    if(!r.id||!r.ingredient||!r.signal){
      errList.push('Zeile '+(i+1)+': id, ingredient oder signal fehlt.');
      skipped++;continue;
    }
    var w=parseFloat(r.weight);
    if(isNaN(w)){errList.push('Zeile '+(i+1)+': weight ungültig.');skipped++;continue;}
    var ev={id:r.id,ingredient:r.ingredient,signal:r.signal,condition:r.condition,
      weight:w,grade:r.grade||'C',mandatory:r.mandatory==='true',
      source:r.source||'',rationale:r.rationale||'',claim:r.claim||''};
    var idx2=EVIDENCE_RULES.findIndex(function(e){return e.id===r.id;});
    if(idx2>=0){EVIDENCE_RULES[idx2]=ev;updated++;}
    else{EVIDENCE_RULES.push(ev);added++;}
  }
  EVIDENCE_MAP={};
  EVIDENCE_RULES.forEach(function(ev){
    if(!EVIDENCE_MAP[ev.ingredient])EVIDENCE_MAP[ev.ingredient]=[];
    EVIDENCE_MAP[ev.ingredient].push(ev);
  });
  MANDATORY_INGREDIENTS=EVIDENCE_RULES
    .filter(function(ev){return ev.mandatory;})
    .map(function(ev){return{ingredient:ev.ingredient,signal:ev.signal,condition:ev.condition};});
  var msg='Evidenz: '+added+' neu, '+updated+' aktualisiert';
  if(skipped)msg+=', '+skipped+' übersprungen';
  if(errList.length)msg+=' — '+errList.length+' Hinweise';
  return{msg:msg,errors:errList};
}

function handleEvidenceFile(input){
  var file=input.files[0];if(!file)return;
  var reader=new FileReader();
  reader.onload=function(e){
    var res=importEvidence(e.target.result);
    var status=document.getElementById('ev-import-status');
    var errBox=document.getElementById('ev-import-errors');
    if(status){status.textContent=res.msg;status.style.color=res.errors.length?'#c0392b':'#3a6a3a';status.style.display='block';}
    if(errBox){errBox.innerHTML=res.errors.length?'<ul style="margin:6px 0;padding-left:16px">'+res.errors.map(function(e){return'<li>'+e+'</li>';}).join('')+'</ul>':'';}
  };
  reader.readAsText(file,'UTF-8');
}

function renderEvidencePanel(){
  var grades={A:'&#9679; A',B:'&#9679; B',C:'&#9679; C'};
  var gradeColors={A:'#1a5c2a',B:'#8a6a00',C:'#7a7a7a'};
  var rows=EVIDENCE_RULES.map(function(ev,i){
    var gc=gradeColors[ev.grade]||'#7a7a7a';
    return('<tr style="'+(i%2===0?'background:#f8fdf8':'background:#fff')+'">'
      +'<td style="padding:5px 8px;border:1px solid #e8f4e8;font-family:monospace;font-size:10px;color:#1a3318">'+ev.id+'</td>'
      +'<td style="padding:5px 8px;border:1px solid #e8f4e8;font-weight:700;color:#1a3318">'+ev.ingredient+'</td>'
      +'<td style="padding:5px 8px;border:1px solid #e8f4e8;color:#5a7a5a">'+ev.signal+' '+ev.condition+'</td>'
      +'<td style="padding:5px 8px;border:1px solid #e8f4e8;text-align:center;font-weight:700">'+ev.weight+'</td>'
      +'<td style="padding:5px 8px;border:1px solid #e8f4e8;text-align:center;font-weight:700;color:'+gc+'">'+ev.grade+'</td>'
      +'<td style="padding:5px 8px;border:1px solid #e8f4e8;color:'+(ev.mandatory?'#c0392b':'#7a9a7a')+';font-weight:'+(ev.mandatory?'700':'400')+'">'+(ev.mandatory?'Ja':'—')+'</td>'
      +'<td style="padding:5px 8px;border:1px solid #e8f4e8;font-size:10px;color:#7a9a7a;max-width:220px;word-break:break-word">'+ev.source.substring(0,80)+(ev.source.length>80?'…':'')+'</td>'
      +'</tr>'
      +'<tr style="'+(i%2===0?'background:#f8fdf8':'background:#fff')+'">'
      +'<td colspan="7" style="padding:3px 8px 8px 8px;border:1px solid #e8f4e8;border-top:none">'
      +'<span style="font-size:10px;color:#5a7a5a;font-style:italic">'+ev.rationale+'</span>'
      +'</td></tr>');
  }).join('');

  return('<div style="padding:18px 0">'
    +'<div style="font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#9a8a2a;border-bottom:1px solid #e8f2e8;padding-bottom:6px;margin-bottom:14px">Evidenz-Modell Export/Import</div>'
    +'<div style="display:flex;gap:12px;margin-bottom:20px;flex-wrap:wrap">'
    +'<button onclick="exportEvidence()" style="padding:10px 22px;background:#1a3318;color:#fff;border:none;border-radius:6px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700">&#11123; biotiva_evidenz.csv herunterladen</button>'
    +'<div>'
    +'<label style="padding:10px 22px;background:#3a6a3a;color:#fff;border-radius:6px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;display:inline-block">&#128196; Evidenz-CSV hochladen<input type="file" accept=".csv,.txt" style="display:none" onchange="handleEvidenceFile(this)"></label>'
    +'</div></div>'
    +'<div id="ev-import-status" style="display:none;padding:8px 12px;border-radius:6px;background:#e4f0e4;font-size:12px;font-weight:700;margin-bottom:8px"></div>'
    +'<div id="ev-import-errors" style="font-size:11px;color:#c0392b;margin-bottom:14px"></div>'
    +'<div style="font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#9a8a2a;border-bottom:1px solid #e8f2e8;padding-bottom:6px;margin-bottom:12px">'
    +'Aktive Evidenzregeln ('+EVIDENCE_RULES.length+') — Evidenzgrad: A=RCT/Meta-Analyse, B=Kohortenstudie/EFSA, C=Expertenkonsens</div>'
    +'<div style="overflow-x:auto">'
    +'<table style="width:100%;border-collapse:collapse;font-size:11px;min-width:700px">'
    +'<thead><tr style="background:#1a3318;color:#fff">'
    +'<th style="padding:6px 8px;text-align:left">ID</th>'
    +'<th style="padding:6px 8px;text-align:left">Zutat</th>'
    +'<th style="padding:6px 8px;text-align:left">Signal / Bedingung</th>'
    +'<th style="padding:6px 8px;text-align:center">Gewicht</th>'
    +'<th style="padding:6px 8px;text-align:center">Grad</th>'
    +'<th style="padding:6px 8px;text-align:center">Pflicht</th>'
    +'<th style="padding:6px 8px;text-align:left">Quelle (gekürzt)</th>'
    +'</tr></thead>'
    +'<tbody>'+rows+'</tbody></table></div>'
    +'</div>');
}

function renderQuiz(){
  var q=QUIZ[S.step];
  var pct=Math.round((S.step/QUIZ.length)*100);
  var body='';

  if(q.type==='single'){
    var cls=q.opts.length<=2?'c2':q.opts.length<=3?'c3':'';
    body='<div class="b-grid '+cls+'">';
    q.opts.forEach(function(o){
      var sel=(S.ans[q.id]===o);
      body+='<button class="b-opt'+(sel?' sel':'')+'" onclick="pick(this.dataset.qid,this.dataset.val)" data-qid="'+q.id+'" data-val="'+o+'">';
      if(sel)body+='<span style="color:#1a3318;font-size:11px">&#10003; </span>';
      body+=o+'</button>';
    });
    body+='</div>';
  } else if(q.type==='range'){
    var v=S.ans[q.id]!==undefined?S.ans[q.id]:q.val;
    body='<div style="margin-bottom:8px"><div class="b-slider-row">';
    body+='<input class="b-slider" type="range" min="'+q.min+'" max="'+q.max+'" value="'+v+'" step="1" data-qid="'+q.id+'" oninput="rng(this.dataset.qid,this.value)">';
    body+='<div class="b-slider-val">'+v+' <small>'+q.unit+'</small></div></div>';
    if(q.lbl)body+='<div class="b-slider-labels"><span>'+q.lbl[0]+'</span><span>'+q.lbl[1]+'</span></div>';
    body+='</div>';
  } else if(q.type==='text'){
    var tv=S.ans[q.id]||'';
    body='<div><input class="b-text-input" type="text" maxlength="60" placeholder="'+q.placeholder+'" value="'+tv+'"';
    body+=' data-qid="'+q.id+'" oninput="S.ans[this.dataset.qid]=this.value;var p=document.getElementById(\'rname-preview\');if(p){p.style.display=this.value?\'block\':\'none\';p.textContent=\'&#127881; \'+this.value;}" autocomplete="off">';
    body+='<div class="b-input-hint">'+q.hint+'</div>';
    body+='<div id="rname-preview" class="b-preview-name" style="display:'+(tv?'block':'none')+'">'+(tv?'&#127881; '+tv:'')+'</div></div>';
  } else if(q.type==='email'){
    var ev=S.ans[q.id]||'';
    body='<div><input class="b-text-input" type="email" maxlength="80" placeholder="'+q.placeholder+'" value="'+ev+'"';
    body+=' data-qid="'+q.id+'" oninput="S.ans[this.dataset.qid]=this.value" autocomplete="email">';
    body+='<div class="b-input-hint">'+q.hint+'</div></div>';
  } else if(q.type==='multi'){
    var sel=S.ans[q.id]||[];
    body='<div class="b-grid c2">';
    q.opts.forEach(function(o){
      var isSel=sel.indexOf(o)>=0;
      body+='<button class="b-opt'+(isSel?' sel':'')+'" onclick="toggle(this.dataset.val,\''+q.id+'\')" data-val="'+o+'">';
      if(isSel)body+='<span style="color:#1a3318;font-size:11px">&#10003; </span>';
      body+=o+'</button>';
    });
    body+='</div>';
  }

  var isText=(q.type==='text'||q.type==='email');
  var canNext=(q.type==='range')||(q.type==='multi'&&(q.optional||(S.ans[q.id]||[]).length>0))||(q.type==='single'&&S.ans[q.id])||isText;

  var h='<div style="padding:16px 0 0">';
  h+='<div class="b-progress-track"><div class="b-progress-fill" style="width:'+pct+'%"></div></div>';
  h+='<div class="b-progress-meta"><span>'+q.sec+'</span><span>Schritt '+(S.step+1)+' / '+QUIZ.length+'</span></div>';
  h+='<div class="b-card"><div class="b-eyebrow">'+q.sec+'</div><p class="b-qtitle">'+q.label+'</p>';
  if(q.sub)h+='<p class="b-qsub">'+q.sub+'</p>';
  h+=body+'</div>';
  h+='<div class="b-navbar">';
  if(S.step>0)h+='<button class="b-btn b-btn-ghost" onclick="back()">&#8592; Zur&#252;ck</button>';
  h+='<button class="b-btn b-btn-primary" onclick="next()"'+(canNext?'':' disabled')+'>'+(S.step===QUIZ.length-1?'Mein Daily Pack anzeigen &#8594;':'Weiter &#8594;')+'</button></div>';
  if(isText)h+='<div style="text-align:center;margin-top:10px"><button onclick="next()" style="background:none;border:none;color:#b0c8b0;cursor:pointer;font-size:12px;padding:8px">&#220;berspringen &#8594;</button></div>';
  h+='</div>';
  return h;
}

function renderResult(){
  var sorted=[].concat(DB).sort(function(a,b){return(S.sc[b.id]||0)-(S.sc[a.id]||0);});
  var plants=sorted.filter(function(x){return x.type==='plant'||x.type==='nutrient';});
  var bots=sorted.filter(function(x){return x.type==='bot';});
  var avItems=DB.filter(function(it){return avails[it.id]&&!disabled[it.id];});
  var totalMg=avItems.reduce(function(s,it){return s+toMg(S.amt[it.id],it.unit);},0);
  var totalG=totalMg/1000,tPrD=avItems.reduce(function(s,it){return s+pd(it);},0);
  var goals=S.ans.goals||[];
  var rname=S.ans.rezepturname||'Meine Biotiva Rezeptur';
  var email=S.ans.email||'';
  var unavailCount=DB.filter(function(it){return !avails[it.id];}).length;

  var h='<div style="padding:18px 0 8px"><div class="b-eyebrow">Dein personalisiertes Daily Pack</div>';
  var _ha=S.ans.gesundheit||[];
  if(_ha.length&&_ha.some(function(a){return a.indexOf('Keine')<0;})){
    h+='<div style="background:#fdf6e4;border:1px solid #e8cc80;border-radius:10px;padding:14px 16px;margin-bottom:14px;display:flex;gap:10px;align-items:flex-start">';
    h+='<span style="font-size:20px;flex-shrink:0">&#9432;</span>';
    h+='<div style="font-size:12px;color:#7a5a00;line-height:1.6">';
    h+='Ich bestätige, dass mein Produkt ‘Puraveda by Biotiva’ individuell nach meinen persönlichen Angaben hergestellt wird. ';
    h+='Ich habe die <a href="https://www.biotiva.de/agb" target="_blank" style="color:#7a5a00;font-weight:700">Besonderen Geschäftsbedingungen</a> ';
    h+='sowie die <a href="https://www.biotiva.de/agb" target="_blank" style="color:#7a5a00;font-weight:700">Allgemeinen Geschäftsbedingungen</a> ';
    h+='der Good Organics GmbH gelesen und akzeptiere diese. ';
    h+='Insbesondere ist mir bekannt, dass gemäß § 312g Abs. 2 Nr. 1 BGB <strong>kein gesetzliches Widerrufsrecht</strong> besteht.';
    h+='</div></div>';
  }
  if(goals.length){h+='<div style="margin-bottom:8px">';goals.forEach(function(g){h+='<span class="b-goal-tag">&#10003; '+g+'</span>';});h+='</div>';}
  h+='</div>';
  h+='<div class="b-result-name-banner"><div><div class="b-result-name-label">&#127881; Rezeptur-Name</div>';
  h+='<div class="b-result-name-value">'+rname+'</div>';
  if(email)h+='<div class="b-result-email">&#9993; '+email+'</div>';
  h+='</div></div>';

  
  h+='<div class="b-metrics">';
  h+='<div class="b-metric accent"><div class="b-metric-label">Menge / Tag</div><div class="b-metric-num">'+totalG.toFixed(1)+'<span class="b-metric-unit"> g</span></div><div class="b-metric-note">'+Math.round(totalMg).toLocaleString('de-DE')+' mg</div></div>';
  h+='<div class="b-metric accent"><div class="b-metric-label">Menge / Monat</div><div class="b-metric-num">'+(totalG*30).toFixed(0)+'<span class="b-metric-unit"> g</span></div><div class="b-metric-note">'+(totalG*30/1000).toFixed(2)+' kg</div></div>';
  h+='<div class="b-metric"><div class="b-metric-label">Dein Preis / Tag</div><div class="b-metric-num">€ '+(tPrD+0.60).toFixed(2)+'</div></div>';
  h+='<div class="b-metric"><div class="b-metric-label">Dein Preis / Monat</div><div class="b-metric-num">€ '+(tPrD*30+18).toFixed(2)+'</div></div></div>';
  h+='<div class="b-section-label">Pflanzliche Quellen &amp; N&#228;hrstoffe</div>';
  plants.forEach(function(it,i){h+=card(it,i);});
  h+='<div class="b-section-label" style="margin-top:18px">Botanicals</div>';
  bots.forEach(function(it,i){h+=card(it,i+plants.length);});
  h+=renderCartSection(rname);  h+='<div style="text-align:center;margin-top:18px"><img src="'+LOGO+'" alt="Biotiva" style="height:44px;opacity:.18;mix-blend-mode:multiply"></div>';
  h+='<div class="b-footer"><strong>Biotiva&#174;</strong> &mdash; 100% Organic &middot; Plant-Based &middot; Certified Quality<br><a href="https://www.biotiva.de">www.biotiva.de</a> &middot; Bio-Expertise seit 1982 &middot; Made in Germany</div>';
  return h;
}

function render(){document.getElementById('b-app').innerHTML=S.step==='r'?renderResult():renderQuiz();}
render();



























































});