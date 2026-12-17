/* ES5 loader: no requests until activation; queues calls while the core loads. */
(function(w,d){
  /* Function declarations stay outside the try: an ES5 build then keeps them plain (the loader budget is 2 KiB gzip). */
  /* A click (i) waits on the launcher, also during an eager load, and is replayed by cdn.js; an eager load alone leaves it usable and quiet. */
  function load(i){
    if(!user||!options.project)return;
    if(i){wanted=1;if(button)button.disabled=true;}
    if(loading)return;
    loading=true;
    var s=d.createElement('script');s.type='module';s.src=base+'cdn.js';if(nonce)s.nonce=nonce;
    s.onerror=function(){try{loading=false;if(button){button.disabled=false;if(wanted)button.setAttribute('aria-label',options.lang==='pl'?'Nie udało się wczytać uwag. Kliknij, aby ponowić.':'Could not load feedback. Click to retry.');}}catch(e){}};
    d.head.appendChild(s);
  }
  /* Eager SDK load: pinned markers, or (with a launcher, which draws the summary) tuix opened here for this project within 30 days. */
  function eager(){
    try{var s=localStorage,p=options.project,t=+s.getItem('tuix:active:'+p);return (s.getItem('tuix:markers:'+p)||'').indexOf('on:')===0||options.launcher!==false&&t>0&&new Date-t<2592e6;}catch(e){return false;}
  }
  function launcher(){
    if(host){host.remove();host=null;}
    if(!user||!options.project||w.Shopify&&w.Shopify.designMode)return;
    host=d.createElement('tuix-widget');host.setAttribute('data-tuix-bootstrap','');
    host.style.cssText='all:initial!important;color-scheme:inherit!important;position:fixed!important;z-index:2147483646!important;bottom:calc(16px + env(safe-area-inset-bottom,0px))!important;'+(options.position==='bottom-left'?'left':'right')+':16px!important;';
    var root=host.attachShadow({mode:'closed'}),style=d.createElement('style');if(nonce)style.nonce=nonce;
    function control(id,label,command,svg){var b=d.createElement('button');b.id=id;b.type='button';b.innerHTML=svg;b.setAttribute('aria-label',label);b.onclick=function(){stub(command);};return b;}
    function dot(id,path,label,command){var b=control(id,label,command,'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">'+path+'</svg>');b.className='d';root.append(b);}
    style.textContent='button{all:initial;color-scheme:inherit;display:grid;cursor:pointer}:focus-visible{outline:auto}:disabled{cursor:wait}.d{position:absolute;left:6px;padding:8px;background:light-dark(#fff,#262041);color:light-dark(#231d3d,#efeaff);border:1px solid #8b83ab;border-radius:50%;visibility:hidden}.d:hover{border:1px solid}#g{bottom:96px}#r{bottom:52px}svg{pointer-events:none}:host(:hover) .d,:host(:focus-within) .d{visibility:visible}@media(prefers-reduced-motion:no-preference){:hover>[paint-order]{translate:0 -2px}:disabled circle{animation:s 4.2s infinite}@keyframes s{37%,53%{translate:0 -13px}60%{translate:0}}}';
    button=control('tuix-launcher','Open tuix feedback','comment','<svg width="48" viewBox="1 2 64 64" fill="var(--tuix-mark,light-dark(#2b1f37,#efeaff))" stroke="var(--tuix-edge,light-dark(#fff,#2b1f37))" stroke-width="4" paint-order="stroke"><path d="M16 23H25C29 23 30 25 30 28C30 34 35 39 41 39C47 39 52 34 52 28C52 25 54 23 57 25C60 27 61 31 61 35V36C61 43 57 48 50 48H17C10 48 5 43 5 36V34C5 28 9 23 16 23Z"/><circle cx="41" cy="27.5" r="6.75" fill="#f0906a"/></svg>');
    root.append(style);if(options.launcher!==false){root.append(button);dot('r','<path d="M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01"/>','Reports','open');dot('g','<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>','Feedback settings','settings');}(d.body||d.documentElement).appendChild(host);
    if(options.showPinsOnLoad||/[?&]tuix=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:&|$)/i.test(w.location.search))stub('open');
    else if(eager())load();
  }
  function stub(command,value){
    try{
    q.push([command,value,(command==='open'||command==='comment')&&w.performance&&typeof w.performance.now==='function'?w.performance.now():undefined]);
    if(command==='init'||command==='config'){for(var k in value)if(Object.prototype.hasOwnProperty.call(value,k))options[k]=value[k];launcher();}
    if(command==='identify'){user=value;launcher();}
    if(command==='open'||command==='comment'||command==='settings')load(1);
    if(command==='destroy'){if(host)host.remove();host=null;user=null;options={};}
    }catch(e){loading=false;try{if(button)button.disabled=false;}catch(e){}}
  }
  try{
  if(!Element.prototype.attachShadow||w.tuix&&w.tuix.loaded)return;
  var prior=w.tuix,q=prior&&prior.q||[],options={},user=null,host,button,loading=false,wanted;
  var script=d.currentScript,base=script?script.src.replace(/[^/]*$/,'' ):'',nonce=script&&script.nonce;
  stub.q=q;stub.loaded=true;w.tuix=stub;
  var pending=q.splice(0);for(var i=0;i<pending.length;i++){try{stub.apply(null,pending[i]);}catch(e){}}
  }catch(e){}
})(window,document);
