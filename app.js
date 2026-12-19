(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  let data, trackIndex=0, playing=false, activeCategory=null, activePhoto=null, wasPlayingBeforeVideo=false, seekAfterMetadata=false;
  const audio=$('#audio'), entrance=$('#entrance'), experience=$('#experience');
  const safeText = (v='') => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const asset = s => s || '';
  const img = (m, cls='memory-photo', eager=false) => `<img class="${cls}" src="${asset(m.src)}" alt="${safeText(m.caption || 'A memory of us')}" loading="${eager?'eager':'lazy'}" decoding="async" onerror="this.classList.add('image-missing');this.alt='Photo could not be loaded';this.removeAttribute('src')">`;

  fetch('data.json').then(r=>{if(!r.ok) throw new Error('Could not load data.json'); return r.json();}).then(json=>{
    data=json;
    buildExperience();
    bindControls();
    updateTrack();
  }).catch(err=>{console.error(err); alert('The memory archive could not load. Please open this folder through a local web server or hosted website, not directly as a file.');});

  function buildExperience(){
    const corridor=$('#corridor');
    corridor.innerHTML = data.categories.map((c,i)=>`
      <section id="${safeText(c.id)}" class="wall-section ${i%2?'right-wall':'left-wall'}">
        <div class="wall-copy"><p class="eyebrow">CHAPTER 0${i+1} · ${String(c.memories.length).padStart(2,'0')} MEMORIES</p>
          <h3>${safeText(c.title)}</h3><p>${safeText(c.subtitle)}</p>
          <button class="text-link open-gallery" data-category="${safeText(c.id)}">STEP INSIDE <span>↗</span></button></div>
        <button class="hero-frame open-gallery" data-category="${safeText(c.id)}" aria-label="Open ${safeText(c.title)} gallery">
          ${c.memories[0]?img(c.memories[0]):''}<span class="frame-caption">${safeText(c.intro)}</span><span class="frame-number">0${i+1} / 04</span>
        </button><span class="wall-light"></span>
      </section>`).join('') + `<div class="corridor-end reveal"><p class="eyebrow">KEEP GOING, BABY</p><h3>There's more<br><em>at the end.</em></h3></div>`;

    const fameWall = $('#fameWall');
    const star = fameWall.querySelector('.tiny-star');
    fameWall.innerHTML = '';
    data.allPhotos.forEach((m,i) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'fame-photo-card';
      tile.dataset.photo = String(i);
      tile.setAttribute('aria-label', `Open memory ${i+1}`);
      const photo = document.createElement('img');
      photo.className = 'fame-photo-image';
      photo.src = m.src;
      photo.alt = m.caption || `Memory ${i+1}`;
      photo.loading = i < 24 ? 'eager' : 'lazy';
      photo.decoding = 'async';
      photo.addEventListener('error', () => {
        tile.classList.add('photo-load-error');
        photo.alt = 'Photo could not be loaded';
      }, { once:true });
      const caption = document.createElement('span');
      caption.className = 'fame-photo-caption';
      caption.textContent = m.wallNote || m.caption || `A memory from our story · ${i+1}`;
      const index = document.createElement('small');
      index.className = 'fame-photo-index';
      index.textContent = `S & M · ${String(i+1).padStart(3,'0')}`;
      tile.append(photo,caption,index);
      fameWall.appendChild(tile);
    });
    if (star) fameWall.appendChild(star);
    $('#chapterNav').innerHTML = `<button data-jump="beginning">THE BEGINNING</button>`+
      data.categories.map(c=>`<button data-jump="${safeText(c.id)}">${safeText(c.title)}</button>`).join('')+
      `<button data-jump="wall-of-fame">WALL OF FAME</button>`+(data.videos.length?`<button data-jump="little-films">LITTLE FILMS</button>`:'');
    if(data.videos.length){
      $('#videoGrid').innerHTML=data.videos.map((v,i)=>`<button class="video-card" data-video="${i}"><span>▶</span><span>${safeText(v.title)}</span><small>VIDEO ${String(i+1).padStart(2,'0')}</small></button>`).join('');
    } else {
      $('#videoGrid').innerHTML=`<div class="video-empty"><span>✦</span><h3>Our little films are waiting.</h3><p>Add your video clips to the <code>assets/videos</code> folder and we'll bring them into this chapter with their original sound.</p><small>THE MOVING MEMORIES CHAPTER IS READY FOR YOUR CLIPS</small></div>`;
    }
    $('#trackCount').textContent=`${data.tracks.length} TRACKS`;
    $('#queue').innerHTML=data.tracks.map((t,i)=>`<button class="queue-item" data-track="${i}"><span>${String(i+1).padStart(2,'0')}</span><span>${safeText(t.title)}<small>${safeText(t.artist)}</small></span></button>`).join('');
    $('#fmPill').hidden=false;
    setupReveals();
  }

  function setupReveals(){
    const nodes=$$('.reveal, .wall-section');
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){nodes.forEach(n=>n.classList.add('is-visible'));return;}
    if('IntersectionObserver' in window){
      const io=new IntersectionObserver(entries=>entries.forEach(e=>{
        if(e.isIntersecting){e.target.classList.add('is-visible');io.unobserve(e.target);}
      }),{threshold:.12,rootMargin:'0px 0px -7% 0px'});
      nodes.forEach(n=>io.observe(n));
    } else nodes.forEach(n=>n.classList.add('is-visible'));
    // GSAP adds a restrained forward-travel parallax while each wall crosses the viewport.
    // CSS/IntersectionObserver remains the fallback if the CDN is unavailable.
    const initGsap=()=>{
      if(!window.gsap || !window.ScrollTrigger) return;
      gsap.registerPlugin(ScrollTrigger);
      $$('.wall-section').forEach((section,i)=>{
        const image=$('.hero-frame',section), copy=$('.wall-copy',section);
        gsap.fromTo(image,{y:window.innerWidth<700?18:42,scale:.97,rotateZ:i%2?2.5:-2.5},{
          y:window.innerWidth<700?-10:-35,scale:1,rotateZ:i%2?1.5:-1.5,ease:'none',
          scrollTrigger:{trigger:section,start:'top bottom',end:'bottom top',scrub:window.innerWidth<700?.45:.8}
        });
        gsap.fromTo(copy,{y:24,opacity:.65},{y:-18,opacity:1,ease:'none',
          scrollTrigger:{trigger:section,start:'top bottom',end:'bottom top',scrub:.6}});
      });
    };
    if(window.gsap && window.ScrollTrigger) initGsap();
    else window.addEventListener('load',initGsap,{once:true});
  }

  function bindControls(){
    $('#door').addEventListener('click',()=>{
      const door=$('#door'); if(door.classList.contains('open')) return;
      door.classList.add('open');
      // Start the first track from this user gesture so mobile browsers allow playback.
      startMusicAtOpening();
      setTimeout(()=>{entrance.style.opacity='0';setTimeout(()=>{entrance.hidden=true;experience.hidden=false;window.scrollTo(0,0);setupReveals();},500);},1450);
    });
    $('#navTrigger').addEventListener('click',()=>$('#chapterNav').hidden=!$('#chapterNav').hidden);
    $('#wallReveal')?.addEventListener('click',()=>$('#wall-of-fame').scrollIntoView({behavior:'smooth',block:'start'}));
    $('#chapterNav').addEventListener('click',e=>{const b=e.target.closest('[data-jump]');if(!b)return;document.getElementById(b.dataset.jump)?.scrollIntoView({behavior:'smooth'});$('#chapterNav').hidden=true;});
    $('#corridor').addEventListener('click',e=>{const b=e.target.closest('[data-category]');if(b)openGallery(b.dataset.category);});
    $('#fameWall').addEventListener('click',e=>{const b=e.target.closest('[data-photo]');if(b)openPhoto(data.allPhotos[Number(b.dataset.photo)]);});
    $('#closeGallery').addEventListener('click',closeGallery);
    $('#galleryModal').addEventListener('click',e=>{if(e.target===$('#galleryModal'))closeGallery();});
    $('#galleryGrid').addEventListener('click',e=>{
      const p=e.target.closest('[data-memory]'); if(p)openPhoto(activeCategory.memories[Number(p.dataset.memory)]);
      const v=e.target.closest('[data-video]'); if(v)openVideo(data.videos[Number(v.dataset.video)]);
    });
    $('#closePhoto').addEventListener('click',closePhoto); $('#photoViewer').addEventListener('click',e=>{if(e.target===$('#photoViewer'))closePhoto();});
    $('#secretTrigger').addEventListener('click',()=>$('#secretBackdrop').hidden=false);
    $('#closeSecret').addEventListener('click',()=>$('#secretBackdrop').hidden=true);
    $('#secretBackdrop').addEventListener('click',e=>{if(e.target===$('#secretBackdrop'))$('#secretBackdrop').hidden=true;});
    $('#playerToggle').addEventListener('click',togglePlayer); $('#queueToggle').addEventListener('click',togglePlayer);
    $('#closePlayer').addEventListener('click',()=>$('#playerPanel').hidden=true);
    ['playToggle','panelPlay'].forEach(id=>$('#'+id).addEventListener('click',togglePlayback));
    ['previousTrack','panelPrevious'].forEach(id=>$('#'+id).addEventListener('click',()=>changeTrack(-1)));
    ['nextTrack','panelNext'].forEach(id=>$('#'+id).addEventListener('click',()=>changeTrack(1)));
    $('#volume').addEventListener('input',e=>audio.volume=Number(e.target.value));
    $('#queue').addEventListener('click',e=>{const b=e.target.closest('[data-track]');if(b){trackIndex=Number(b.dataset.track);updateTrack();play();}});
    audio.addEventListener('ended',()=>changeTrack(1)); audio.addEventListener('error',()=>{playing=false;syncPlayButtons();});
    $('#videoGrid').addEventListener('click',e=>{const b=e.target.closest('[data-video]');if(b)openVideo(data.videos[Number(b.dataset.video)]);});
    $('#closeVideo').addEventListener('click',closeVideo);
    $('#videoOverlay').addEventListener('click',e=>{if(e.target===$('#videoOverlay'))closeVideo();});
    window.addEventListener('scroll',()=>{const max=document.documentElement.scrollHeight-innerHeight;$('#progress').style.transform=`scaleX(${max>0?scrollY/max:0})`;},{passive:true});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeGallery();closePhoto();closeVideo();$('#playerPanel').hidden=true;$('#chapterNav').hidden=true;$('#secretBackdrop').hidden=true;}});
  }
  function openGallery(id){
    activeCategory=data.categories.find(c=>c.id===id); if(!activeCategory)return;
    $('#galleryEyebrow').textContent=`A CHAPTER OF US · ${activeCategory.memories.length} PHOTOGRAPHS`;
    $('#galleryTitle').textContent=activeCategory.title; $('#galleryIntro').textContent=activeCategory.intro;
    const videos=data.videos.filter(v=>v.category===id);
    let html='';
    activeCategory.memories.forEach((m,i)=>{
      html+=`<button class="gallery-photo" data-memory="${i}">${img(m)}<span>${safeText(m.caption||'A little memory')}</span></button>`;
      if(videos[i])html+=`<button class="gallery-photo" data-video="${data.videos.indexOf(videos[i])}"><span class="video-thumb">▶</span><span>${safeText(videos[i].title)}</span><small class="video-label">A MOVING MEMORY · ORIGINAL SOUND</small></button>`;
    });
    $('#galleryGrid').innerHTML=html; $('#galleryModal').hidden=false; document.body.style.overflow='hidden';
  }
  function closeGallery(){ $('#galleryModal').hidden=true; if($('#photoViewer').hidden)document.body.style.overflow='';}
  function openPhoto(m){if(!m)return;activePhoto=m;$('#viewerImage').src=m.src;$('#viewerImage').alt=m.caption||'A memory of us';$('#viewerCaption').textContent=m.caption||'';$('#photoViewer').hidden=false;}
  function closePhoto(){ $('#photoViewer').hidden=true; if($('#galleryModal').hidden)document.body.style.overflow='';}
  function openVideo(v){
    if(!v)return; wasPlayingBeforeVideo=playing;if(playing){audio.pause();playing=false;syncPlayButtons();}
    $('#videoTitle').textContent=v.title;$('#videoPlayer').src=v.src;$('#videoOverlay').hidden=false;document.body.style.overflow='hidden';
    $('#videoPlayer').play().catch(()=>{});
  }
  function closeVideo(){
    const overlay=$('#videoOverlay');if(overlay.hidden)return;
    $('#videoPlayer').pause();$('#videoPlayer').removeAttribute('src');$('#videoPlayer').load();overlay.hidden=true;
    if($('#galleryModal').hidden)document.body.style.overflow='';
    if(wasPlayingBeforeVideo)play();
  }
  function startMusicAtOpening(){
    const t=data.tracks[trackIndex];
    if(!t) return;
    audio.src=t.src;
    seekAfterMetadata=true;
    const seekToStartPoint=()=>{
      if(seekAfterMetadata && audio.duration>18){
        audio.currentTime=18;
        seekAfterMetadata=false;
      }
    };
    audio.addEventListener('loadedmetadata',seekToStartPoint,{once:true});
    // Calling play directly in the door click handler preserves the browser user gesture.
    audio.play().then(()=>{playing=true;syncPlayButtons();}).catch(()=>{
      playing=false;syncPlayButtons();
      // If the browser rejects autoplay, the visible player remains available.
    });
  }
  function updateTrack(){
    const t=data.tracks[trackIndex];if(!t)return;audio.src=t.src;audio.volume=Number($('#volume').value||.78);
    $('#trackTitle').textContent=t.title;$('#trackArtist').textContent=t.artist;
    $$('.queue-item').forEach((b,i)=>b.classList.toggle('selected',i===trackIndex));
  }
  function changeTrack(d){trackIndex=(trackIndex+d+data.tracks.length)%data.tracks.length;updateTrack();if(playing)play();}
  function play(){
    const seekToStartPoint=()=>{
      if(audio.currentTime<18 && audio.duration>18) audio.currentTime=18;
    };
    if(audio.readyState>=1) seekToStartPoint();
    else audio.addEventListener('loadedmetadata',seekToStartPoint,{once:true});
    audio.play().then(()=>{playing=true;syncPlayButtons();}).catch(()=>{playing=false;syncPlayButtons();});
  }
  function togglePlayback(){if(playing){audio.pause();playing=false;syncPlayButtons();}else play();}
  function syncPlayButtons(){const label=playing?'Ⅱ':'▶';$('#playToggle').textContent=label;$('#panelPlay').textContent=label;$('#playToggle').setAttribute('aria-label',playing?'Pause':'Play');$('#equalizer').textContent=playing?'▂ ▅ ▃ ▆':'♪';}
  function togglePlayer(){$('#playerPanel').hidden=!$('#playerPanel').hidden;}
})();