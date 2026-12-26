const DB_NAME='sk-music-pro-db', STORE='tracks';
const audio=document.getElementById('audio');
let db, tracks=[], currentId=null, toastTimer;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function notify(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2600)}
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB_NAME,1);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains(STORE)){const s=d.createObjectStore(STORE,{keyPath:'id'});s.createIndex('addedAt','addedAt')}};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function allTracks(){return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error)})}
function putTrack(track){return new Promise((resolve,reject)=>{const r=db.transaction(STORE,'readwrite').objectStore(STORE).put(track);r.onsuccess=resolve;r.onerror=()=>reject(r.error)})}
function deleteTrack(id){return new Promise((resolve,reject)=>{const r=db.transaction(STORE,'readwrite').objectStore(STORE).delete(id);r.onsuccess=resolve;r.onerror=()=>reject(r.error)})}
function fmt(n){if(!Number.isFinite(n))return'0:00';return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')}
function safeTitle(t){return (t||'Untitled track').replace(/\.[^.]+$/,'')}
async function refresh(){tracks=await allTracks();render()}
function getCurrent(){return tracks.find(t=>t.id===currentId)}
function renderList(target,items,emptyText='No songs here yet.'){
 const el=$(target); if(!items.length){el.className='song-list empty-state';el.innerHTML=`<div class="empty-icon">♫</div><h3>${emptyText}</h3><p>Add audio files or direct audio links to see them here.</p>`;return}
 el.className='song-list';el.innerHTML=items.map(t=>`<div class="song-row"><div class="song-cover">♫</div><div style="min-width:0"><div class="song-name">${esc(t.title)}</div><div class="song-sub">${esc(t.artist||'Your music')}${t.offline?' · <span style="color:#72e0b0">Saved offline</span>':' · Online source'}</div></div><div class="row-actions"><button class="icon-btn" data-play="${esc(t.id)}">▶ Play</button><button class="icon-btn ${t.offline?'saved':''}" data-save="${esc(t.id)}">${t.offline?'✓ Saved':'⇩ Save'}</button><button class="icon-btn" data-like="${esc(t.id)}">${t.favorite?'♥':'♡'}</button></div><span class="duration">${fmt(t.duration||0)}</span></div>`).join('');
}
function render(){const q=$('searchInput').value.trim().toLowerCase();const filtered=tracks.filter(t=>(t.title+' '+(t.artist||'')).toLowerCase().includes(q));renderList('recentList',[...filtered].sort((a,b)=>b.addedAt-a.addedAt).slice(0,5),'Your music starts here');renderList('libraryList',filtered,'Your library is empty');renderList('offlineList',filtered.filter(t=>t.offline),'No offline songs yet');renderList('favoriteList',filtered.filter(t=>t.favorite),'No favorites yet')}
function showView(view){['home','library','offline','favorites'].forEach(v=>$(v+'View').classList.toggle('hidden',v!==view));document.querySelectorAll('.nav[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view))}
function currentSource(t){return t.offline&&t.blob?URL.createObjectURL(t.blob):t.url}
async function playTrack(id){const t=tracks.find(x=>x.id===id);if(!t)return;try{if(audio.dataset.objectUrl)URL.revokeObjectURL(audio.dataset.objectUrl);const src=currentSource(t);if(src.startsWith('blob:'))audio.dataset.objectUrl=src;else delete audio.dataset.objectUrl;audio.src=src;currentId=id;$('playerTitle').textContent=t.title;$('playerArtist').textContent=t.artist|| (t.offline?'Available offline':'Online audio');$('playerCover').textContent='♫';$('favoriteCurrent').classList.toggle('liked',!!t.favorite);await audio.play();$('playBtn').textContent='Ⅱ'}catch(e){notify('Could not play this source. Check the audio link or try an audio file.');console.warn(e)}}
async function saveOffline(id){const t=tracks.find(x=>x.id===id);if(!t)return;if(t.offline){notify('This song is already saved offline.');return}if(!t.url){notify('No online source found.');return}try{notify('Downloading audio for offline use…');const res=await fetch(t.url);if(!res.ok)throw new Error('HTTP '+res.status);const blob=await res.blob();if(!blob.type.startsWith('audio/')&&blob.size<1000)throw new Error('Not an audio file');t.blob=blob;t.offline=true;await putTrack(t);await refresh();notify('Saved offline on this device ✓')}catch(e){notify('Could not save: server may block downloads (CORS) or require sign-in.');console.warn(e)}}
async function addFiles(list){for(const file of list){if(!file.type.startsWith('audio/'))continue;const t={id:crypto.randomUUID(),title:safeTitle(file.name),artist:'Local audio file',url:'',blob:file,offline:true,favorite:false,addedAt:Date.now(),duration:0};await putTrack(t)}await refresh();notify('Audio added to your offline library ✓')}
function addUrl(){const url=$('urlInput').value.trim(),title=$('titleInput').value.trim();if(!/^https?:\/\//i.test(url)){notify('Enter a valid direct audio URL.');return}const t={id:crypto.randomUUID(),title:title||safeTitle(decodeURIComponent(url.split('/').pop().split('?')[0])||'Online track'),artist:'Online audio',url,offline:false,favorite:false,addedAt:Date.now(),duration:0};putTrack(t).then(()=>refresh()).then(()=>{ $('addDialog').close();$('urlInput').value='';$('titleInput').value='';notify('Audio link added. Press Play to listen.')})}
document.addEventListener('click',async e=>{const p=e.target.closest('[data-play]'),s=e.target.closest('[data-save]'),l=e.target.closest('[data-like]'),v=e.target.closest('[data-view]');if(p)playTrack(p.dataset.play);if(s)saveOffline(s.dataset.save);if(l){const t=tracks.find(x=>x.id===l.dataset.like);if(t){t.favorite=!t.favorite;await putTrack(t);await refresh()}}if(v)showView(v.dataset.view)});
function openAdd(){$('addDialog').showModal()}
['addMusicTop','addFirst','addLibrary'].forEach(id=>$(id).addEventListener('click',openAdd));
$('fileInput').addEventListener('change',e=>{if(e.target.files.length)addFiles(e.target.files);e.target.value=''});
$('addUrlBtn').addEventListener('click',addUrl);
$('searchInput').addEventListener('input',render);
$('playBtn').addEventListener('click',()=>{if(!audio.src){if(tracks[0])playTrack(tracks[0].id);return}if(audio.paused){audio.play();$('playBtn').textContent='Ⅱ'}else{audio.pause();$('playBtn').textContent='▶'}});
$('prevBtn').addEventListener('click',()=>{const i=tracks.findIndex(t=>t.id===currentId);if(i>0)playTrack(tracks[i-1].id)});
$('nextBtn').addEventListener('click',()=>{const i=tracks.findIndex(t=>t.id===currentId);if(i>=0&&i<tracks.length-1)playTrack(tracks[i+1].id)});
audio.addEventListener('timeupdate',()=>{$('currentTime').textContent=fmt(audio.currentTime);$('duration').textContent=fmt(audio.duration);$('seekBar').value=audio.duration?audio.currentTime/audio.duration*1000:0});
audio.addEventListener('loadedmetadata',async()=>{const t=getCurrent();if(t&&Number.isFinite(audio.duration)){t.duration=audio.duration;await putTrack(t);await refresh()}});
audio.addEventListener('ended',()=>{const i=tracks.findIndex(t=>t.id===currentId);if(i>=0&&i<tracks.length-1)playTrack(tracks[i+1].id);else $('playBtn').textContent='▶'});
$('seekBar').addEventListener('input',e=>{if(audio.duration)audio.currentTime=Number(e.target.value)/1000*audio.duration});
$('volumeBar').addEventListener('input',e=>audio.volume=Number(e.target.value));
$('favoriteCurrent').addEventListener('click',async()=>{const t=getCurrent();if(!t)return;t.favorite=!t.favorite;await putTrack(t);$('favoriteCurrent').classList.toggle('liked',t.favorite);$('favoriteCurrent').textContent=t.favorite?'♥':'♡';await refresh()});
function network(){const on=navigator.onLine;$('networkStatus').textContent=on?'Online':'Offline';document.querySelector('.online-pill i').style.background=on?'#72e0b0':'#f2b66d'}
window.addEventListener('online',network);window.addEventListener('offline',network);
(async()=>{try{db=await openDB();await refresh();network();audio.volume=.85;if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});}catch(e){notify('Storage is unavailable in this browser.');console.error(e)}})();
