const select = selector => document.querySelector(selector);
const cover = select('#cover');
const clock = select('#clock');
const target = Date.parse(select('time').dateTime);
const form = select('form');
const feedback = select('[role=status]');
const messages = select('#messages');
const music = select('#music');
let opened = false;
const song = select('#soundtrack');
const startSong = song ? setupAudio(song) : setupYouTube();

function setupAudio(audio){
  const updateButton = () => {
    music.textContent = audio.paused ? '▶' : 'Ⅱ';
    music.setAttribute('aria-label', audio.paused ? 'تشغيل الأغنية' : 'إيقاف الأغنية مؤقتًا');
  };
  audio.onplaying = audio.onpause = updateButton;
  audio.onended = () => { audio.currentTime = audio.src.endsWith('#t=25') ? 25 : 0; };
  const fallback = () => {
    select('#song').hidden = false;
    music.textContent = '♫';
    music.setAttribute('aria-label','اسمع وأخيرًا على يوتيوب');
    music.onclick = () => select('#song a').click();
  };
  audio.onerror = fallback;
  select('#song').hidden = true;
  async function play(){
    try {
      await audio.play();
    } catch(error){
      if(error.name === 'NotAllowedError') updateButton();
      else if(error.name !== 'AbortError') fallback();
    }
  }
  music.onclick = () => audio.paused ? play() : audio.pause();
  return play;
}

function setupYouTube(){
  const videoId = 'GMihmMfeazY';
  let player;

  let playing = false;
  let unavailable = false;

  function useSongLink(){
    unavailable = true;
    select('#player').hidden = true;
    music.textContent = '♫';
    music.setAttribute('aria-label','اسمع وأخيرًا على يوتيوب من الثانية ٢٥');
    music.onclick = () => select('#song a').click();
  }

  function playVideo(){
    if(!player || unavailable) return;
    player.unMute();
    player.playVideo();
  }
  music.onclick = () => {
    if(!player){
      select('#song').scrollIntoView({block:'center'});
      return;
    }
    if(playing) player.pauseVideo();
    else playVideo();
  };
  window.onYouTubeIframeAPIReady = () => {
    new YT.Player('player',{
      videoId,
      width: '100%',
      height: '220',
      playerVars:{start:25,playsinline:1,rel:0,origin:location.origin},
      events:{
        onReady(event){
          player = event.target;
          player.getIframe().title = 'وأخيرًا — محمود العسيلي وصابرين';
          if(opened) playVideo();
        },
        onStateChange(event){
          if(unavailable) return;
          playing = event.data === YT.PlayerState.PLAYING;
          music.textContent = playing ? 'Ⅱ' : '▶';
          music.setAttribute('aria-label',playing ? 'إيقاف الأغنية مؤقتًا' : 'تشغيل الأغنية');
        },
        onError:useSongLink
      }
    });
  };
  const api = document.createElement('script');
  api.src = 'https://www.youtube.com/iframe_api';
  api.onerror = useSongLink;
  document.head.append(api);
  return playVideo;
}

if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const petals = select('#petals');
  for(let i = 0; i < 18; i++){
    const petal = document.createElement('i');
    petal.style.left = (i+Math.random()) * 100 / 18 + '%';
    petal.style.width = 7 + Math.random()*9 + 'px';
    petal.style.animationDuration = 9 + Math.random()*9 + 's';
    petal.style.animationDelay = -Math.random()*18 + 's';
    petals.append(petal);
  }
}
const ar = n => n.toLocaleString('ar-EG');
for(const day of ['س','ح','ن','ث','ر','خ','ج','','','',...Array.from({length:31},(_,i)=>i+1)]){
  const cell=document.createElement(day===25?'strong':typeof day==='number'?'span':'b');
  cell.textContent=ar(day);
  select('#month').append(cell);
}
const digits=['يوم','ساعة','دقيقة','ثانية'].map(unit=>{
  const box=document.createElement('span');
  const digit=document.createElement('b');
  box.append(digit,unit);
  clock.append(box);
  return digit;
});
function tick(){
  const left=target-Date.now();
  if(left<=0){
    select('.timer').hidden=true;
    return;
  }
  const s=Math.ceil(left/1000);
  [Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].forEach((n,i)=>{
    const el=digits[i], value=ar(n);
    if(value===el.textContent)return;
    if(el.textContent && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      const old=el.cloneNode(true);
      old.className='old';
      el.before(old);
      old.animate([{transform:'translateY(0)'},{transform:'translateY(65%)',opacity:0}],260).onfinish=()=>old.remove();
      el.animate([{transform:'translateY(-60%)',opacity:0},{transform:'none',opacity:1}],{duration:380,easing:'ease-out'});
    }
    el.textContent=value;
  });
  setTimeout(tick,left%1000+12);
}
const reveal = new IntersectionObserver(entries => {
  for(const item of entries){
    if(item.isIntersecting){
      item.target.classList.add('visible');
      reveal.unobserve(item.target);
    }
  }
});
select('#open').onclick = async event => {
  event.currentTarget.disabled = true;
  opened = true;
  music.hidden = false;
  startSong();
  // Wait for the cover itself, even on mobile WebViews without subtree animation support.
  await new Promise(resolve => {
    function finish(event){
      if(event && event.target !== cover) return;
      clearTimeout(timeout);
      cover.removeEventListener('animationend',finish);
      resolve();
    }
    const timeout = setTimeout(finish,2950);
    cover.addEventListener('animationend',finish);
    cover.classList.add('opening');
  });
  cover.remove();
  select('main').hidden = false;
  window.scrollTo({top:0,behavior:'instant'});
  select('.paper h2').focus({preventScroll:true});
  document.querySelectorAll('.rise').forEach(el => reveal.observe(el));
  tick();
  loadWishes();
  setInterval(() => { if(!document.hidden) loadWishes(); },5000);
};

let version = 0;
let previous = '';
async function loadWishes(){
  const number = ++version;
  try{
    const response = await fetch("https://marwan-radwa.butzy.chatgpt.site/api/wishes");
    if(!response.ok) throw Error();
    const data = await response.text();
    if(number !== version || previous === data) return;
    const cards = JSON.parse(data).map(({name,message}) => {
      const card = document.createElement('article');
      const author = document.createElement('b');
      author.textContent = name || 'من محبّ';
      const note = document.createElement('p');
      note.dir = 'auto';
      note.textContent = message;
      card.append(author,note);
      return card;
    });
    messages.replaceChildren(...cards);
    previous = data;
  }catch{
    if(!previous) messages.textContent = 'تعذّر تحميل الرسائل، بنحاول تاني…';
  }
}

let requestId;
form.oninput = () => { requestId = null; feedback.textContent = ''; };
form.onsubmit = async event => {
  event.preventDefault();
  const message = form.elements.wish.value.trim();
  if(!message){
    feedback.textContent = 'اكتب رسالتك الأول';
    return;
  }
  requestId ||= crypto.randomUUID();
  const payload = {id:requestId,name:form.elements.guest.value.trim(),message};
  for(const field of form.elements) field.disabled = true;
  feedback.textContent = 'جاري النشر…';
  try{
    const response = await fetch("https://marwan-radwa.butzy.chatgpt.site/api/wishes",{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)
    });
    if(response.status === 429){
      feedback.textContent = 'استنى دقيقة وجرب تاني';
      return;
    }
    if(!response.ok) throw Error();
    form.reset();
    requestId = null;
    feedback.textContent = 'رسالتك وصلت، شكرًا من القلب ♥';
    await loadWishes();
  }catch{
    feedback.textContent = 'تعذّر النشر، جرّب تاني';
  }finally{
    for(const field of form.elements) field.disabled = false;
  }
};


