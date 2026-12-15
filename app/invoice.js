/* ================= CLIENT INVOICE / TICKET ================= */
var INV_AIRLINES = [
  { c:"PK", n:"PIA" },              { c:"PA", n:"AirBlue" },
  { c:"ER", n:"Serene Air" },       { c:"9P", n:"Fly Jinnah" },
  { c:"PF", n:"AirSial" },          { c:"EK", n:"Emirates" },
  { c:"QR", n:"Qatar Airways" },    { c:"EY", n:"Etihad" },
  { c:"TK", n:"Turkish Airlines" }, { c:"SV", n:"Saudia" },
  { c:"FZ", n:"flydubai" },         { c:"G9", n:"Air Arabia" },
  { c:"XY", n:"Flynas" },           { c:"XF", n:"Flyadeal" },
  { c:"BA", n:"British Airways" },  { c:"SQ", n:"Singapore Air" },
  { c:"TG", n:"Thai Airways" },     { c:"MH", n:"Malaysia Air" },
  { c:"ME", n:"MEA" },              { c:"RJ", n:"Royal Jordanian" },
  { c:"ET", n:"Ethiopian" },        { c:"MS", n:"EgyptAir" },
  { c:"GF", n:"Gulf Air" },         { c:"KU", n:"Kuwait Airways" },
  { c:"WY", n:"Oman Air" },         { c:"UL", n:"SriLankan" },
  { c:"BG", n:"Biman BD" },         { c:"KC", n:"Air Astana" },
  { c:"TR", n:"Scoot" },            { c:"AK", n:"AirAsia" },
  { c:"OV", n:"Salam Air" }
];
function invAirline(code){
  return INV_AIRLINES.filter(function(a){ return a.c === code; })[0] || null;
}
/* Airline logos — local files in airlines/ (with a runtime data-URI cache so print/PDF always has them) */
var AB_LOGO_MEM = {};
function absAsset(p){
  try{ return new URL(p, location.href).href; }catch(e){ return p; }
}
function invAirLogo(code){
  code = String(code||"").toUpperCase();
  return AB_LOGO_MEM[code] || absAsset("airlines/" + encodeURIComponent(code) + ".png");
}
function cacheAirLogos(){
  INV_AIRLINES.forEach(function(a){
    var c = a.c;
    if(AB_LOGO_MEM[c]) return;
    var img = new Image();
    img.onload = function(){
      try{
        var cv = document.createElement("canvas");
        cv.width = img.naturalWidth || 64;
        cv.height = img.naturalHeight || 64;
        cv.getContext("2d").drawImage(img, 0, 0);
        AB_LOGO_MEM[c] = cv.toDataURL("image/png");
      }catch(e){ /* canvas tainted (file://) — keep the local file URL */ }
    };
    img.src = invAirLogo(c);
  });
}
