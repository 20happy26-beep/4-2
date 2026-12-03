/* zombie.js - 우리반 오락실 좀비 서바이벌 + 방 실시간 채팅 */
(function(){
  var SB_URL = 'https://gjystkfythakpofwdsev.supabase.co';
  var SB_KEY = 'sb_publishable_QREk6_4pJFV5m0qqBygYcw_5FoY3j_u';
  var sb = window.supabase ? window.supabase.createClient(SB_URL, SB_KEY) : null;

  var ROSTER = {
    0:'이경배 선생님', 1:'길아진', 2:'김규리', 3:'김도연', 4:'김동현', 5:'김민준', 6:'김세평',
    7:'김시현', 8:'김율', 9:'김주완', 10:'김태진', 11:'김현우', 12:'나정윤', 13:'민다율',
    14:'박해원', 15:'변수연', 16:'변지호', 17:'오수안', 18:'이성현', 19:'이시헌', 20:'이지우',
    21:'임승유', 22:'전고은', 23:'조보민', 24:'조형우', 25:'최서우', 26:'한가온', 27:'한소을'
  };

  function getMe(){
    try {
      var v = localStorage.getItem('myNo');
      var n = v === null ? null : parseInt(v, 10);
      if (n !== null && !isNaN(n) && Object.prototype.hasOwnProperty.call(ROSTER, n)){
        return { no: n, name: ROSTER[n] };
      }
    } catch(e){}
    return null;
  }

  function injectStyle(){
    if (document.getElementById('zb-style')) return;
    var st = document.createElement('style');
    st.id = 'zb-style';
    st.textContent = [
      '#zb-card{margin-top:0}',
      '.zb-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}',
      '.zb-rooms{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}',
      '.zb-room-btn{padding:10px 6px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--fg);font:inherit;font-weight:700;cursor:pointer}',
      '.zb-room-btn[aria-selected="true"]{background:var(--accent);border-color:var(--accent);color:var(--accent-fg)}',
      '.zb-players{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}',
      '.zb-badge{padding:4px 10px;border-radius:999px;font-size:13px;font-weight:700;background:var(--bg);border:1px solid var(--line)}',
      '.zb-badge.zombie{background:#c8372d;color:#fff;border-color:#c8372d}',
      '.zb-badge.dead{opacity:.45;text-decoration:line-through}',
      '.zb-cv{display:block;width:100%;max-width:360px;margin:12px auto 0;background:#1b1d24;border-radius:12px;border:1px solid var(--line);touch-action:none}',
      '.zb-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-width:220px;margin:10px auto 0}',
      '.zb-pad button{padding:12px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit;font-weight:700;cursor:pointer;touch-action:manipulation}',
      '.zb-chat-box{margin-top:14px;border:1px solid var(--line);border-radius:12px;background:var(--bg);padding:10px}',
      '.zb-chat-head{display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:700;color:var(--muted);margin-bottom:6px}',
      '.zb-chat-log{height:150px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding:4px 2px}',
      '.zb-msg{max-width:85%;align-self:flex-start;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:6px 9px;font-size:13.5px;word-break:break-word}',
      '.zb-msg.mine{align-self:flex-end;border-color:var(--accent)}',
      '.zb-msg small{display:block;font-size:11px;color:var(--muted);margin-bottom:1px}',
      '.zb-chat-form{display:flex;gap:6px;margin-top:8px}',
      '.zb-chat-form input{flex:1;min-width:0;padding:8px 10px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit;font-size:14px}',
      '.zb-chat-form button{padding:8px 12px;border-radius:8px;border:1px solid var(--accent);background:var(--accent);color:var(--accent-fg);font:inherit;font-weight:700;cursor:pointer}'
    ].join('');
    document.head.appendChild(st);
  }

  var state = {
    roomId: '1',
    channel: null,
    players: {},
    phase: 'lobby', // lobby | playing | end
    timeLeft: 60,
    x: 180,
    y: 160,
    role: 'human', // human | zombie
    alive: true,
    raf: 0,
    tickTimer: 0,
    syncTimer: 0,
    messages: []
  };

  function esc(s){
    return String(s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }

  function renderPlayers(){
    var box = document.getElementById('zb-players');
    if (!box) return;
    box.innerHTML = '';
    var keys = Object.keys(state.players);
    if (!keys.length){
      box.innerHTML = '<span class="sub">접속 중인 친구가 없어요.</span>';
      return;
    }
    keys.forEach(function(k){
      var p = state.players[k];
      var sp = document.createElement('span');
      sp.className = 'zb-badge' + (p.role === 'zombie' ? ' zombie' : '') + (!p.alive ? ' dead' : '');
      sp.textContent = (p.role === 'zombie' ? '🧟 ' : '🏃 ') + p.no + '번 ' + p.name;
      box.appendChild(sp);
    });
  }

  function renderChat(){
    var log = document.getElementById('zb-chat-log');
    if (!log) return;
    var me = getMe();
    log.innerHTML = '';
    if (!state.messages.length){
      var empty = document.createElement('div');
      empty.className = 'sub';
      empty.style.textAlign = 'center';
      empty.style.margin = 'auto';
      empty.textContent = '같은 방 친구들과 대화해 보세요!';
      log.appendChild(empty);
      return;
    }
    state.messages.forEach(function(m){
      var row = document.createElement('div');
      row.className = 'zb-msg' + (me && m.no === me.no ? ' mine' : '');
      row.innerHTML = '<small>' + esc(m.no + '번 ' + m.name) + '</small>' + esc(m.text);
      log.appendChild(row);
    });
    log.scrollTop = log.scrollHeight;
  }

  function pushChat(msg){
    state.messages.push(msg);
    if (state.messages.length > 50) state.messages.shift();
    renderChat();
  }

  function sendChat(text){
    var me = getMe();
    var t = String(text || '').trim();
    if (!me || !t || !state.channel) return;
    var payload = { no: me.no, name: me.name, text: t.slice(0, 120), at: Date.now() };
    pushChat(payload);
    state.channel.send({ type: 'broadcast', event: 'chat', payload: payload });
  }

  function joinRoom(roomId){
    var me = getMe();
    if (!me || !sb) return;
    stopGame(true);
    if (state.channel){
      sb.removeChannel(state.channel);
      state.channel = null;
    }
    state.roomId = roomId;
    state.players = {};
    state.messages = [];
    renderChat();

    document.querySelectorAll('.zb-room-btn').forEach(function(b){
      b.setAttribute('aria-selected', String(b.dataset.room === roomId));
    });
    var roomLab = document.getElementById('zb-room-label');
    if (roomLab) roomLab.textContent = roomId + '번 방 채팅';

    var ch = sb.channel('zb-room-' + roomId, {
      config: { presence: { key: String(me.no) } }
    });

    ch.on('presence', { event: 'sync' }, function(){
      var pres = ch.presenceState();
      var next = {};
      Object.keys(pres).forEach(function(k){
        var arr = pres[k];
        if (arr && arr.length){
          var info = arr[arr.length - 1];
          next[k] = info;
        }
      });
      state.players = next;
      renderPlayers();
    });

    ch.on('broadcast', { event: 'chat' }, function(res){
      if (res && res.payload) pushChat(res.payload);
    });

    ch.on('broadcast', { event: 'start' }, function(res){
      var p = res && res.payload;
      if (!p) return;
      onStart(p.zombieNo);
    });

    ch.on('broadcast', { event: 'pos' }, function(res){
      var p = res && res.payload;
      if (!p || !state.players[p.no]) return;
      state.players[p.no].x = p.x;
      state.players[p.no].y = p.y;
      state.players[p.no].role = p.role;
      state.players[p.no].alive = p.alive;
    });

    ch.on('broadcast', { event: 'infect' }, function(res){
      var p = res && res.payload;
      if (!p) return;
      if (me && p.targetNo === me.no && state.role === 'human'){
        state.role = 'zombie';
        syncPresence();
        setStatus('🧟 좀비에게 잡혔어요! 이제 생존자를 잡으세요!');
      }
      if (state.players[p.targetNo]){
        state.players[p.targetNo].role = 'zombie';
        renderPlayers();
      }
    });

    ch.subscribe(function(status){
      if (status === 'SUBSCRIBED'){
        syncPresence();
      }
    });

    state.channel = ch;
  }

  function syncPresence(){
    var me = getMe();
    if (!me || !state.channel) return;
    state.channel.track({
      no: me.no,
      name: me.name,
      role: state.role,
      alive: state.alive,
      x: state.x,
      y: state.y
    });
  }

  function setStatus(txt){
    var el = document.getElementById('zb-status');
    if (el) el.textContent = txt;
  }

  function startMatch(){
    var keys = Object.keys(state.players);
    if (!keys.length || !state.channel) return;
    var pick = Number(keys[Math.floor(Math.random() * keys.length)]);
    onStart(pick);
    state.channel.send({ type: 'broadcast', event: 'start', payload: { zombieNo: pick } });
  }

  function onStart(zombieNo){
    var me = getMe();
    if (!me) return;
    stopGame(true);
    state.phase = 'playing';
    state.timeLeft = 60;
    state.role = (me.no === zombieNo) ? 'zombie' : 'human';
    state.alive = true;
    state.x = 60 + Math.random() * 240;
    state.y = 60 + Math.random() * 200;
    syncPresence();

    setStatus(state.role === 'zombie'
      ? '🧟 당신은 숙주 좀비입니다! 도망치는 친구를 잡으세요!'
      : '🏃 생존자입니다! 60초 동안 좀비를 피해 도망치세요!');

    state.tickTimer = setInterval(function(){
      state.timeLeft--;
      var tEl = document.getElementById('zb-timer');
      if (tEl) tEl.textContent = state.timeLeft + '초';
      if (state.timeLeft <= 0){
        stopGame(false);
        setStatus('⏱️ 시간 종료! 생존자 승리!');
      }
    }, 1000);

    state.syncTimer = setInterval(function(){
      if (state.phase !== 'playing' || !state.channel) return;
      state.channel.send({
        type: 'broadcast',
        event: 'pos',
        payload: { no: me.no, x: state.x, y: state.y, role: state.role, alive: state.alive }
      });
    }, 80);

    loop();
  }

  function stopGame(silent){
    state.phase = 'lobby';
    cancelAnimationFrame(state.raf);
    clearInterval(state.tickTimer);
    clearInterval(state.syncTimer);
    if (!silent){
      state.role = 'human';
      syncPresence();
    }
    drawCanvas();
  }

  function moveBy(dx, dy){
    if (state.phase !== 'playing') return;
    var spd = state.role === 'zombie' ? 14 : 12;
    state.x = Math.max(18, Math.min(342, state.x + dx * spd));
    state.y = Math.max(18, Math.min(302, state.y + dy * spd));
    checkInfect();
  }

  function checkInfect(){
    if (state.phase !== 'playing' || state.role !== 'zombie' || !state.channel) return;
    var me = getMe();
    Object.keys(state.players).forEach(function(k){
      var p = state.players[k];
      if (!p || (me && p.no === me.no) || p.role === 'zombie') return;
      var dist = Math.hypot((p.x || 180) - state.x, (p.y || 160) - state.y);
      if (dist < 26){
        p.role = 'zombie';
        renderPlayers();
        state.channel.send({ type: 'broadcast', event: 'infect', payload: { targetNo: p.no } });
      }
    });
  }

  function drawCanvas(){
    var cv = document.getElementById('zb-cv');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    for (var gx = 0; gx < cv.width; gx += 30){
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, cv.height); ctx.stroke();
    }
    for (var gy = 0; gy < cv.height; gy += 30){
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(cv.width, gy); ctx.stroke();
    }

    var me = getMe();
    Object.keys(state.players).forEach(function(k){
      var p = state.players[k];
      var isMe = me && p.no === me.no;
      var px = isMe ? state.x : (p.x || 180);
      var py = isMe ? state.y : (p.y || 160);
      var role = isMe ? state.role : p.role;

      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.fillStyle = role === 'zombie' ? '#e53935' : (isMe ? '#4cc27c' : '#42a5f5');
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.name, px, py - 18);
    });
  }

  function loop(){
    if (state.phase !== 'playing') return;
    drawCanvas();
    state.raf = requestAnimationFrame(loop);
  }

  function buildUI(){
    var home = document.getElementById('panel-home');
    if (!home || document.getElementById('zb-card')) return;
    injectStyle();

    var sec = document.createElement('section');
    sec.className = 'card';
    sec.id = 'zb-card';
    sec.setAttribute('aria-label', '좀비 서바이벌 멀티');
    sec.innerHTML = [
      '<div class="zb-top">',
      '  <h2 style="margin:0">🧟 실시간 좀비 서바이벌</h2>',
      '  <span class="score" id="zb-timer">60초</span>',
      '</div>',
      '<p class="rule" id="zb-status">방을 고르고 친구들과 함께 좀비 게임을 시작해 보세요!</p>',
      '<div class="zb-rooms">',
      '  <button type="button" class="zb-room-btn" data-room="1" aria-selected="true">1번 방</button>',
      '  <button type="button" class="zb-room-btn" data-room="2" aria-selected="false">2번 방</button>',
      '  <button type="button" class="zb-room-btn" data-room="3" aria-selected="false">3번 방</button>',
      '</div>',
      '<div class="zb-players" id="zb-players"></div>',
      '<canvas id="zb-cv" class="zb-cv" width="360" height="320"></canvas>',
      '<div class="zb-pad">',
      '  <span></span><button type="button" data-dir="up">▲</button><span></span>',
      '  <button type="button" data-dir="left">◀</button><button type="button" data-dir="down">▼</button><button type="button" data-dir="right">▶</button>',
      '</div>',
      '<div class="row">',
      '  <button type="button" class="btn primary" id="zb-start">라운드 시작</button>',
      '</div>',
      '<div class="zb-chat-box">',
      '  <div class="zb-chat-head"><span id="zb-room-label">1번 방 채팅</span><span>실시간</span></div>',
      '  <div class="zb-chat-log" id="zb-chat-log"></div>',
      '  <form class="zb-chat-form" id="zb-chat-form">',
      '    <input id="zb-chat-input" type="text" maxlength="120" placeholder="같은 방 친구에게 메시지 보내기...">',
      '    <button type="submit">전송</button>',
      '  </form>',
      '</div>'
    ].join('');

    home.appendChild(sec);

    sec.querySelectorAll('.zb-room-btn').forEach(function(b){
      b.addEventListener('click', function(){ joinRoom(b.dataset.room); });
    });

    document.getElementById('zb-start').addEventListener('click', startMatch);

    sec.querySelectorAll('.zb-pad button').forEach(function(b){
      b.addEventListener('pointerdown', function(e){
        e.preventDefault();
        var d = b.dataset.dir;
        if (d === 'up') moveBy(0, -1);
        else if (d === 'down') moveBy(0, 1);
        else if (d === 'left') moveBy(-1, 0);
        else if (d === 'right') moveBy(1, 0);
        drawCanvas();
      });
    });

    var cv = document.getElementById('zb-cv');
    cv.addEventListener('pointerdown', function(e){
      if (state.phase !== 'playing') return;
      var r = cv.getBoundingClientRect();
      var tx = (e.clientX - r.left) * cv.width / r.width;
      var ty = (e.clientY - r.top) * cv.height / r.height;
      var dx = tx - state.x, dy = ty - state.y;
      var len = Math.hypot(dx, dy);
      if (len > 4){
        moveBy(dx / len, dy / len);
        drawCanvas();
      }
    });

    document.getElementById('zb-chat-form').addEventListener('submit', function(e){
      e.preventDefault();
      var inp = document.getElementById('zb-chat-input');
      if (!inp.value.trim()) return;
      sendChat(inp.value);
      inp.value = '';
    });

    document.addEventListener('keydown', function(e){
      if (document.activeElement && document.activeElement.id === 'zb-chat-input') return;
      if (state.phase !== 'playing') return;
      if (e.key === 'ArrowUp' || e.key === 'w'){ e.preventDefault(); moveBy(0, -1); drawCanvas(); }
      else if (e.key === 'ArrowDown' || e.key === 's'){ e.preventDefault(); moveBy(0, 1); drawCanvas(); }
      else if (e.key === 'ArrowLeft' || e.key === 'a'){ e.preventDefault(); moveBy(-1, 0); drawCanvas(); }
      else if (e.key === 'ArrowRight' || e.key === 'd'){ e.preventDefault(); moveBy(1, 0); drawCanvas(); }
    });

    drawCanvas();
  }

  function boot(){
    buildUI();
    var checkTimer = setInterval(function(){
      var me = getMe();
      var main = document.getElementById('main');
      if (me && main && !main.hidden){
        clearInterval(checkTimer);
        joinRoom('1');
      }
    }, 500);
  }

  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
