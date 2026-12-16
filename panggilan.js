/* WUMEI: layar telepon dan video call. Berjalan di halaman luar (wumeimedia.github.io)
   karena bingkai Apps Script tidak mengizinkan mikrofon dan kamera. */
(function () {
  if (window.WM_CALL) return;
  window.WM_CALL = true;

  var app = null, appAsal = '', cl = null, nadaT = 0, ac = null;

  var gaya = document.createElement('style');
  gaya.textContent = "/* layar telepon */\n  #wmcall{position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;align-items:center;color:#fff;text-align:center;\n    background:linear-gradient(#1b1f27,#2b303b);font:15px/1.4 system-ui,-apple-system,'Segoe UI',sans-serif;animation:wmCallIn .25s ease-out;overflow:hidden}\n  @keyframes wmCallIn{from{opacity:0;transform:scale(1.03)}to{opacity:1;transform:none}}\n  #wmcall *{box-sizing:border-box}\n  #wmcall button{border:0;padding:0;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}\n  #wmcall.keluar{opacity:0;transition:opacity .3s}\n  #wmcall video{position:absolute;background:#000}\n  #wmcall .jauh{inset:0;width:100%;height:100%;object-fit:cover;display:none}\n  #wmcall.vid.on .jauh{display:block}\n  #wmcall .lokal{display:none;top:max(14px,env(safe-area-inset-top));right:14px;width:96px;height:132px;object-fit:cover;border-radius:14px;border:2px solid #fff;z-index:2;transform:scaleX(-1)}\n  #wmcall.vid.pip .lokal{display:block}\n  #wmcall .lapis{position:relative;z-index:3;flex:1;width:100%;max-width:440px;display:flex;flex-direction:column;align-items:center;padding:0 24px max(36px,env(safe-area-inset-bottom));min-height:0}\n  #wmcall .tengah{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding-top:40px;min-height:0}\n  #wmcall.vid.on .tengah{justify-content:flex-start;align-items:flex-start;text-align:left;width:100%;padding-top:max(18px,env(safe-area-inset-top));text-shadow:0 1px 6px #0009}\n  #wmcall.vid.on .tengah .av{display:none}\n  #wmcall .av{width:112px;height:112px;border-radius:50%;display:grid;place-items:center;margin-bottom:12px;background:linear-gradient(145deg,#fff,#cfd4dc);\n    color:#1b1f27;font:700 44px Georgia,serif}\n  #wmcall.dering .av{animation:wmDering 1.6s ease-out infinite}\n  @keyframes wmDering{0%{box-shadow:0 0 0 0 #ffffff55}100%{box-shadow:0 0 0 34px #ffffff00}}\n  #wmcall .nm{font:700 27px Georgia,serif}\n  #wmcall .st{opacity:.75;font-size:15px}\n  #wmcall .kt{display:flex;gap:18px;justify-content:center;flex-wrap:wrap;margin-top:18px}\n  #wmcall .kt div{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px}\n  #wmcall .kt button{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:#ffffff2e;color:#fff;transition:transform .15s,background .15s}\n  #wmcall .kt button:active{transform:scale(.92)}\n  #wmcall .kt button.off{background:#fff;color:#1b1f27}\n  #wmcall .kt button.merah{background:#e5484d}\n  #wmcall .kt button.hijau{background:#2e9e5b}\n  #wmcall .dua{display:flex;justify-content:space-around;width:100%;margin-bottom:22px}\n  #wmcall .dua div{display:flex;flex-direction:column;align-items:center;gap:7px;font-size:12px}\n  #wmcall .dua button{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;background:#ffffff2e;color:#fff}\n  #wmcall .dua button.merah{background:#e5484d}\n  #wmcall .gs{position:relative;width:100%;height:68px;border-radius:34px;background:#ffffff29;overflow:hidden;touch-action:none;user-select:none}\n  #wmcall .gs .t{position:absolute;inset:0;display:grid;place-items:center;padding-left:56px;font-size:17px;letter-spacing:.3px;\n    background:linear-gradient(90deg,#ffffff70 30%,#fff 50%,#ffffff70 70%) 0 0/220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:wmKilau 2.4s linear infinite}\n  @keyframes wmKilau{from{background-position:120% 0}to{background-position:-120% 0}}\n  #wmcall .gs .kn{position:absolute;left:6px;top:6px;width:56px;height:56px;border-radius:50%;background:#fff;color:#2e9e5b;display:grid;place-items:center;cursor:grab;touch-action:none}\n  @media (prefers-reduced-motion:reduce){#wmcall,#wmcall .av,#wmcall .gs .t{animation:none!important}}";
  document.head.appendChild(gaya);

  /* Server penghubung bila sambungan langsung gagal. Boleh diganti lewat window.WM_ICE sebelum blok ini. */
  var ICE = window.WM_ICE || {
    iceServers: [
      { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
      { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }
    ]
  };

  function noop() {}
  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function say(m) {
    var t = document.createElement('div');
    t.textContent = m;
    t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);max-width:88%;z-index:100001;background:#111;color:#fff;padding:12px 18px;border-radius:22px;font:14px/1.4 system-ui,sans-serif;text-align:center';
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 4000);
  }

  function svg(p, w) { return '<svg width="' + (w || 22) + '" height="' + (w || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var IC = {
    plus: svg('<path d="M12 5v14M5 12h14"/>', 24),
    foto: svg('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/>'),
    kamera: svg('<path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13" r="3.6"/>'),
    file: svg('<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>'),
    unduh: svg('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', 19),
    bagi: svg('<path d="M12 15V4M8 8l4-4 4 4M5 12v7h14v-7"/>', 19),
    tutup: svg('<path d="M6 6l12 12M18 6L6 18"/>', 20),
    telp: svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>', 19),
    telpMerah: svg('<path d="M3 14c5-4 13-4 18 0l-2 3-3-1.5V13c-3-1-7-1-10 0v2.5L5 17z"/>', 26),
    video: svg('<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10l5-3v10l-5-3z"/>', 19),
    videoB: svg('<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10l5-3v10l-5-3z"/>', 26),
    videoOff: svg('<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10l5-3v10l-5-3zM3 3l18 18"/>', 26),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>', 26),
    micOff: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3M3 3l18 18"/>', 26),
    balik: svg('<path d="M4 9a8 8 0 0114-3l2 2M20 15a8 8 0 01-14 3l-2-2M20 4v4h-4M4 20v-4h4"/>', 26),
    pesan: svg('<path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>', 24),
    tolak: svg('<path d="M6 6l12 12M18 6L6 18"/>', 24),
    panah: svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 26),
    emo: svg('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 007 0"/><circle cx="9" cy="10" r=".7" fill="currentColor"/><circle cx="15" cy="10" r=".7" fill="currentColor"/>', 24)
  };

  function keApp(m) { if (app) try { app.postMessage(m, appAsal); } catch (e) {} }
  function sinyal(ke, jenis, data, sesi, video) { keApp({ type: 'wumei:call-send', ke: ke, jenis: jenis, data: data || null, sesi: sesi, video: !!video }); }
  function catatan(ke, teks) { keApp({ type: 'wumei:call-chat', ke: ke, teks: teks }); }

  function uuid() { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); }

  function dukung() {
    if (!window.RTCPeerConnection || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      say('Perangkat atau peramban ini belum mendukung panggilan.'); return false;
    }
    return true;
  }
  function ambilMedia(video) {
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: video ? { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } } : false }).catch(function (e) {
      throw new Error(e && e.name === 'NotAllowedError' ? 'Izin mikrofon atau kamera ditolak. Aktifkan lewat pengaturan peramban.' : 'Mikrofon atau kamera tidak bisa dipakai.');
    });
  }

  function buatPC(c) {
    var pc = new RTCPeerConnection(ICE); c.pc = pc;
    pc.onicecandidate = function (e) { if (e.candidate && cl === c) sinyal(c.lawan, 'ice', e.candidate.toJSON(), c.sesi, c.video); };
    pc.ontrack = function (e) {
      if (cl !== c) return;
      c.jauh = e.streams && e.streams[0] ? e.streams[0] : (c.jauh || new MediaStream());
      if (!(e.streams && e.streams[0])) c.jauh.addTrack(e.track);
      pasangVideo();
    };
    pc.onconnectionstatechange = function () {
      if (cl !== c) return;
      var s = pc.connectionState;
      if (s === 'connected') { clearTimeout(c.putus); tersambung(c); }
      else if (s === 'failed') akhiri('gagal');
      else if (s === 'disconnected') { clearTimeout(c.putus); c.putus = setTimeout(function () { if (cl === c && pc.connectionState !== 'connected') akhiri('putus'); }, 8000); }
    };
    return pc;
  }
  function kosongkanIce(c) {
    var q = c.ice.splice(0);
    q.forEach(function (x) { c.pc.addIceCandidate(x).catch(noop); });
  }

  function panggil(lawan, nama, video) {
    if (cl) return say('Masih ada panggilan yang berlangsung.');
    if (!dukung()) return;
    var c = cl = { sesi: uuid(), lawan: lawan, nama: nama, video: !!video, arah: 'keluar', status: 'memanggil', ice: [] };
    layar(); gambarLapis();
    ambilMedia(video).then(function (st) {
      if (cl !== c) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
      c.lokal = st; pasangVideo();
      var pc = buatPC(c);
      st.getTracks().forEach(function (t) { pc.addTrack(t, st); });
      return pc.createOffer().then(function (o) { return pc.setLocalDescription(o); }).then(function () {
        if (cl !== c) return;
        sinyal(lawan, 'offer', { type: pc.localDescription.type, sdp: pc.localDescription.sdp }, c.sesi, c.video);
        catatan(lawan, (c.video ? '🎥 Panggilan video' : '📞 Panggilan suara') + ' masuk. Buka WUMEI untuk menjawab.');
        nada(true, 'keluar');
        c.tmr = setTimeout(function () { if (cl === c && c.status === 'memanggil') akhiri('tidakTerjawab'); }, 45000);
      });
    }).catch(function (e) {
      if (cl === c) { say(e.message || 'Panggilan gagal.'); akhiri('gagal'); }
    });
  }

  function masuk(r, nama) {
    if (!r) return;
    if (r.jenis === 'offer') {
      if (Date.now() - new Date(r.dibuat_pada).getTime() > 60000) return;
      if (cl) { if (cl.sesi !== r.sesi) sinyal(r.dari, 'busy', null, r.sesi, r.video); return; }
      var c = cl = { sesi: r.sesi, lawan: r.dari, nama: nama || r.dari, video: !!r.video, arah: 'masuk', status: 'berdering', offer: r.data, ice: [] };
      layar(); gambarLapis(); nada(true, 'masuk');
      c.tmr = setTimeout(function () { if (cl === c && c.status === 'berdering') akhiri('tidakDijawab', true); }, 45000);
      return;
    }
    if (!cl || cl.sesi !== r.sesi) return;
    var c2 = cl;
    if (r.jenis === 'answer') {
      if (c2.arah !== 'keluar' || !c2.pc || c2.pc.remoteDescription) return;
      nada(false); clearTimeout(c2.tmr); c2.status = 'menyambung'; gambarLapis();
      c2.pc.setRemoteDescription(r.data).then(function () { kosongkanIce(c2); }).catch(function () { akhiri('gagal'); });
    } else if (r.jenis === 'ice') {
      if (c2.pc && c2.pc.remoteDescription) c2.pc.addIceCandidate(r.data).catch(noop); else c2.ice.push(r.data);
    } else if (r.jenis === 'end') akhiri('lawan', true);
    else if (r.jenis === 'decline') akhiri('ditolak', true);
    else if (r.jenis === 'busy') akhiri('sibuk', true);
  }

  function jawab() {
    var c = cl;
    if (!c || c.status !== 'berdering') return;
    nada(false); clearTimeout(c.tmr); c.status = 'menyambung'; gambarLapis();
    if (!dukung()) return akhiri('gagal');
    ambilMedia(c.video).then(function (st) {
      if (cl !== c) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
      c.lokal = st; pasangVideo();
      var pc = buatPC(c);
      st.getTracks().forEach(function (t) { pc.addTrack(t, st); });
      return pc.setRemoteDescription(c.offer).then(function () { kosongkanIce(c); return pc.createAnswer(); })
        .then(function (a) { return pc.setLocalDescription(a); })
        .then(function () { if (cl === c) sinyal(c.lawan, 'answer', { type: pc.localDescription.type, sdp: pc.localDescription.sdp }, c.sesi, c.video); });
    }).catch(function (e) { if (cl === c) { say(e.message || 'Panggilan gagal.'); akhiri('gagal'); } });
  }
  function tolak(pesan) {
    var c = cl; if (!c) return;
    if (pesan) catatan(c.lawan, 'Maaf, saya belum bisa menjawab. Nanti saya hubungi kembali.');
    akhiri('tolak');
  }

  function tersambung(c) {
    if (c.mulai) return;
    c.mulai = Date.now(); c.status = 'tersambung'; gambarLapis();
    c.jam = setInterval(function () {
      if (cl !== c) return clearInterval(c.jam);
      var e = document.querySelector('#wmcall .st'); if (e) e.textContent = durasi(Date.now() - c.mulai);
    }, 1000);
  }
  function durasi(ms) {
    var s = Math.round(ms / 1000), m = Math.floor(s / 60);
    return ('0' + m).slice(-2) + ':' + ('0' + (s % 60)).slice(-2);
  }

  function akhiri(alasan, dariLawan) {
    var c = cl; if (!c) return;
    cl = null;
    clearTimeout(c.tmr); clearTimeout(c.putus); clearInterval(c.jam); nada(false);
    var lama = c.mulai ? Date.now() - c.mulai : 0;
    try { if (c.pc) { c.pc.onconnectionstatechange = null; c.pc.close(); } } catch (e) {}
    [c.lokal, c.jauh].forEach(function (st) { if (st) st.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); });
    /* kabari lawan bicara */
    if (!dariLawan && alasan !== 'gagal' && alasan !== 'sibuk') {
      sinyal(c.lawan, alasan === 'tolak' ? 'decline' : 'end', null, c.sesi, c.video);
    }
    /* catatan di obrolan: hanya oleh penelepon */
    if (c.arah === 'keluar') {
      var ikon = c.video ? '🎥 Panggilan video' : '📞 Panggilan suara', t = null;
      if (lama) t = ikon + ' · ' + durasi(lama);
      else if (alasan === 'ditolak') t = ikon + ' ditolak';
      else if (alasan === 'tidakTerjawab' || alasan === 'selesai') t = ikon + ' tidak terjawab';
      if (t) catatan(c.lawan, t);
    }
    var teks = { selesai: 'Panggilan berakhir', lawan: 'Panggilan berakhir', ditolak: 'Panggilan ditolak', tolak: 'Panggilan ditolak', sibuk: 'Sedang dalam panggilan lain',
      tidakTerjawab: 'Tidak dijawab', tidakDijawab: 'Panggilan tidak dijawab', gagal: 'Panggilan gagal tersambung', putus: 'Sambungan terputus' }[alasan] || 'Panggilan berakhir';
    var el = document.getElementById('wmcall');
    if (el) {
      var st = el.querySelector('.st'); if (st) st.textContent = teks + (lama ? ' · ' + durasi(lama) : '');
      var lp = el.querySelector('.lapis .aksi'); if (lp) lp.remove();
      el.classList.remove('vid', 'on', 'pip', 'dering'); el.classList.add('keluar');
      setTimeout(function () { if (!cl && el.parentNode) el.remove(); }, 1400);
      setTimeout(function () { if (el.classList.contains('keluar')) el.style.pointerEvents = 'none'; }, 0);
    }
  }

  /* ---------- nada dering ---------- */
  function bunyikan(ac, mode) {
    var t = ac.currentTime;
    function not(f, mulai, lama, kuat) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = mode === 'masuk' ? 'triangle' : 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t + mulai); g.gain.linearRampToValueAtTime(kuat, t + mulai + 0.02);
      g.gain.setValueAtTime(kuat, t + mulai + lama - 0.04); g.gain.linearRampToValueAtTime(0, t + mulai + lama);
      o.connect(g); g.connect(ac.destination); o.start(t + mulai); o.stop(t + mulai + lama);
    }
    if (mode === 'masuk') [0, 0.8].forEach(function (d) { not(880, d, 0.16, 0.6); not(1109, d + 0.18, 0.16, 0.6); not(1319, d + 0.36, 0.3, 0.6); });
    else not(425, 0, 1, 0.18);
  }
  var URL_NADA = 'https://wumeimedia.github.io/nada-dering.mp3', rekaman = null, memuat = null;
  function muatRekaman(ac) {
    if (!memuat) memuat = fetch(URL_NADA).then(function (r) { if (!r.ok) throw new Error('nada'); return r.arrayBuffer(); })
      .then(function (b) { return new Promise(function (ok, gagal) { ac.decodeAudioData(b, ok, gagal); }); })
      .then(function (x) { rekaman = x; }).catch(function () { memuat = null; });
    return memuat;
  }
  /* mulai berbunyi; hasilnya fungsi untuk menghentikan. Bila rekaman gagal dimuat, dipakai nada buatan. */
  function mulaiNada(ac, mode) {
    var t = 0, src = null, henti = false;
    function putar() { src = ac.createBufferSource(); src.buffer = rekaman; src.loop = true; src.connect(ac.destination); src.start(); }
    if (mode === 'masuk' && rekaman) putar();
    else {
      bunyikan(ac, mode);
      t = setInterval(function () { bunyikan(ac, mode); }, mode === 'masuk' ? 2600 : 4000);
      if (mode === 'masuk') muatRekaman(ac).then(function () { if (!henti && rekaman) { clearInterval(t); putar(); } });
    }
    return function () { henti = true; clearInterval(t); try { if (src) src.stop(); } catch (e) {} };
  }
  var diApp = false, nyala = false, hentikan = null;
  function diam() { if (hentikan) { hentikan(); hentikan = null; } }
  function siapAudio() {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); muatRekaman(ac); } catch (e) {}
  }
  document.addEventListener('pointerdown', siapAudio, true);
  function nada(on, mode) {
    clearInterval(nadaT); clearTimeout(nadaT); nadaT = 0; diApp = false; diam();
    if (on || nyala) keApp({ type: 'wumei:call-ring', on: !!on, mode: mode || 'masuk' });
    nyala = !!on;
    if (!on) { try { navigator.vibrate && navigator.vibrate(0); } catch (e) {} return; }
    var masukan = (mode || 'masuk') === 'masuk';
    function bunyi() {
      if (!diApp && !hentikan) { siapAudio(); try { if (ac && ac.state === 'running') hentikan = mulaiNada(ac, mode || 'masuk'); } catch (e) {} }
      if (masukan) try { navigator.vibrate && navigator.vibrate([400, 200, 400, 200, 400]); } catch (e) {}
    }
    /* beri waktu aplikasi menjawab, agar tidak berbunyi dobel */
    nadaT = setTimeout(function () { bunyi(); nadaT = setInterval(bunyi, masukan ? 2600 : 4000); }, 400);
  }

  /* ---------- layar panggilan ---------- */
  function layar() {
    var el = document.getElementById('wmcall');
    if (el) el.remove();
    el = document.createElement('div'); el.id = 'wmcall'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Panggilan');
    el.innerHTML = '<video class="jauh" autoplay playsinline></video><video class="lokal" autoplay playsinline muted></video><div class="lapis"></div>';
    document.body.appendChild(el);
  }
  function pasangVideo() {
    var el = document.getElementById('wmcall'); if (!el || !cl) return;
    var j = el.querySelector('.jauh'), l = el.querySelector('.lokal');
    if (cl.jauh && j.srcObject !== cl.jauh) { j.srcObject = cl.jauh; j.play && j.play().catch(noop); }
    if (cl.lokal && l.srcObject !== cl.lokal) { l.srcObject = cl.lokal; }
    el.classList.toggle('on', !!(cl.video && cl.status === 'tersambung'));
    el.classList.toggle('pip', !!cl.lokal);
  }
  function tombolKt(id, ikon, label, kelas) {
    return '<div><button type="button" data-k="' + id + '" class="' + (kelas || '') + '" aria-label="' + label + '">' + ikon + '</button>' + label + '</div>';
  }
  function gambarLapis() {
    var el = document.getElementById('wmcall'); if (!el || !cl) return;
    var c = cl, lp = el.querySelector('.lapis'), ikon = (c.video ? 'Panggilan video' : 'Panggilan suara') + ' WUMEI';
    el.classList.toggle('vid', !!c.video); el.classList.toggle('dering', c.status === 'berdering' || c.status === 'memanggil');
    var teksSt = c.status === 'memanggil' ? 'Memanggil…' : c.status === 'berdering' ? ikon : c.status === 'menyambung' ? 'Menyambungkan…' : durasi(Date.now() - (c.mulai || Date.now()));
    var awal = h(String(c.nama || '?').trim().charAt(0).toUpperCase());
    var s = '<div class="tengah"><div class="av">' + awal + '</div><div class="nm">' + h(c.nama) + '</div><div class="st">' + h(teksSt) + '</div></div><div class="aksi" style="width:100%">';
    if (c.status === 'berdering') {
      s += '<div class="dua"><div><button type="button" data-k="pesan" aria-label="Balas dengan pesan">' + IC.pesan + '</button>Pesan</div>' +
        '<div><button type="button" class="merah" data-k="tolak" aria-label="Tolak">' + IC.tolak + '</button>Tolak</div></div>' +
        '<div class="gs"><div class="t">geser untuk menjawab</div><div class="kn" role="button" tabindex="0" aria-label="Geser untuk menjawab">' + IC.panah + '</div></div>';
    } else {
      s += '<div class="kt">' + tombolKt('mic', c.mati ? IC.micOff : IC.mic, 'Mikrofon', c.mati ? 'off' : '');
      if (c.video) s += tombolKt('cam', c.camMati ? IC.videoOff : IC.videoB, 'Kamera', c.camMati ? 'off' : '') + tombolKt('balik', IC.balik, 'Balik');
      s += tombolKt('akhir', IC.telpMerah, 'Akhiri', 'merah') + '</div>';
    }
    s += '</div>';
    lp.innerHTML = s;
    pasangVideo();
    lp.onclick = function (e) {
      var b = e.target.closest('[data-k]'); if (!b || !cl) return;
      var k = b.dataset.k;
      if (k === 'tolak') tolak(false);
      else if (k === 'pesan') tolak(true);
      else if (k === 'akhir') akhiri('selesai');
      else if (k === 'mic') { cl.mati = !cl.mati; if (cl.lokal) cl.lokal.getAudioTracks().forEach(function (t) { t.enabled = !cl.mati; }); gambarLapis(); }
      else if (k === 'cam') { cl.camMati = !cl.camMati; if (cl.lokal) cl.lokal.getVideoTracks().forEach(function (t) { t.enabled = !cl.camMati; }); gambarLapis(); }
      else if (k === 'balik') balikKamera();
    };
    var gs = lp.querySelector('.gs');
    if (gs) geser(gs, jawab);
  }
  function balikKamera() {
    var c = cl; if (!c || !c.lokal || !c.pc) return;
    c.depan = !c.depan;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: c.depan ? 'environment' : 'user' } }).then(function (st) {
      var baru = st.getVideoTracks()[0];
      if (cl !== c || !baru) return st.getTracks().forEach(function (t) { t.stop(); });
      var sender = c.pc.getSenders().filter(function (x) { return x.track && x.track.kind === 'video'; })[0];
      if (sender) sender.replaceTrack(baru);
      c.lokal.getVideoTracks().forEach(function (t) { c.lokal.removeTrack(t); t.stop(); });
      c.lokal.addTrack(baru);
      var l = document.querySelector('#wmcall .lokal'); if (l) { l.srcObject = null; l.srcObject = c.lokal; l.style.transform = c.depan ? 'none' : ''; }
    }).catch(function () { c.depan = !c.depan; say('Kamera lain tidak tersedia.'); });
  }
  /* geser untuk menjawab */
  function geser(gs, selesai) {
    var kn = gs.querySelector('.kn'), t = gs.querySelector('.t'), x0 = 0, d = 0, tarik = false, sudah = false;
    function maks() { return gs.clientWidth - kn.offsetWidth - 12; }
    kn.onpointerdown = function (e) { if (sudah) return; tarik = true; x0 = e.clientX - d; try { kn.setPointerCapture(e.pointerId); } catch (x) {} kn.style.transition = 'none'; };
    kn.onpointermove = function (e) {
      if (!tarik) return;
      d = Math.max(0, Math.min(maks(), e.clientX - x0));
      kn.style.transform = 'translateX(' + d + 'px)'; t.style.opacity = String(1 - d / maks());
    };
    function lepas() {
      if (!tarik) return; tarik = false;
      kn.style.transition = 'transform .25s ease';
      if (d > maks() * 0.8) { sudah = true; kn.style.transform = 'translateX(' + maks() + 'px)'; selesai(); }
      else { d = 0; kn.style.transform = ''; t.style.opacity = '1'; }
    }
    kn.onpointerup = kn.onpointercancel = lepas;
    kn.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!sudah) { sudah = true; selesai(); } } };
  }


  /* hanya terima pesan dari aplikasi di dalam bingkai sendiri */
  function dariAplikasi(e) {
    if (!/^https:\/\/([a-z0-9-]+\.)*(googleusercontent|google)\.com$/.test(e.origin)) return false;
    var bingkai = document.getElementById('app').contentWindow, w = e.source;
    while (w) {
      if (w === bingkai) return true;
      if (w === w.parent) break;
      w = w.parent;
    }
    return false;
  }
  window.addEventListener('message', function (e) {
    var m = e.data;
    if (!m || typeof m !== 'object' || String(m.type).indexOf('wumei:call-') !== 0 || !dariAplikasi(e)) return;
    if (m.type === 'wumei:call-hello') {
      /* aplikasi dimuat ulang: akhiri panggilan lama */
      if (app && app !== e.source && cl) akhiri('putus', true);
      app = e.source; appAsal = e.origin;
      keApp({ type: 'wumei:call-ready' });
      return;
    }
    if (e.source !== app) return;
    if (m.type === 'wumei:call-ring-ok') { diApp = true; diam(); return; }
    if (m.type === 'wumei:call-start') panggil(String(m.lawan), String(m.nama || m.lawan), !!m.video);
    else if (m.type === 'wumei:call-signal') masuk(m.row, m.nama);
    else if (m.type === 'wumei:call-fail') { if (cl && cl.sesi === m.sesi) akhiri('gagal'); }
    else if (m.type === 'wumei:call-reset') { if (cl) akhiri('selesai', true); }
  });
})();
