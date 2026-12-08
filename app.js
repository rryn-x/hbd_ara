(() => {
  'use strict';
  const config = window.BIRTHDAY || {};
  const $ = (selector) => document.querySelector(selector);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const name = config.name || 'Ara';
  document.title = `a little something for ${name} ♡`;
  document.querySelectorAll('[data-name]').forEach((el) => { el.textContent = name; });
  $('#birthday-heading').setAttribute('aria-label', config.greeting || `happy birthday, ${name}!`);
  $('#rainbow-name').replaceChildren();
  Array.from(name + '!').forEach((letter, i) => {
    const span = document.createElement('span');
    span.className = 'rainbow-letter';
    span.textContent = letter;
    span.style.setProperty('--delay', `${i * -.3}s`);
    $('#rainbow-name').appendChild(span);
  });
  $('#tease').textContent = config.tease || '';
  $('#tease').hidden = !config.tease;
  $('#ending-text').textContent = config.ending || 'see u again next year';
  $('.ending-sign').textContent = `for ${name}, always with love.`;
  const music = new window.BirthdaySoundtrack(config.music || []);
  const photoList = $('#photo-list');
  (config.photos || []).forEach((photo) => {
    const figure = document.createElement('figure');
    figure.className = 'photo';
    const frame = document.createElement('div');
    frame.className = 'photo-frame';
    const image = document.createElement('img');
    image.src = photo.src;
    image.alt = photo.alt || `Foto ${name}`;
    image.width = photo.width;
    image.height = photo.height;
    image.loading = 'lazy';
    image.decoding = 'async';
    const caption = document.createElement('figcaption');
    caption.textContent = photo.caption || '';
    frame.appendChild(image);
    figure.append(frame, caption);
    photoList.appendChild(figure);
  });
  const smallScreen = window.matchMedia('(max-width: 600px)').matches;
  const balloonCount = smallScreen ? 24 : 32;
  const balloonColumns = smallScreen ? 6 : 8;
  const balloonColors = ['#ee789a','#f5c963','#79a8eb','#b19ae3','#7fc9c3','#f49a79','#a4cf92','#8fbfe8'];
  const balloonDrops = [];
  for (let i = 0; i < balloonCount; i++) {
    const drop = document.createElement('div');
    drop.className = 'balloon-drop';
    const column = i % balloonColumns;
    const row = Math.floor(i / balloonColumns);
    const jitter = ((i * 7) % 9) - 4;
    drop.style.left = `${5 + column * (90 / (balloonColumns - 1)) + jitter / 2}%`;
    drop.style.top = `${9 + row * 24 + jitter}%`;
    const width = (smallScreen ? 42 : 54) + ((i * 11) % 18);
    const delay = ((i * 17) % 13) * .055;
    const duration = 2.0 + (i % 5) * .16;
    drop.style.setProperty('--balloon-width', `${width}px`);
    drop.style.setProperty('--balloon-height', `${width * 1.27}px`);
    drop.style.setProperty('--drop-delay', `${delay}s`);
    drop.style.setProperty('--fall-duration', `${duration}s`);
    drop.style.setProperty('--drop-turn', `${((i * 13) % 50) - 25}deg`);
    const balloon = document.createElement('button');
    balloon.type = 'button';
    balloon.className = 'balloon';
    balloon.disabled = true;
    balloon.setAttribute('aria-label', `Letuskan balon ${i + 1}`);
    balloon.style.setProperty('--balloon-color', balloonColors[i % balloonColors.length]);
    balloon.style.setProperty('--duration', `${5.5 + (i % 6) * .6}s`);
    balloon.style.setProperty('--drift-delay', `${delay + duration}s`);
    const string = document.createElement('span');
    string.className = 'string';
    balloon.appendChild(string);
    function landed() {
      drop.dataset.landed = 'true';
      balloon.disabled = false;
    }
    drop.addEventListener('animationend', (event) => {
      if (event.animationName === 'balloon-shower') landed();
    });
    balloon.addEventListener('click', () => {
      balloon.classList.add('popped');
      balloon.disabled = true;
      setTimeout(() => { drop.hidden = true; }, reduceMotion ? 0 : 320);
    }, { once:true });
    drop.appendChild(balloon);
    $('#balloons').appendChild(drop);
    balloonDrops.push({ drop, balloon, landed });
  }
  function releaseBalloons() {
    $('#party').classList.add('balloons-released');
    if (reduceMotion) balloonDrops.forEach((item) => item.landed());
  }

  const canvas = $('#confetti');
  const context = canvas.getContext('2d');
  let particles = [];
  let confettiFrame = 0;
  let lastFrame = 0;
  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    if (context) context.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function animateConfetti(time) {
    const step = Math.min((time - (lastFrame || time)) / 16.67, 2);
    lastFrame = time;
    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles = particles.filter((p) => p.life > 0 && p.y < window.innerHeight + 35);
    for (const p of particles) {
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.vy += .28 * step;
      p.vx *= Math.pow(.995, step);
      p.rotation += p.spin * step;
      p.life -= 16.67 * step;
      context.save();
      context.translate(p.x, p.y);
      context.rotate(p.rotation);
      context.scale(Math.cos(p.rotation * .7), 1);
      context.globalAlpha = Math.min(1, p.life / 600);
      context.fillStyle = p.color;
      context.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      context.restore();
    }
    if (particles.length) confettiFrame = requestAnimationFrame(animateConfetti);
    else { confettiFrame = 0; lastFrame = 0; }
  }
  function makeConfetti(count = 160) {
    if (reduceMotion || !context) return;
    sizeCanvas();
    const colors = ['#ff7fa2','#ffce67','#8bbaff','#b697eb','#9bd9ba','#ffffff','#f69d70'];
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < count / 2; i++) particles.push({
        x:side ? window.innerWidth + 10 : -10, y:window.innerHeight * (.55 + Math.random() * .14),
        vx:(side ? -1 : 1) * (5 + Math.random() * 12), vy:-8 - Math.random() * 12,
        w:5 + Math.random() * 5, h:7 + Math.random() * 6, rotation:Math.random() * 6,
        spin:Math.random() * .15 - .075, color:colors[i % colors.length], life:4000 + Math.random() * 1800
      });
    }
    if (!confettiFrame) confettiFrame = requestAnimationFrame(animateConfetti);
  }
  function miniHearts(button) {
    if (reduceMotion) return;
    const rect = button.getBoundingClientRect();
    for (let i = 0; i < 8; i++) {
      const heart = document.createElement('span');
      heart.className = 'heart-burst';
      heart.textContent = ['♡','✧','♥'][i % 3];
      heart.setAttribute('aria-hidden','true');
      heart.style.left = `${rect.left + rect.width / 2}px`;
      heart.style.top = `${rect.top + 35}px`;
      heart.style.setProperty('--dx', `${Math.random() * 200 - 100}px`);
      heart.style.setProperty('--dy', `${-65 - Math.random() * 110}px`);
      heart.style.setProperty('--rotation', `${Math.random() * 90 - 45}deg`);
      heart.style.setProperty('--heart-color', ['#f39cb7','#82add9','#d5ac60'][i % 3]);
      document.body.appendChild(heart);
      heart.addEventListener('animationend', () => heart.remove(), { once: true });
    }
  }

  let opened = false;
  let taps = 0;
  let candlesBlown = false;
  let albumStarted = false;
  let fadeStartY = 0;
  const gift = $('#gift');
  const screen = $('#gift-screen');
  const birthday = $('#birthday');
  const dots = Array.from($('#tap-dots').children);
  function watchPhotos() {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.photo').forEach((photo) => photo.classList.add('visible'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
      });
    }, { threshold: .07 });
    document.querySelectorAll('.photo').forEach((photo) => observer.observe(photo));
  }
  function checkAlbumPosition() {
    if (!opened || !candlesBlown || birthday.hidden || albumStarted) return;
    const firstPhoto = $('.photo');
    if (!firstPhoto) return;
    const photoTop = firstPhoto.getBoundingClientRect().top + window.scrollY;
    const endY = photoTop - window.innerHeight * .9;
    const startY = Math.min(fadeStartY, endY - 120);
    const progress = Math.max(0, Math.min(1, (window.scrollY - startY) / Math.max(1, endY - startY)));
    music.setScrollProgress(progress);
    if (progress >= 1) {
      albumStarted = true;
      birthday.dataset.stage = 'photos';
      birthday.dataset.albumStarted = 'true';
      music.switchToAlbum();
    }
  }
  function reveal() {
    screen.hidden = true;
    birthday.hidden = false;
    birthday.dataset.stage = 'party';
    releaseBalloons();
    window.scrollTo({ top: 0, behavior: 'instant' });
    $('#birthday-heading').focus({ preventScroll: true });
    music.reveal();
    makeConfetti();
    setTimeout(() => makeConfetti(100), 340);
  }
  let scrollFrame = 0;
  window.addEventListener('scroll', () => {
    if (scrollFrame || albumStarted || !candlesBlown) return;
    scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; checkAlbumPosition(); });
  }, { passive: true });
  window.addEventListener('resize', () => { if (context) sizeCanvas(); checkAlbumPosition(); }, { passive: true });
  gift.addEventListener('click', () => {
    if (opened) return;
    music.prepare();
    taps += 1;
    dots[taps - 1].classList.add('active');
    $('#gift-growth').style.setProperty('--gift-scale', [1.2, 1.45, 1.7][taps - 1]);
    gift.classList.remove('shake');
    void gift.offsetWidth;
    gift.classList.add('shake');
    if (taps < 3) {
      $('#gift-hint').textContent = taps === 1 ? 'eh, kok makin gede… ♡' : 'satu ketukan terakhir…';
      gift.setAttribute('aria-label', `Ketuk untuk membuka kado, ${3 - taps} ketukan lagi`);
      return;
    }
    opened = true;
    gift.disabled = true;
    $('#gift-hint').textContent = 'surprise! ♡';
    music.start();
    if (reduceMotion) { reveal(); return; }
    setTimeout(() => { screen.classList.add('opening'); $('#burst').classList.add('active'); }, 240);
    setTimeout(() => screen.classList.add('leaving'), 720);
    setTimeout(reveal, 1050);
  });
  document.querySelectorAll('.candle-tap').forEach((button) => button.addEventListener('click', () => {
    if (candlesBlown) return;
    candlesBlown = true;
    birthday.dataset.stage = 'candles-out';
    $('#cake-stage').classList.add('candles-out');
    $('#cake-section').classList.add('candles-done');
    document.querySelectorAll('.candle-tap').forEach((candle) => { candle.disabled = true; });
    $('#cake-heading').textContent = 'yeay, happy birthday!';
    $('#cake-instruction').textContent = 'semua yang baik, buat kamu. ♡';
    $('#cake-result').textContent = 'sekarang, ada sedikit kenangan buat kamu.';
    $('#after-cake').hidden = false;
    $('#after-cake').removeAttribute('inert');
    $('#after-cake-link').hidden = false;
    fadeStartY = window.scrollY;
    watchPhotos();
    makeConfetti(100);
  }));

  const endingObserver = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('in-view'); endingObserver.unobserve(entry.target); } });
  }, { threshold: .1 }) : null;
  if (endingObserver) endingObserver.observe($('#ending'));
  else $('#ending').classList.add('in-view');
  let finalConfettiShown = false;
  function celebrateEnding() {
    if (finalConfettiShown || $('#ending').hidden) return;
    finalConfettiShown = true;
    $('#ending').dataset.confettiShown = 'true';
    makeConfetti(190);
    setTimeout(() => makeConfetti(90), 350);
  }
  if ('IntersectionObserver' in window) {
    const stickerObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !$('#ending').hidden) {
          celebrateEnding();
          stickerObserver.unobserve(entry.target);
        }
      });
    }, { threshold:.3 });
    stickerObserver.observe($('.ending-sticker'));
  } else {
    window.addEventListener('scroll', () => {
      if (!$('#ending').hidden && $('.ending-sticker').getBoundingClientRect().top < window.innerHeight * .8) celebrateEnding();
    }, { passive:true });
  }
  let reasonIndex = 0;
  const reasons = Array.isArray(config.reasons) ? config.reasons : [];
  const icons = ['🌷','🪩','🥹','🫶','💙'];
  const revealButton = $('#reveal-next');
  revealButton.addEventListener('click', () => {
    if (reasonIndex >= reasons.length) return;
    const item = document.createElement('li');
    item.className = 'reason';
    item.dataset.revealOrder = String(reasonIndex + 1);
    const icon = document.createElement('span');
    icon.className = 'reason-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = icons[reasonIndex] || '♡';
    const copy = document.createElement('p');
    copy.className = 'reason-copy';
    copy.style.margin = '0';
    reasons[reasonIndex].split(' ').forEach((word, i) => {
      if (i) copy.appendChild(document.createTextNode(' '));
      const span = document.createElement('span');
      span.className = 'reason-word';
      span.style.setProperty('--word-index', String(i));
      span.textContent = word;
      copy.appendChild(span);
    });
    const spark = document.createElement('span');
    spark.className = 'reason-spark';
    spark.setAttribute('aria-hidden', 'true');
    spark.textContent = '✧';
    item.append(icon, copy, spark);
    reasonIndex += 1;
    if (reasonIndex === reasons.length) item.classList.add('final-reason');
    $('#reason-list').appendChild(item);
    miniHearts(revealButton);
    revealButton.classList.remove('opening-note');
    void revealButton.offsetWidth;
    revealButton.classList.add('opening-note');
    if (reasonIndex === reasons.length) {
      revealButton.hidden = true;
      $('#ending').hidden = false;
      item.scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth', block: 'nearest' });
    } else {
      $('#reveal-label').textContent = reasonIndex === reasons.length - 1 ? 'one last little thing…' : 'ada lagi, buka lagi?';
      revealButton.scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth', block: 'nearest' });
    }
  });
})();
