/* Ambientação decorativa: sem relógio de animação JS e sem acesso ao progresso. */
(() => {
  'use strict';
  const ns = 'http://www.w3.org/2000/svg';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 760px)');
  const connection = navigator.connection;
  let card, inView = false;

  function update() {
    if (!card) return;
    const light = document.body.classList.contains('journey-light');
    const quality=document.body.dataset.quality;
    const compact=light||quality==='standard'||(quality!=='high'&&(mobile.matches||connection?.saveData));
    card.dataset.lifeDetail = compact ? 'compact' : 'full';
    card.dataset.lifeState = light || reduced.matches ? 'reduced' :
      document.hidden || !inView ? 'hidden' : 'running';
  }

  window.addEventListener('missao-light-mode',update);
  function initialize() {
    card = document.querySelector('.journey-map');
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        inView = entries[0].isIntersecting;
        update();
      }, {threshold: 0});
      observer.observe(document.getElementById('map-art'));
    } else {
      // Older browsers: stop on page changes even without IntersectionObserver.
      const home = card.closest('.page');
      inView = home.classList.contains('active');
      new MutationObserver(() => {
        inView = home.classList.contains('active');
        update();
      }).observe(home, {attributes:true, attributeFilter:['class']});
    }
    document.addEventListener('visibilitychange', update);
    window.addEventListener('pagehide', () => { inView = false; update(); });
    window.addEventListener('pageshow', () => {
      const rect = document.getElementById('map-art').getBoundingClientRect();
      inView = rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight;
      update();
    });
    for (const query of [reduced, mobile]) {
      if (query.addEventListener) query.addEventListener('change', update);
      else query.addListener(update);
    }
    connection?.addEventListener?.('change', update);
    update();
  }

  function group(parent, className, markup, x, y) {
    const g = document.createElementNS(ns, 'g');
    g.setAttribute('class', 'life-decoration ' + className);
    g.setAttribute('aria-hidden', 'true');
    g.setAttribute('focusable', 'false');
    if (x !== undefined) g.setAttribute('transform', `translate(${x} ${y})`);
    g.innerHTML = markup;
    parent.append(g);
    return g;
  }

  // Each drawing has a fixed local origin. Inhabitants sit at (0,0), flyers
  // pivot at the shoulder. The world transform never affects their local gait.
  const ink='#21324e',cream='#fff6db';
  const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="none"/>`;
  const mirror=art=>art+'<g transform="scale(-1 1)">'+art+'</g>';
  const eyes=(x,y,r=2.5)=>`<g class="life-blink">${mirror(circle(x,y,r,ink)+circle(x-.7,y-1,r*.36,'white'))}</g>`;
  const spark=(x,y,s=1,c='#fff6b9')=>`<path transform="translate(${x} ${y}) scale(${s})" fill="${c}" stroke="none" d="M0-8Q1-1 7 0Q1 1 0 8Q-1 1-7 0Q-1-1 0-8"/>`;
  const paws=color=>mirror(`<ellipse cx="8" cy="-3" rx="6" ry="3.6" fill="${color}"/>`);
  const nose='<path d="M-3-18Q0-20 3-18L0-15Z" fill="#583048" stroke="none"/><path d="M0-15q-1 3-4 1m4-1q1 3 4 1" fill="none" stroke-width="1.3"/>';
  const critters={
    garden:`<g class="life-hop">
      <circle cx="15" cy="-9" r="6" fill="white"/><ellipse cy="-12" rx="14" ry="12" fill="#fff5dd"/>
      <g class="life-ears">${mirror('<path d="M4-31C0-61 14-66 15-54Q16-41 11-29" fill="#fff5dd"/><path d="M8-37Q6-55 11-54Q14-48 10-37" fill="#ff989c" stroke="none"/>')}</g>
      <path d="M-16-19Q-16-38 0-37Q16-38 16-19Q17-9 0-9Q-17-9-16-19" fill="#fff9e8"/>
      ${eyes(7,-23)}${mirror(circle(11,-18,2.5,'#ffb1af'))}${nose}${paws(cream)}
      <path d="M-12-11Q-5-6-13 2Q-18-2-18-8Z" fill="#ff873a"/><path d="M-15-10l-5-4m5 4v-5" stroke="#249c52" stroke-width="3"/>
    </g>`,
    forest:`<g class="life-tail"><path d="M5-7Q19-6 17-20Q16-33 34-33Q29-29 34-19Q40 4 5-2Z" fill="#ed652a"/><path d="M17-23Q19-32 33-32Q30-27 33-21L27-23 23-18 21-23" fill="${cream}" stroke="none"/></g>
      <path d="M-13-3Q-10-28 8-21L17-4Z" fill="#e96a29"/>${paws('#592f36')}
      <g class="life-look"><path d="M-18-17L-19-44Q-12-44-7-36Q0-38 7-36Q12-44 19-44L18-17Q0 0-18-17Z" fill="#ff872e"/>
      ${mirror('<path d="M-16-38L-9-33-15-30Z" fill="#973e39" stroke="none"/>')}
      <path d="M-20-22Q-9-25 0-16Q10-25 20-22Q18-13 0-8Q-18-13-20-22" fill="${cream}"/>
      ${eyes(8,-25)}${nose}</g>`,
    crystal:`<g class="life-tail"><path d="M7-4C29 2 40-10 34-24Q27-15 17-20Q20-12 7-10Z" fill="#84f5f4"/><path d="M14-7Q28-7 32-17" stroke="#578cd6" fill="none"/></g>
      <ellipse cy="-9" rx="15" ry="8" fill="#f896cb"/>${paws('#ffcff0')}
      <g class="life-look">${mirror('<path d="M14-31Q25-47 28-39L22-32Q36-37 31-28L23-26Q36-24 28-19L15-21Z" fill="#fa629b"/>')}
      <rect x="-20" y="-39" width="40" height="29" rx="14" fill="#ffc7ec"/>
      ${eyes(11,-26,3)}${mirror(circle(14,-20,2.6,'#ff86b0'))}
      <path d="M-5-20Q0-14 5-20" fill="none"/>${spark(0,-34,.7,'white')}</g>`,
    moon:`<path class="life-tail" d="M10-6Q25-4 21-17" stroke="#ffbe60" stroke-width="6" fill="none"/>
      <rect x="-13" y="-20" width="26" height="19" rx="6" fill="#edf9ff"/>${paws('#83adfc')}
      <g class="life-look"><circle cy="-31" r="23" fill="#b0eff9" stroke="#3a5388" stroke-width="3"/>
      <ellipse cy="-28" rx="15" ry="14" fill="#ffcb73"/>
      ${mirror('<path d="M9-39Q21-43 18-25Q10-21 9-39" fill="#ab653c"/>')}
      ${circle(0,-23,7,cream)}${eyes(7,-30)}<path d="M-3-25H3Q0-18-3-25" fill="${ink}"/>
      <path d="M-16-40Q-12-47-4-49" fill="none" stroke="#fff" stroke-width="3"/>
      <rect x="-14" y="-13" width="28" height="6" rx="3" fill="#5a84cb"/>${circle(0,-10,2,'#ffdb56')}</g>`,
    mountain:`<ellipse cy="-13" rx="15" ry="11" fill="#b66d44"/>${paws('#603e3d')}
      <g class="life-look">${mirror('<path d="M6-32C2-53 29-59 27-35Q23-46 18-42L14-29Z" fill="#d8a36a"/><path d="M9-42l6 3m-1-9 3 5" stroke="#95613b" fill="none"/><path d="M10-33Q34-36 20-26L9-25" fill="#e8945c"/>')}
      <path d="M-15-28Q-16-42 0-41Q16-42 15-28L10-15 0-7-10-15Z" fill="#df9762"/>
      <path d="M-5-38H5L3-24Q15-16 0-10Q-15-16-3-24Z" fill="${cream}" stroke="none"/>
      ${eyes(8,-28)}${nose}</g>
      <path d="M-12-13Q1-7 13-14L13-8Q0-1-13-8Z" fill="#e64d51"/>${circle(0,-7,3,'#ffdc76')}`,
    stars:`<g class="life-tail"><path d="M9-7Q32 0 28-20" fill="none" stroke="#554197" stroke-width="9"/><path d="M9-7Q32 0 28-20" fill="none" stroke="#b88aff" stroke-width="5"/>${spark(28,-22,1.25)}</g>
      <rect x="-12" y="-22" width="24" height="21" rx="10" fill="#8164cf"/>${paws('#eee5ff')}
      <g class="life-look"><path d="M-17-23L-16-46-5-38H6L17-46 17-22Q17-10 0-10Q-17-10-17-23Z" fill="#a489f1"/>
      ${mirror('<path d="M10-36L15-41 14-33Z" fill="#ffb6e0" stroke="none"/>')}
      ${circle(0,-18,8,'#eee7ff')}${eyes(9,-25,3)}${nose}${spark(0,-33,.72)}
      ${mirror('<path d="M13-19l9-2m-9 4 8 2" stroke="#fff3ff" stroke-width="1.4"/>')}</g>`
  };
  const flyers={
    garden:`<path d="M-10 0L-28 6-14-7" fill="#18928f"/><ellipse rx="17" ry="10" fill="#25be98"/><path d="M-12 4Q5 5 11-2Q6 14-12 4" fill="#fff2be" stroke="none"/><path d="M14-6L36-11 16-9" fill="${ink}"/><circle cx="10" cy="-7" r="9" fill="#18abb5"/>${circle(13,-9,2.2,ink)}<path class="life-flap" d="M3 0Q-10 6-24-23Q-3-22 3 0Z" fill="#489ce8"/>`,
    forest:`${mirror('<path class="life-flap" d="M8-4Q19-16 35-13Q32 1 15 6Z" fill="#994f37"/>')}
      <path d="M-15-19L-7-14H7L15-19Q22 16 0 15Q-22 16-15-19" fill="#be7550"/>
      ${mirror(circle(7,-4,7.8,cream))}${eyes(7,-4,3.8)}<path d="M-4 1H4L0 6Z" fill="#ffbf47"/>${mirror(circle(6,14,3,'#ffbc4d'))}`,
    crystal:`<path d="M-23 6L11-2" stroke="#563f98" stroke-width="6"/>${mirror('<path class="life-flap" d="M0 0L13-24 24-23 22-13 6 0 28 5 18 12Z" fill="#90faff" stroke="#5c6cd1"/>')}<circle r="8" fill="#8779f5"/>${eyes(4,-1,2)}`,
    moon:`<path d="M6-8L12-19" stroke-width="3"/>${circle(12,-20,4,'#ff6361')}
      <path class="life-flap" d="M0 0Q-33-32-6-26Q3-19 0 0" fill="#d5faff"/>
      <rect x="-19" y="-11" width="38" height="23" rx="11" fill="#ffbf43"/><path d="M-9-10V11" stroke-width="5"/><rect x="0" y="-7" width="20" height="15" rx="6" fill="#284888"/>${circle(6,0,2,'#9ffbff')}${circle(14,0,2,'#9ffbff')}`,
    mountain:`${mirror('<path class="life-flap" d="M5-3Q16-17 43-17L38-10 44-9Q30 3 9 5Z" fill="#895439"/>')}<path d="M-7-4H7L11 15H-11Z" fill="#703f31"/><circle cy="-4" r="11" fill="#fffcf4"/>${eyes(5,-6,2.2)}<path d="M-5-2L0 5 5-2Z" fill="#ffb23b"/>`,
    stars:`<path class="life-flap" d="M-18 3Q-35 3-41-17Q-27-18-25-12Q-21-23-15-21L-17-4" fill="#49cddc"/>
      <path d="M-26-6Q-11 0-5-11C17-33 45-4 22 12Q-9 25-26-6Z" fill="#57a9ea"/>
      <path d="M-17 5Q1 14 28 2Q18 27-17 5" fill="#c4fcff" stroke="none"/>${circle(17,-4,3,ink)}${circle(16,-5,1,'white')}${spark(3,-11,.7)}
      <path d="M-10 2Q-5 17 7 12L2 4" fill="#5086db"/>`
  };
  const residents={
    garden:['coelho','beija-flor'],forest:['raposa','coruja'],crystal:['axolote','libélula'],
    moon:['cão astronauta','abelha robótica'],mountain:['cabra montesa','águia'],stars:['gato estelar','baleia cósmica']
  };
  // Keep scenery behind the road, with silhouettes in the distance and larger
  // details at the front edge. All dimensions are in the island's 680×365 viewBox.
  const at=(x,y,scale,shape)=>`<g transform="translate(${x} ${y}) scale(${scale})">${shape}</g>`;
  const pine=`<ellipse rx="19" ry="5" fill="#132d5233"/><path d="M0 0V-21" stroke="#764938" stroke-width="6"/><path d="M0-78L-14-47H-8L-21-27H-13L-26-9Q0-2 26-9L13-27H21L8-47H14Z" fill="#16695c"/><path d="M0-78L-14-47H-8L-21-27H-13L-26-9L0-16Z" fill="#32b783"/><path d="M0-78L-10-55 0-60 10-55Z" fill="#c5f3d4"/>`;
  const blossom=`<path d="M0 0Q-17 4-20-13Q-7-13 0 0Q8-16 21-10Q17 2 0 0" fill="#24785a"/><path d="M0 0V-10" stroke="#1b7045" stroke-width="3"/><path d="M0-18C-12-28-16-13-10-12C-19-5-5 0 0-6C8 1 15-12 9-13C16-24 4-25 0-18" fill="currentColor"/>${circle(0,-14,4,'#ffbc47')}`;
  const shroom=`<path d="M-5 0L-3-16H4L6 0Z" fill="#ffe5c0"/><path d="M-14-12Q-4-39 13-15Q16-9-14-12" fill="#ff6658" stroke="#952b4f" stroke-width="1.2"/>${circle(-4,-19,2.8,cream)}${circle(6,-16,2,cream)}`;
  const geode=`<path d="M-14 0L-22-28-14-42-2-29 1-56 10-69 23-53 12-1Z" fill="#58dfef"/><path d="M-14 0L-14-42-2-29 0 0M10-69L23-53 12-1Z" fill="#4374c4"/><path d="M10-69L8-47 1-56M-14-42L-16-29-22-28" fill="#edffff"/>`;
  const crater=`<ellipse rx="28" ry="11" fill="#b2cced"/><ellipse cy="-2" rx="26" ry="10" fill="#394c83"/><ellipse cy="1" rx="21" ry="6" fill="#607aae"/>`;
  const starBush=`<path d="M0 0Q-21-4-19-21Q-6-24 0 0Q-6-32 12-34Q20-24 0 0Q10-17 24-14Q23 0 0 0" fill="#483494"/><path d="M0 0L-14-16M0 0L10-27M0 0L17-10" stroke="#b784fc" stroke-width="2"/>${spark(-12,-22,1)}${spark(11,-34,.7)}`;
  const scenes={
    garden:{
      horizon:'<path d="M0 210Q72 109 168 173Q231 94 326 164T470 129Q558 66 680 169V228H0Z" fill="#6acfa1"/>',
      back:`<path d="M286 125Q314 97 344 108T385 115L378 124" fill="#2fa06e"/>
        ${at(183,164,.76,pine)}${at(486,100,.55,pine)}`,
      front:`<path d="M309 125Q311 73 339 82Q365 78 365 123" stroke="#338959" fill="none" stroke-width="6"/>
        <g color="#ff85ac">${at(311,104,.6,blossom)}${at(335,90,.65,blossom)}${at(361,105,.65,blossom)}</g>`,
      border:blossom
    },
    forest:{
      horizon:Array.from({length:22},(_,i)=>at(i*33,215-i*2,.9+(i*13%6)*.16,pine)).join(''),
      back:[[142,175,.84],[179,164,1.07],[235,147,.82],[303,128,.93],[364,119,1.2],[390,121,.83],[440,109,.9],[483,94,.72]].map(p=>at(...p,pine)).join(''),
      front:`<path d="M317 127Q319 99 326 84L347 84 361 127Q345 117 341 128L329 128 330 119Z" fill="#835144"/><path d="M330 126v-10a7 7 0 1 1 14 0v10" fill="#432e43"/>${circle(339,117,1.8,'#ffe896')}${at(565,174,.8,pine)}`,
      border:shroom
    },
    crystal:{
      horizon:`<path d="M0 195L86 128 111 146 167 82 236 138 325 61 418 105 497 38 620 114 680 91V206Z" fill="#a983e6"/>`,
      back:`${at(183,163,.88,geode)}${at(306,127,.75,geode)}${at(368,122,1.36,geode)}${at(434,110,.93,geode)}`,
      front:`${spark(337,76,.98,'white')}${spark(381,53,.73,'white')}${spark(160,128,.65,'white')}`,
      border:geode
    },
    moon:{
      horizon:`<path d="M0 207Q159 30 394 95T680 84V215H0Z" fill="#7985d0"/>`,
      back:`${at(235,147,.74,crater)}${at(423,110,.54,crater)}${at(541,156,.61,crater)}`,
      front:`<g transform="translate(162 163)"><path d="M0 7V-22" stroke="#394277" stroke-width="5"/><path d="M-8-22L-23-59" stroke="#fff" stroke-width="3"/><path d="M-29-20Q7-3 15-43Z" fill="#f0f6ff" stroke="#7080b1" stroke-width="2"/>${circle(-23,-59,4,'#ff8453')}</g>
        <path d="M319 98Q329 84 343 87M350 89L354 92" fill="none" stroke="#73cee8" stroke-width="5" stroke-linecap="round"/>`,
      border:crater
    },
    mountain:{
      horizon:`<path d="M0 206L107 96 134 122 180 80 214 112 293 52 340 94 397 34 507 110 576 47 680 143V223Z" fill="#5176ac"/><path d="M77 126L107 96 134 122 109 116 99 122 95 116ZM350 84L397 34 448 70 413 62 398 78 386 63Z" fill="#fff"/>`,
      back:`${at(182,167,.9,pine)}${at(228,148,.7,pine)}${at(389,126,.84,pine)}${at(479,104,.6,pine)}`,
      front:'<g transform="translate(254 153)"><path d="M-26 0L-6-31H20L39-4 13 2Z" fill="#ef6230" stroke="#9f4238" stroke-width="1.5"/><path d="M-26 0L-6-31 13 2Z" fill="#ffc653"/><path d="M-17 0L-6-18 3 1Z" fill="#503946"/></g>',
      border:pine
    },
    stars:{
      horizon:'<path d="M0 180Q161 61 330 144T680 61" fill="none" stroke="#b374dd" stroke-width="22"/>',
      back:`${at(172,172,1.3,starBush)}${at(234,143,1.1,starBush)}${at(382,125,1.15,starBush)}${at(482,94,.8,starBush)}`,
      front:`<path d="M316 114H325M349 114H358" stroke="#ffdf8a" stroke-linecap="round" stroke-width="6"/>${spark(380,56,1.05)}`,
      border:starBush
    }
  };
  function landscape(svg,island,t){
    const sky=svg.querySelector('.world-sky'),scene=scenes[t.kind];
    const space=['moon','stars'].includes(t.kind);
    const distance=group(sky,'life-horizon',scene.horizon);
    const defs=svg.querySelector('defs');
    defs.insertAdjacentHTML('beforeend','<linearGradient id="life-fade" x2="0" y2="1"><stop offset=".5" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient><mask id="life-distance" maskUnits="userSpaceOnUse" x="0" y="0" width="680" height="230"><rect width="680" height="222" fill="url(#life-fade)"/></mask>');
    distance.setAttribute('mask','url(#life-distance)');
    sky.prepend(distance);
    if(space||t.kind==='crystal'){
      const lights=Array.from({length:29},(_,i)=>spark(24+i*113%632,14+i*37%113,.18+(i%4)*.14,'#fff')).join('');
      group(sky,'life-sparkles',lights);
    }
    const cliff=group(island,'life-cliffs',`
      <path d="M95 252L165 275 191 279 235 276 290 293 324 278 375 286 417 264 462 265 502 246 544 230 567 196 604 185" fill="none" stroke="#1a2444" stroke-width="9" opacity=".29"/>
      <path d="M97 257L120 263 141 288 119 281ZM193 280L235 276 226 299 205 298ZM271 289L290 294 299 325ZM346 281L377 285 393 316 374 310ZM461 263L494 247 482 291Z" fill="#101a4a" opacity=".24"/>
      <path d="M133 267L147 271 160 291ZM237 279L245 281 247 302ZM309 291L320 287 313 313ZM405 277L423 264 425 293ZM510 244L530 236 513 270Z" fill="${t.edge}" opacity=".18"/>`);
    const props=island.querySelector('.world-props');
    island.querySelector('.world-ground').before(cliff);
    if(t.kind==='garden'||t.kind==='forest'){
      const spill=group(island,'life-falls',`<path d="M217 274Q245 266 260 279L251 329Q240 336 229 328Z" fill="url(#water)"/>
       <path d="M221 275Q233 282 232 317M245 278L241 327M255 281L250 311" fill="none" stroke="#d5ffff" stroke-width="3" opacity=".8"/>
       <path d="M211 332Q211 325 221 326Q221 317 232 320Q239 312 247 321Q260 317 260 326Q272 325 271 332Z" fill="#d3fbff" opacity=".86"/>`);
      island.querySelector('.water-flow').before(spill);
    }
    if(t.kind==='moon'){
      // Lunar regolith has stones instead of flower tufts.
      for(const tuft of props.querySelectorAll('[data-life-prop="tuft"] > g')){
        tuft.innerHTML='<path d="M-5 0L-3-5 2-6 6-1 1 1Z" fill="#c3d6f3"/><path d="M-5 0L1-3 6-1 1 1" fill="#536a99"/>';
      }
    }
    const behind=group(island,'life-grove',scene.back);
    props.before(behind);
    const edges=t.kind==='moon'?[[148,245,.47],[312,269,.55],[445,233,.73],[511,214,.53]]:[[150,247,.53],[183,260,.42],[222,267,.54],[320,270,.41],[433,253,.45],[459,242,.63],[504,225,.46],[524,211,.36],[570,171,.53]];
    const detail=edges.map(([x,y,s],i)=>`<g color="${i%2?'#ff85b4':'#fff6dc'}">${at(x,y,t.kind==='garden'||t.kind==='forest'?s*1.54:s,scene.border)}</g>`).join('');
    props.after(group(island,'life-border',scene.front+detail));
    const road=island.querySelector('.world-road');
    road.before(group(island,'life-track',`<path d="${road.getAttribute('d')}" fill="none" stroke="#162043" stroke-width="26" stroke-linecap="round" transform="translate(0 3)" opacity=".23"/>`));
    if(t.kind==='crystal'||space){
      road.setAttribute('stroke','#463b80');
      road.nextElementSibling.setAttribute('stroke',space?'#e1ebff':'#e1fffc');
      road.nextElementSibling.nextElementSibling.setAttribute('stroke',space?'#7783c9':'#50abab');
    }
  }

  function wildlife(svg,island,kind){
    const [walker,flyer]=residents[kind];
    const line=`stroke="${ink}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
    const land=group(island,'life-animal',`<ellipse rx="25" ry="6" fill="#17234d" opacity=".29"/><g ${line} class="life-rest">${critters[kind]}</g>`,375,261);
    const air=group(island,'life-animal',`<g ${line} class="life-flight">${flyers[kind]}</g>`,210,58);
    // The avatar, destination flag and all seven hit areas remain on top.
    const road=island.querySelector('.world-road');
    road.before(land,air);
    land.dataset.species=walker;
    air.dataset.species=flyer;
    svg.querySelector('#map-desc').textContent+=' Animais da ilha: '+walker+' e '+flyer+'.';
  }

  const firefly = '<g class="life-firefly"><circle r="5" fill="#ffe583" opacity=".2"/><circle r="1.7" fill="#fff3af"/></g>';
  const satellite = '<g class="life-satellite"><path d="M-5-5H5V5H-5Z" fill="#e6dbff" stroke="#8872b8"/><path d="M-8-6H-20V6H-8ZM8-6H20V6H8Z" fill="#5c81b9" stroke="#a9ddec"/><path d="M-14-6V6M14-6V6M-20 0H-8M8 0H20" stroke="#a9ddec" stroke-width=".7"/><path d="M0-5V-10" stroke="#ffdc82"/></g>';

  function breeze(svg, limit) {
    // Keep the existing placement/scale on the outer group; animate a new inner group.
    const trees = [...svg.querySelectorAll('[data-life-prop="tree"]')].slice(0, limit);
    trees.forEach((prop, i) => {
      const source = prop.firstElementChild;
      const movement = document.createElementNS(ns, 'g');
      movement.setAttribute('class', 'life-breeze' + (i ? ' life-secondary' : ''));
      movement.style.setProperty('--life-delay', `${-i * 2.3 - 1.1}s`);
      [...source.children].filter(child => child.tagName !== 'ellipse').forEach(child => movement.append(child));
      source.append(movement);
    });
  }

  function mount(svg, theme, view) {
    const island = svg.querySelector('.world-island');
    if (!island || island.dataset.lifeMounted) return;
    if (!card) initialize();
    island.dataset.lifeMounted = 'true';
    svg.dataset.lifeKind = theme.kind;
    // Stable across renders; all children, including checkpoints, share this transform.
    island.style.setProperty('--life-duration', `${6 + view % 6 * .43}s`);
    island.style.setProperty('--life-delay', `${-(view % 11 + 1) * .79}s`);
    island.style.setProperty('--life-lift', `${-(4 + view % 3 * .6)}px`);
    svg.style.setProperty('--life-scene-delay', `${-(view % 7) * 1.37}s`);

    const sky = svg.querySelector('.world-sky');
    sky.setAttribute('aria-hidden', 'true');
    landscape(svg,island,theme);
    wildlife(svg,island,theme.kind);
    sky.querySelector('path[fill="#c9e8ff"]')?.classList.add('life-secondary');
    if (theme.kind === 'garden') {
      breeze(svg, 1);
      group(island, 'life-secondary', '<ellipse class="life-pond-ring" rx="13" ry="3" fill="none" stroke="#e0ffff" stroke-width="1"/>', 270, 163);
    } else if (theme.kind === 'forest') {
      breeze(svg, 1);
      group(island, 'life-secondary', firefly, 469, 233);
    } else if (theme.kind === 'crystal') {
      const crystals = [...svg.querySelectorAll('[data-life-prop="crystal"]')].slice(0, 2);
      crystals.forEach((prop, i) => group(prop.firstElementChild, i ? 'life-secondary' : '',
        '<path class="life-crystal-glint" d="m0-46 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#f3ffff"/>'));
    } else if (theme.kind === 'moon') {
      group(island, 'life-secondary', '<circle class="life-beacon" r="2.5" fill="#ffdc82"/>', 298, 78);
    } else if (theme.kind === 'mountain') {
      group(island, 'life-secondary', '<g class="life-mist"><path d="M-25 0Q-13-5 0 0T25 0" fill="none" stroke="#e1f7f4" stroke-width="2" opacity=".55"/></g>', 355, 260);
    } else if (theme.kind === 'stars') {
      group(island, 'life-object', satellite, 438, 58);
      const stars = sky.querySelector('.life-sparkles');
      stars.classList.add('life-starlight');
      group(island, 'life-secondary', '<path class="life-observatory-light" d="M0 0h8" stroke="#ffdc82" stroke-width="2" stroke-linecap="round"/>', 333, 108);
    }
    card.classList.add('life-ready');
    update();
  }
  window.IslandLife = Object.freeze({mount});
})();
