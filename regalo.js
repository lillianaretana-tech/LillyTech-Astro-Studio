(() => {
  const el = id => document.getElementById(id);
  const code = new URLSearchParams(location.hash.slice(1)).get('activar');
  const validFormat = /^[0-9a-f]{48}$/i.test(code || '');
  if (validFormat) {
    const destination = new URL('./', location.href);
    destination.hash = 'activar=' + code;
    el('activateGift').href = destination.href;
    el('activateGift').hidden = false;
    el('instructions').hidden = false;
  } else {
    el('previewHint').hidden = false;
  }

  const card = document.querySelector('.card');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const sky = card.querySelector('.sky');
  const sparkles = card.querySelector('.sparkles');
  for (let i = 0; i < 26; i++) {
    const star = document.createElement('i');
    star.className = 'star';
    for (const [key, value] of Object.entries({
      x: (i * 37 % 97) + '%', y: (i * 61 % 97) + '%', size: (2 + i % 3) + 'px',
      speed: (2 + i % 5) + 's', delay: -(i % 6) + 's'
    })) star.style.setProperty('--' + key, value);
    sky.append(star);
  }

  function openGift() {
    if (!el('reveal').hidden) return;
    if (!motion.matches) {
      for (let i = 0; i < 22; i++) {
        const spark = document.createElement('i');
        const angle = i * Math.PI / 11;
        const radius = 45 + i * 13 % 85;
        spark.className = 'spark';
        spark.style.setProperty('--dx', Math.round(Math.cos(angle) * radius) + 'px');
        spark.style.setProperty('--dy', Math.round(Math.sin(angle) * radius) + 'px');
        sparkles.append(spark);
      }
      setTimeout(() => sparkles.replaceChildren(), 1050);
    }
    card.classList.add('opened');
    el('present').disabled = true;
    el('present').setAttribute('aria-hidden', 'true');
    el('before').hidden = true;
    el('reveal').hidden = false;
    card.setAttribute('aria-labelledby', 'revealTitle');
    el('revealTitle').focus({preventScroll:true});
  }

  el('present').onclick = openGift;
  el('discover').onclick = openGift;

  // An original synthesized eight-bar music-box motif. No recording is loaded.
  const Audio = window.AudioContext || window.webkitAudioContext;
  const control = el('sound');
  if (!Audio) return;
  control.hidden = false;
  const melody = [
    [0,72],[.5,76],[1,79],[1.5,83],[2.5,81],[3.2,79],
    [4,69],[4.6,72],[5.2,76],[6,74],[7,72],
    [8,67],[8.6,71],[9.1,74],[9.8,79],[10.7,76],[11.3,74],
    [12,65],[12.6,69],[13.2,72],[14,76],[14.8,72],[15.5,67]
  ];
  let audio, volume, repeat;
  function phrase() {
    const start = audio.currentTime + .08;
    for (const [beat, midi] of melody) {
      const time = start + beat * .56;
      const note = audio.createOscillator();
      const envelope = audio.createGain();
      note.type = 'sine';
      note.frequency.value = 440 * 2 ** ((midi - 69) / 12);
      envelope.gain.setValueAtTime(.001, time);
      envelope.gain.exponentialRampToValueAtTime(.30, time + .035);
      envelope.gain.exponentialRampToValueAtTime(.001, time + 1.35);
      note.connect(envelope).connect(volume);
      note.start(time);
      note.stop(time + 1.36);
    }
  }
  control.onclick = async () => {
    if (repeat) {
      clearInterval(repeat);
      repeat = null;
      volume.gain.setTargetAtTime(0, audio.currentTime, .06);
      control.setAttribute('aria-pressed', 'false');
      control.textContent = '♪ Activar música';
      return;
    }
    control.disabled = true;
    try {
      if (!audio) {
        audio = new Audio();
        volume = audio.createGain();
        volume.gain.value = 0;
        volume.connect(audio.destination);
      }
      await audio.resume();
      volume.gain.setTargetAtTime(.16, audio.currentTime, .07);
      phrase();
      repeat = setInterval(phrase, 16 * .56 * 1000);
      control.setAttribute('aria-pressed', 'true');
      control.textContent = '♪ Silenciar música';
    } catch {
      control.hidden = true;
    } finally {
      control.disabled = false;
    }
  };
})();
