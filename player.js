/* Browser transport. The original Tri-VU module reads this playback state. */
'use strict';
const deck = document.querySelector('#deck');
const label = deck.querySelector('output');
let queue = [], current = 0, player = null, ready = false;
(() => {
  const find = selector => deck.querySelector(selector);
  const play = find('#toggle'), back = find('#previous'), next = find('#next');
  const needle = find('#needle'), table = find('.turntable'), arm = find('.arm');
  const tile = find('.record'), position = find('#position'), message = find('#status');
  const unit = 1000;
  let end = false, drag, rangeActive = false, desiredSeek = 0, noticeTimer = 0;
  const currentId = () => queue[current]?.id;
  const hasCurrent = () => ready && player.getVideoData()?.video_id === currentId();
  const playing = () => deck.classList.contains('playing');

  function timeNeedle(value) {
    const normalized = Math.max(0, Math.min(Number(needle.max), Math.round(value)));
    needle.value = normalized;
    table.style.setProperty('--needle-angle', (38 * (1 - normalized / (Number(needle.max) || 1))) + 'deg');
    const i = Math.floor(normalized / unit);
    needle.setAttribute('aria-valuetext', queue[i] ? 'Track ' + (i + 1) + ' of ' + queue.length + ': ' + queue[i].title : 'End of playlist');
  }
  function recordTime(seconds) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const spin = tile.getAnimations?.().find(x => x.animationName === 'rotation');
    if (spin && Number.isFinite(seconds)) spin.currentTime = seconds * 1000;
  }
  function transport(active) {
    deck.classList.toggle('playing', active);
    play.textContent = active ? 'Pause' : 'Play';
    if (hasCurrent()) recordTime(player.getCurrentTime());
    document.dispatchEvent(new Event('mpv-playback'));
  }
  function report(text = '', pending = false) {
    clearTimeout(noticeTimer);
    message.textContent = text;
    if (pending) noticeTimer = setTimeout(() => report('Playback is taking longer than expected. Try Play or open the track on YouTube.'), 12000);
  }
  function finished() {
    end = true;
    desiredSeek = 0;
    transport(false);
    timeNeedle(needle.max);
    position.textContent = 'End of playlist';
    next.disabled = true;
    back.disabled = false;
    report('Playlist finished.');
  }
  function choose(i, fraction = 0) {
    if (!queue[i]) return;
    current = i;
    end = false;
    desiredSeek = fraction;
    const track = queue[i];
    label.textContent = track.title;
    find('#external').href = 'https://www.youtube.com/watch?v=' + track.id;
    position.textContent = (i + 1) + ' / ' + queue.length;
    back.disabled = i === 0;
    next.disabled = i + 1 >= queue.length;
    timeNeedle(i * unit + fraction * unit);
    transport(false);
    recordTime(0);
    report('Loading YouTube player…', true);
    if (ready) player.loadVideoById(track.id);
    else prepare();
  }
  function prepare() {
    if (player) return;
    if (window.YT?.Player) { window.onYouTubeIframeAPIReady(); return; }
    if (document.getElementById('yt-api')) return;
    const bridge = document.createElement('script');
    bridge.id = 'yt-api';
    bridge.src = 'https://www.youtube.com/iframe_api';
    bridge.onerror = () => {
      bridge.remove();
      report('YouTube player unavailable. Try Play again or open the track on YouTube.');
    };
    document.head.append(bridge);
  }
  function applySeek() {
    if (!hasCurrent() || !desiredSeek || !(player.getDuration() > 0)) return;
    const seconds = desiredSeek * player.getDuration();
    desiredSeek = 0;
    player.seekTo(seconds, true);
    recordTime(seconds);
    document.dispatchEvent(new Event('mpv-playback'));
  }
  window.onYouTubeIframeAPIReady = () => {
    if (player || !queue.length) return;
    player = new window.YT.Player('movie', {
      width: '100%', height: '100%',
      playerVars: {playsinline: 1, origin: window.location.origin},
      events: {
        onReady: event => {
          ready = true;
          if (!end && currentId()) event.target.loadVideoById(currentId());
        },
        onStateChange: event => {
          const states = window.YT.PlayerState;
          if (end) {
            if (event.data === states.PLAYING) player.pauseVideo();
            return;
          }
          if (!hasCurrent()) return;
          if (event.data === states.PLAYING) {
            report();
            applySeek();
            transport(true);
          } else {
            transport(false);
            if (event.data === states.BUFFERING) report('Buffering…', true);
            else if (event.data === states.PAUSED) report();
            else if (event.data === states.ENDED) {
              if (current + 1 < queue.length) choose(current + 1);
              else finished();
            }
          }
        },
        onAutoplayBlocked: () => report('Tap Play to start listening.'),
        onError: () => {
          transport(false);
          report('This video could not play here. Open it on YouTube.');
        }
      }
    });
  };
  for (const shelf of document.querySelectorAll('#vinyl,#originals,#mashups')) {
    const list = [...shelf.querySelectorAll('a.yt-song')];
    const heading = shelf.querySelector('.heading a');
    heading.textContent = 'Play playlist';
    const activate = (anchor, i) => anchor.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !list.length) return;
      event.preventDefault();
      queue = list.map(a => ({id: a.dataset.video, title: a.dataset.title}));
      needle.max = queue.length * unit;
      deck.hidden = false;
      deck.scrollIntoView({block:'center'});
      choose(i);
    });
    activate(heading, 0);
    list.forEach(activate);
  }
  play.addEventListener('click', () => {
    if (end) choose(0);
    else if (!ready) {
      report('Loading YouTube player…', true);
      prepare();
    } else if (playing()) player.pauseVideo();
    else { report('Waiting for YouTube…', true); player.playVideo(); }
  });
  next.addEventListener('click', () => { if (!end) choose(current + 1); });
  back.addEventListener('click', () => choose(end ? queue.length - 1 : current - 1));
  find('#rewind').addEventListener('click', () => {
    if (end) { choose(0); return; }
    desiredSeek = 0;
    if (hasCurrent()) player.seekTo(0, true);
    recordTime(0);
    timeNeedle(current * unit);
    document.dispatchEvent(new Event('mpv-playback'));
  });
  function drop() {
    const value = Number(needle.value);
    if (value >= Number(needle.max)) {
      finished();
      if (ready) player.pauseVideo();
      return;
    }
    const index = Math.floor(value / unit);
    const fraction = (value % unit) / unit;
    if (!end && index === current && hasCurrent() && player.getDuration() > 0) {
      const seconds = player.getDuration() * fraction;
      desiredSeek = 0;
      player.seekTo(seconds, true);
      recordTime(seconds);
      document.dispatchEvent(new Event('mpv-playback'));
    } else choose(index, fraction);
  }
  needle.addEventListener('input', () => timeNeedle(needle.value));
  needle.addEventListener('change', drop);
  needle.addEventListener('pointerdown', () => { rangeActive = true; });
  for (const name of ['pointerup','pointercancel','lostpointercapture']) {
    needle.addEventListener(name, () => { rangeActive = false; });
  }
  needle.addEventListener('keydown', event => {
    const idx = Math.floor(Number(needle.value) / unit);
    const targets = {ArrowLeft:(idx-1)*unit, ArrowDown:(idx-1)*unit,
      ArrowRight:(idx+1)*unit, ArrowUp:(idx+1)*unit, Home:0, End:Number(needle.max)};
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    timeNeedle(targets[event.key]);
    drop();
  });
  arm.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = {id:event.pointerId, x:event.clientX, start:Number(needle.value)};
    arm.setPointerCapture(event.pointerId);
  });
  arm.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    timeNeedle(drag.start + (event.clientX - drag.x) / Math.max(1, table.clientWidth / 2) * Number(needle.max));
  });
  arm.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    drop();
  });
  arm.addEventListener('lostpointercapture', () => {
    if (drag) timeNeedle(drag.start);
    drag = null;
  });
  window.setInterval(() => {
    if (end || drag || rangeActive || !playing() || !hasCurrent()) return;
    applySeek();
    const seconds = player.getCurrentTime(), duration = player.getDuration();
    if (duration > 0) {
      recordTime(seconds);
      timeNeedle(current * unit + Math.min(unit - 1, Math.floor(seconds / duration * unit)));
    }
  }, 500);
})();
