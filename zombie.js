(function(){
  if (window.__zombieLoaded) return; window.__zombieLoaded = true;
  var ROSTER = {0:'이경배 선생님',1:'길아진',2:'김규리',3:'김도연',4:'김동현',5:'김민준',6:'김세평',7:'김시현',8:'김율',9:'김주완',10:'김태진',11:'김현우',12:'나정윤',13:'민다율',14:'박해원',15:'변수연',16:'변지호',17:'오수안',18:'이성현',19:'이시헌',20:'이지우',21:'임승유',22:'전고은',23:'조보민',24:'조형우',25:'최서우',26:'한가온',27:'한소을'};
  var TYPES = {
    3:{ label:'3인방', need:3, aiHuman:2, ai:'사람 AI 2명 · 좀비 AI 1명' },
    5:{ label:'5인방', need:5, aiHuman:0, ai:'사람 AI 0명 · 좀비 AI 1명' }
  };
  var IMG_Z = 'zombie_z.png', IMG_S = 'zombie_s.png';
  var db = supabase.createClient('https://gjystkfythakpofwdsev.supabase.co', 'sb_publishable_QREk6_4pJFV5m0qqBygYcw_5FoY3j_u');
  var ch = null, myRoom = null, state = {}, me = null, overlay = null, view = 'etc';

  function myNo(){ try{ var v = localStorage.getItem('myNo'); return v === null ? null : parseInt(v, 10); }catch(e){ return null; } }
  function esc(t){ return String(t).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }

  var css = document.createElement('style');
  css.textContent = '#zb-ov{position:fixed;inset:0;z-index:9999;background:#fffdf7;overflow:auto;padding:16px 16px 40px;color:#4a3a2a;font:15px/1.5 sans-serif}'+
    '#zb-ov h2{margin:0 0 4px}#zb-ov .zb-card{background:#fff;border:1px solid #eadfcb;border-radius:14px;padding:12px;margin:10px 0}'+
    '#zb-ov button{font:inherit;border:1px solid #d9c7a8;background:#f7efe0;color:#4a3a2a;border-radius:10px;padding:8px 14px;cursor:pointer}'+
    '#zb-ov button.zb-p{background:#b98a5a;color:#fff;border-color:#b98a5a}#zb-ov button:disabled{opacity:.5}'+
    '#zb-ov .zb-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}#zb-ov .zb-m{color:#8a7a68;font-size:13px}'+
    '#zb-ov .zb-banner{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:linear-gradient(135deg,#f7efe0,#efe2c8);border:1px solid #d9c7a8;border-radius:16px;padding:14px;margin:10px 0}'+
    '#zb-ov .zb-banner img{height:56px}#zb-ov .zb-banner b{font-size:17px}'+
    '#zb-ov .zb-soon{opacity:.55;background:#f4f1ea;border-style:dashed}'+
    '#zb-ov .zb-slots{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0}'+
    '#zb-ov .zb-slot{width:84px;text-align:center}#zb-ov .zb-slot img{height:64px;display:block;margin:0 auto}'+
    '#zb-ov .zb-name{font-size:12px;font-weight:700;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
    '#zb-ov .zb-empty{height:64px;line-height:64px;color:#c4b49a;font-size:26px}';
  document.head.appendChild(css);

  function connect(){
    if (ch) return;
    ch = db.channel('zombie-lobby', { config: { presence: { key: String(me.no) } } });
    ch.on('presence', { event: 'sync' }, function(){ state = ch.presenceState(); render(); });
    ch.subscribe(function(status){
      if (status === 'SUBSCRIBED') pushPresence();
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') render('연결에 실패했어요. 잠시 후 다시 열어 주세요.');
    });
  }
  function pushPresence(){
    if (!ch) return;
    ch.track({ no: me.no, name: me.name, room: myRoom ? myRoom.id : null, type: myRoom ? myRoom.type : null, t: myRoom ? myRoom.t : 0 });
  }
  function rooms(){
    var map = {};
    Object.keys(state).forEach(function(k){ (state[k] || []).forEach(function(p){
      if (!p.room) return;
      var r = map[p.room] || (map[p.room] = { id: p.room, type: p.type, t: p.t, members: [] });
      if (p.t < r.t) r.t = p.t;
      if (!r.members.some(function(m){ return m.no === p.no; })) r.members.push(p);
    }); });
    return Object.keys(map).map(function(k){ return map[k]; }).sort(function(a,b){ return a.t - b.t; });
  }
  function createRoom(type){
    if (myRoom) return;
    myRoom = { id: 'r' + Date.now().toString(36) + Math.floor(Math.random() * 99), type: type, t: Date.now() };
    pushPresence();
  }
  function joinRoom(id){
    if (myRoom) return;
    var r = rooms().filter(function(x){ return x.id === id; })[0];
    if (!r || r.members.length >= TYPES[r.type].need){ render('방이 가득 찼거나 사라졌어요.'); return; }
    myRoom = { id: r.id, type: r.type, t: r.t };
    pushPresence();
  }
  function leaveRoom(){ myRoom = null; pushPresence(); }

  function slot(name, img){
    return '<div class="zb-slot"><div class="zb-name">' + esc(name) + '</div>' +
      (img ? '<img src="' + img + '" alt="">' : '<div class="zb-empty">?</div>') + '</div>';
  }

  function renderEtc(){
    var h = '<div class="zb-row" style="justify-content:space-between"><h2>기타</h2><button id="zb-close">닫기</button></div>';
    h += '<p class="zb-m">여러 가지 특별한 콘텐츠를 모아 둔 곳이에요.</p>';
    h += '<button class="zb-banner" id="zb-b-zombie"><img src="' + IMG_Z + '" alt=""><span><b>🧟 좀비게임 월드</b><br><span class="zb-m">랭킹 없음 · 친구들과 3분 동안 살아남기 · 승리하면 3코인</span></span></button>';
    h += '<div class="zb-banner zb-soon"><span><b>🌿 힐링</b><br><span class="zb-m">준비 중이에요</span></span></div>';
    h += '<div class="zb-banner zb-soon"><span><b>🎉 이벤트</b><br><span class="zb-m">준비 중이에요</span></span></div>';
    return h;
  }

  function renderZombie(msg){
    var h = '<div class="zb-row" style="justify-content:space-between"><h2>🧟 좀비게임 월드</h2><button id="zb-back">뒤로</button></div>';
    h += '<p class="zb-m">랭킹 없이 즐기는 방이에요. 사람이 모이면 시작해요. (지금은 대기방까지 만들어져 있어요.)</p>';
    if (msg) h += '<p style="color:#c8372d">' + esc(msg) + '</p>';
    var all = rooms(), cur = myRoom ? all.filter(function(r){ return r.id === myRoom.id; })[0] : null;
    if (myRoom && !cur) cur = { id: myRoom.id, type: myRoom.type, members: [{ no: me.no, name: me.name }] };
    if (cur){
      var T = TYPES[cur.type], full = cur.members.length >= T.need, i;
      h += '<div class="zb-card"><b>' + T.label + ' 대기방</b> <span class="zb-m">' + cur.members.length + ' / ' + T.need + '명</span>';
      h += '<p class="zb-m" style="margin:4px 0">' + T.ai + '</p><div class="zb-slots">';
      cur.members.forEach(function(m){ h += slot(m.name, IMG_S); });
      for (i = cur.members.length; i < T.need; i++) h += slot('대기 중', null);
      for (i = 0; i < T.aiHuman; i++) h += slot('AI', IMG_S);
      h += slot('AI', IMG_Z) + '</div>';
      h += full ? '<p><b>인원이 모였어요! 곧 게임이 시작돼요.</b><br><span class="zb-m">(월드와 좀비 움직임은 다음 단계에서 붙어요.)</span></p>' : '<p class="zb-m">친구들이 들어올 때까지 기다리는 중…</p>';
      h += '<button id="zb-leave">방 나가기</button></div>';
    } else {
      h += '<div class="zb-card"><b>방 만들기</b><p class="zb-m" style="margin:4px 0">3인방은 3명이, 5인방은 5명이 모이면 시작해요. 모자란 사람 자리는 AI가 채워요.</p><div class="zb-row">' +
        '<button class="zb-p" data-new="3">3인방 만들기</button><button class="zb-p" data-new="5">5인방 만들기</button></div></div>';
      h += '<div class="zb-card"><b>열린 방</b>';
      var open = all.filter(function(r){ return r.members.length < TYPES[r.type].need; });
      if (!open.length) h += '<p class="zb-m">열린 방이 없어요. 방을 만들어 보세요.</p>';
      open.forEach(function(r){
        var T2 = TYPES[r.type];
        h += '<div class="zb-row" style="justify-content:space-between;margin-top:8px"><span>' + T2.label + ' · ' + esc(r.members[0].name) + ' 님의 방 <span class="zb-m">' + r.members.length + '/' + T2.need + '</span></span><button data-join="' + r.id + '">들어가기</button></div>';
      });
      h += '</div>';
    }
    return h;
  }

  function render(msg){
    if (!overlay) return;
    overlay.innerHTML = view === 'etc' ? renderEtc() : renderZombie(msg);
    var c = overlay.querySelector('#zb-close'); if (c) c.onclick = close;
    var bk = overlay.querySelector('#zb-back'); if (bk) bk.onclick = function(){ leaveWorld(); view = 'etc'; render(); };
    var bz = overlay.querySelector('#zb-b-zombie'); if (bz) bz.onclick = enterWorld;
    var lv = overlay.querySelector('#zb-leave'); if (lv) lv.onclick = leaveRoom;
    overlay.querySelectorAll('[data-new]').forEach(function(b){ b.onclick = function(){ createRoom(Number(b.dataset.new)); }; });
    overlay.querySelectorAll('[data-join]').forEach(function(b){ b.onclick = function(){ joinRoom(b.dataset.join); }; });
  }
  function enterWorld(){ view = 'zombie'; render(); connect(); }
  function leaveWorld(){
    myRoom = null;
    if (ch){ try{ ch.untrack(); db.removeChannel(ch); }catch(e){} ch = null; }
    state = {};
  }
  function open(){
    var n = myNo();
    if (n === null || !ROSTER.hasOwnProperty(n)){ alert('먼저 번호를 입력해 들어와 주세요.'); return; }
    me = { no: n, name: ROSTER[n] };
    if (!overlay){ overlay = document.createElement('div'); overlay.id = 'zb-ov'; document.body.appendChild(overlay); }
    overlay.hidden = false; view = 'etc'; render();
  }
  function close(){ leaveWorld(); if (overlay) overlay.hidden = true; }
  window.addEventListener('pagehide', function(){ if (ch){ try{ ch.untrack(); }catch(e){} } });

  function addBtn(){
    var nav = document.getElementById('bottom-nav');
    if (!nav || document.getElementById('zb-nav')) return;
    var b = document.createElement('button');
    b.className = 'nav-btn'; b.id = 'zb-nav'; b.setAttribute('aria-selected', 'false');
    b.textContent = '기타'; b.addEventListener('click', open);
    nav.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addBtn); else addBtn();
})();
