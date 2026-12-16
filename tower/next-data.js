/* =====================================================================
   PROJECT DATA. Everything that changes between projects lives here:
   texts, residences, pictures, clips and where things sit on the pictures.
   Ora is a sample project. All data and renderings are illustrative.
   ===================================================================== */
window.PROJECT = {
  name: 'Ora',
  tagline: 'Marina Residences',
  place: 'On the marina',

  /* ---------- 1. Opening screen: "Choose your view" ----------
     img    still picture (shown first, always sharp);  imgS  lighter version for phones
     video  optional muted loop that brings the picture to life
     hot    where the tower sits in the picture (percent of picture width / height);
            when set, the tower can be clicked to go and choose a floor
     flight true on the one view the fly-in clip starts from                          */
  views: [
    { key:'bay',     label:'Above the bay',   title:'Above the bay',          sub:'One tower on the water',
      img:'img/n-hero.webp', imgP:'img/n-hero-p.webp',   imgS:'img/n-hero-m.webp',  thumb:'img/v-hero.jpg',
      video:'clips/n-hero-live.mp4', videoS:'clips/n-hero-live-m.mp4', videoP:'clips/n-hero-live-p.mp4', hot:{x:50, y:38}, flight:true },
    { key:'sea',     label:'From the sea',    title:'From the sea',           sub:'The marina, the promenade and the city behind',
      img:'img/n-sea.webp', imgP:'img/n-sea-p.webp',    imgS:'img/n-sea-m.webp',   thumb:'img/v-sea.jpg',      video:null, hot:{x:50.2, y:45} },
    { key:'marina',  label:'On the marina',   title:'On the marina',          sub:'Twenty-five levels above the yachts',
      img:'img/n-tower.webp', imgP:'img/n-tower-p.webp',  imgS:'img/n-tower-m.webp', thumb:'img/v-tower.jpg',    video:null, hot:{x:49.1, y:47} },
    { key:'bluehour',label:'Blue hour',       title:'Blue hour over the bay', sub:'The tower lights up as the sun goes down',
      img:'img/tower-n.jpg', imgP:'img/tower-n-p.webp',   thumb:'img/v-bluehour.jpg', video:null, hot:{x:49.1, y:47} },
    { key:'terrace', label:'Terrace',         title:'Morning on the terrace', sub:'Boats leaving the harbour below',
      img:'img/terrace.jpg',   thumb:'img/v-morning.jpg',  video:null },
    { key:'lastlight',label:'Last light',     title:'The terrace, last light',sub:'Wrapped around the corner, open to the sea',
      img:'img/terrace-n.jpg', thumb:'img/v-terrace.jpg',  video:null }
  ],

  /* ---------- 2. The tower: choose a floor ----------
     All numbers are pixels on the tower picture (w x h).
     cx / bw   centre and width of the tower
     yBase     bottom edge of level 1;  fh  height of one level
     phTop     top edge of the penthouse                                               */
  tower: { img:'img/n-tower.webp', imgP:'img/n-tower-p.webp', imgS:'img/n-tower-m.webp', w:4096, h:2304, cx:2012, bw:608, yBase:1938, fh:61.59, phTop:241, levels:25, sky:'#c3d1e7' },

  /* ---------- 3. Camera flights (video clips, without the .mp4 ending) ----------
     toTower   from the opening picture to the tower picture
     bands     one clip per group of levels, from the tower picture onto the open residence.
     Every clip comes in four files:  name.mp4, name_r.mp4 (the way back) and -m versions for phones.
     Leave a clip as null until it exists: the site then changes picture with a plain dissolve. */
  /* upright phones are sent the middle half of every wide picture and clip (files ending -p), at full height */
  pcrop: [.25, .75],
  flights: {
    toTower: 'clips/n-fly-in',
    bands: [
      { from: 1, to: 4,  clip:'clips/n-fly-b1', day:'img/n-res-b1.webp', dayS:'img/n-res-b1-m.webp', night:'img/n-res-b1-n.webp', nightS:'img/n-res-b1-n-m.webp' },   // just above the palms and the quay
      { from: 5, to: 8,  clip:'clips/n-fly-b2', day:'img/n-res-b2.webp', dayS:'img/n-res-b2-m.webp', night:'img/n-res-b2-n.webp', nightS:'img/n-res-b2-n-m.webp' },
      { from: 9, to:13,  clip:'clips/n-fly-b3', day:'img/n-res-b3.webp', dayS:'img/n-res-b3-m.webp', night:'img/n-res-b3-n.webp', nightS:'img/n-res-b3-n-m.webp' },
      { from:14, to:18,  clip:'clips/n-fly-b4', day:'img/n-res-b4.webp', dayS:'img/n-res-b4-m.webp', night:'img/n-res-b4-n.webp', nightS:'img/n-res-b4-n-m.webp' },
      { from:19, to:24,  clip:'clips/n-fly-res' },                    // the top floors: the pictures given under `residence`
      { from:25, to:25,  clip:'clips/n-fly-ph', home:'penthouse' }    // a different home: see `penthouse`
    ]
  },

  /* ---------- 4. The open residence (seen from above) ----------
     day / night  the same picture in two lights (night may be null: no time slider)
     spots        numbered points on the rooms, in percent of the picture               */
  residence: {
    day:'img/n-res-day.webp', dayS:'img/n-res-day-m.webp', night:'img/n-res-night.webp', nightS:'img/n-res-night-m.webp', w:3840, h:2160,
    dayLabel:'5:15 PM', nightLabel:'9:00 PM', focus:.58, plan:[10, 22, 90, 80],     // plan: the part of the picture the small map in the room viewer shows (left, top, right, bottom in percent)
    spots: [
      { room:'living',  x:67.8, y:63.0 },
      { room:'kitchen', x:65.3, y:50.5 },
      { room:'bedroom', x:32.6, y:63.5 },
      { room:'bath',    x:31.5, y:46.0 },
      { room:'guest',   x:66.0, y:34.0 },
      { room:'study',   x:39.0, y:34.5 },
      { room:'terrace', x:81.0, y:56.0 }
    ]
  },

  /* ---------- 4b. The penthouse: its own open view, its own rooms ---------- */
  penthouse: {
    day:'img/n-ph-day.webp', dayS:'img/n-ph-day-m.webp', night:'img/n-ph-night.webp', nightS:'img/n-ph-night-m.webp', w:3840, h:2160,
    dayLabel:'5:15 PM', nightLabel:'9:00 PM', focus:.57, plan:[10, 22, 90, 85],
    spots: [
      { room:'ph-lounge', x:45.0, y:54.4 },
      { room:'ph-pool',   x:67.5, y:72.8 },
      { room:'ph-suite',  x:65.6, y:32.8 },
      { room:'ph-spa',    x:30.6, y:55.0 }
    ]
  },

  /* ---------- 5. Rooms ----------
     pano   wide panorama for the look-around view (a small version loads first: -s.jpg)
     yaw    where the look-around starts (0 to 1 around the panorama)
     night  evening photo of the same room
     vspan  how many degrees of up-and-down the panorama holds (90 when not given)
     links  doorways to walk through: to = the room behind it, x = where it sits across the panorama (0 to 1),
            y = how far below eye level the marker sits, in degrees (-15 when not given)       */
  /* Every doorway is a filmed walk, so the rooms connect like a tree: each room is reached through one door and left through the same door ("Back").
     filmed walks between rooms: the clip starts on room `from` seen at x = a (the way out) and ends on room `to` seen at x = b.
     The way back has its own clip, filmed walking forward (ret): it starts on room `to` seen at x = ra and ends on room `from` seen at x = rb. A walk without one is played backwards. */
  walks: [
    { from:'living',  to:'kitchen', clip:'clips/w-living-kitchen', a:.745, b:.5, ret:'clips/w-kitchen-living', ra:0, rb:.245 },
    { from:'living',  to:'terrace', clip:'clips/w-living-terrace', a:.11,  b:.80, ret:'clips/w-terrace-living', ra:.52, rb:.61 },
    { from:'living',  to:'bedroom', clip:'clips/w-living-bedroom', a:.853, b:.51, ret:'clips/w-bedroom-living', ra:.443, rb:.353 },
    { from:'living',  to:'guest',   clip:'clips/w-living-guest',   a:.853, b:.41, ret:'clips/w-guest-living', ra:.805, rb:.353 },
    { from:'bedroom', to:'bath',    clip:'clips/w-bedroom-bath',   a:.335, b:.52, ret:'clips/w-bath-bedroom', ra:.02, rb:.835 },
    { from:'guest',   to:'study',   clip:'clips/w-guest-study',    a:.585, b:.43, ret:'clips/w-study-guest', ra:.93, rb:.085 },
    { from:'ph-lounge', to:'ph-pool',   clip:'clips/w-ph-pool',   a:.47,  b:.5, ret:'clips/w-ph-pool-ph-lounge', ra:0, rb:.08 },
    { from:'ph-lounge', to:'ph-dining', clip:'clips/w-ph-dining', a:.69,  b:.5, ret:'clips/w-ph-dining-ph-lounge', ra:0, rb:.19 },
    { from:'ph-lounge', to:'ph-suite',  clip:'clips/w-ph-suite',  a:.843, b:.5, ret:'clips/w-ph-suite-ph-lounge', ra:.13, rb:.343 },
    { from:'ph-lounge', to:'ph-spa',    clip:'clips/w-ph-spa',    a:.252, b:.49, ret:'clips/w-ph-spa-ph-lounge', ra:.93, rb:.752 }
  ],
  rooms: {
    living:  { name:'Great room',      sub:'Glass on two sides, the marina below', pano:'img/living-sph.jpg', vspan:180,  yaw:.48, night:'img/living-n.jpg',  thumb:'img/living-t.jpg', card:'img/living-c.jpg',  photo:'img/living.jpg',
               links:[{to:'kitchen', x:.745}, {to:'terrace', x:.11}, {to:'bedroom', x:.853, y:-7}, {to:'guest', x:.853, y:-17}] },
    kitchen: { name:'Kitchen & dining',sub:'Travertine island, oak and soft light',pano:'img/kitchen-sph.jpg', vspan:180, yaw:.5, night:'img/kitchen-n.jpg', thumb:'img/kitchen-t.jpg', card:'img/kitchen-c.jpg', photo:'img/kitchen.jpg',
               links:[{to:'living', x:0}] },
    bedroom: { name:'Primary bedroom', sub:'Wake up over the water',               pano:'img/bedroom-sph.jpg', vspan:180, yaw:.51, night:'img/bedroom-n.jpg', thumb:'img/bedroom-t.jpg', card:'img/bedroom-c.jpg', photo:'img/bedroom.jpg',
               links:[{to:'bath', x:.335}, {to:'living', x:.443}] },
    bath:    { name:'Primary bath',    sub:'A stone bath facing the sea',          pano:'img/bath-sph.jpg', vspan:180,    yaw:.52, night:'img/bath-n.jpg',    thumb:'img/bath-t.jpg', card:'img/bath-c.jpg',    photo:'img/bath.jpg',
               links:[{to:'bedroom', x:.02}] },
    guest:   { name:'Guest suite',     sub:'Its own bath and a quiet corner',      pano:'img/guest-sph.jpg', vspan:180,   yaw:.41, night:'img/guest-n.jpg',   thumb:'img/guest-t.jpg', card:'img/guest-c.jpg',   photo:'img/guest.jpg',
               links:[{to:'study', x:.585}, {to:'living', x:.805}] },
    study:   { name:'Study',           sub:'A room to work in, with the sea ahead',pano:'img/study-sph.jpg', vspan:180,   yaw:.43, night:'img/study-n.jpg',   thumb:'img/study-t.jpg', card:'img/study-c.jpg',   photo:'img/study.jpg',
               links:[{to:'guest', x:.93}] },
    terrace: { name:'Terrace',         sub:'Wrapped around the residence',         pano:'img/terrace-sph.jpg', vspan:180, yaw:.60, night:'img/terrace-n.jpg', thumb:'img/terrace-t.jpg', card:'img/terrace-c.jpg', photo:'img/terrace.jpg',
               links:[{to:'living', x:.52}] },
    /* the penthouse: every room is one walk from the sky lounge */
    'ph-lounge': { name:'Sky lounge',       sub:'Open to the pool terrace and the sea',  pano:'img/ph-lounge-sph.jpg', vspan:180, yaw:.5,  thumb:'img/ph-lounge-t.jpg', card:'img/ph-lounge-c.jpg', photo:'img/ph-lounge.jpg',
               links:[{to:'ph-pool', x:.47}, {to:'ph-suite', x:.843}, {to:'ph-spa', x:.252}] },      // the kitchen and dining is part of this same open room: seen from here, not a stop of its own
    'ph-pool':   { name:'Pool terrace',     sub:'An infinity pool above the bay',        pano:'img/ph-pool-sph.jpg',   vspan:180, yaw:.5,  thumb:'img/ph-pool-t.jpg',   card:'img/ph-pool-c.jpg',   photo:'img/ph-pool.jpg',
               links:[{to:'ph-lounge', x:0}] },
    'ph-dining': { name:'Kitchen & dining', sub:'A table for twelve, marble and oak',    pano:'img/ph-dining-sph.jpg', vspan:180, yaw:.5,  thumb:'img/ph-dining-t.jpg', card:'img/ph-dining-c.jpg', photo:'img/ph-dining.jpg',
               links:[{to:'ph-lounge', x:0}] },
    'ph-suite':  { name:'Primary suite',    sub:'Wake up above the sea',                 pano:'img/ph-suite-sph.jpg',  vspan:180, yaw:.5,  thumb:'img/ph-suite-t.jpg',  card:'img/ph-suite-c.jpg',  photo:'img/ph-suite.jpg',
               links:[{to:'ph-lounge', x:.13}] },
    'ph-spa':    { name:'Spa',              sub:'A stone bath, a sauna and the horizon', pano:'img/ph-spa-sph.jpg',    vspan:180, yaw:.49, thumb:'img/ph-spa-t.jpg',    card:'img/ph-spa-c.jpg',    photo:'img/ph-spa.jpg',
               links:[{to:'ph-lounge', x:.93}] }
  },

  /* ---------- 6. Residences: one row per level ----------
     status: available | reserved | sold
     price:  a number shows that price; null shows "Price on request"                 */
  collections: [
    { name:'The Penthouse',     from:25, to:25 },
    { name:'Sky Residences',    from:19, to:24 },
    { name:'Sea Residences',    from: 9, to:18 },
    { name:'Marina Residences', from: 1, to: 8 }
  ],
  residences: [
    {level: 1, id:'1A',  beds:3, sqm:228, terrace:64, facing:'West · marina',         status:'available', price:null},
    {level: 2, id:'2A',  beds:3, sqm:228, terrace:64, facing:'West · marina',         status:'available', price:null},
    {level: 3, id:'3A',  beds:3, sqm:228, terrace:64, facing:'West · marina',         status:'sold',      price:null},
    {level: 4, id:'4A',  beds:3, sqm:228, terrace:64, facing:'West · marina',         status:'available', price:null},
    {level: 5, id:'5A',  beds:3, sqm:228, terrace:64, facing:'West · marina',         status:'sold',      price:null},
    {level: 6, id:'6A',  beds:3, sqm:228, terrace:64, facing:'West · marina',         status:'reserved',  price:null},
    {level: 7, id:'7A',  beds:3, sqm:228, terrace:64, facing:'West · marina',         status:'available', price:null},
    {level: 8, id:'8A',  beds:3, sqm:228, terrace:64, facing:'West · marina',         status:'sold',      price:null},
    {level: 9, id:'9A',  beds:3, sqm:228, terrace:64, facing:'West · sea & marina',   status:'available', price:null},
    {level:10, id:'10A', beds:3, sqm:228, terrace:64, facing:'West · sea & marina',   status:'available', price:null},
    {level:11, id:'11A', beds:3, sqm:228, terrace:64, facing:'West · sea & marina',   status:'sold',      price:null},
    {level:12, id:'12A', beds:3, sqm:228, terrace:64, facing:'West · sea & marina',   status:'reserved',  price:null},
    {level:13, id:'13A', beds:3, sqm:228, terrace:64, facing:'West · sea & marina',   status:'available', price:null},
    {level:14, id:'14A', beds:3, sqm:228, terrace:64, facing:'West · sea & marina',   status:'available', price:null},
    {level:15, id:'15A', beds:3, sqm:228, terrace:64, facing:'West · sea & marina',   status:'available', price:null},
    {level:16, id:'16A', beds:3, sqm:228, terrace:64, facing:'West · sea & marina',   status:'available', price:null},
    {level:17, id:'17A', beds:3, sqm:228, terrace:64, facing:'West · sea & marina',   status:'sold',      price:null},
    {level:18, id:'18A', beds:3, sqm:228, terrace:64, facing:'West · sea & marina',   status:'available', price:null},
    {level:19, id:'19A', beds:3, sqm:228, terrace:64, facing:'North-west · open sea', status:'reserved',  price:null},
    {level:20, id:'20A', beds:3, sqm:228, terrace:64, facing:'North-west · open sea', status:'available', price:null},
    {level:21, id:'21A', beds:3, sqm:228, terrace:64, facing:'North-west · open sea', status:'sold',      price:null},
    {level:22, id:'22A', beds:3, sqm:228, terrace:64, facing:'North-west · open sea', status:'available', price:null},
    {level:23, id:'23A', beds:3, sqm:228, terrace:64, facing:'North-west · open sea', status:'reserved',  price:null},
    {level:24, id:'24A', beds:3, sqm:228, terrace:64, facing:'North-west · open sea', status:'available', price:null},
    {level:25, id:'PH',  beds:4, sqm:412, terrace:180,facing:'All sides · open sea',  status:'available', price:null, byAppointment:true}
  ]
};
