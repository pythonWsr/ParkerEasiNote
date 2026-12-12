/* ============================================================
   数学类学科工具：几何画板 · 函数工具 · 公式编辑
   ============================================================ */
(function(){
  var S = window.EN10Subjects;
  var esc = S._esc;

  var FXFUNC = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan,
    asin: Math.asin, acos: Math.acos, atan: Math.atan,
    arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan,
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
    exp: Math.exp, sqrt: Math.sqrt, abs: Math.abs, cbrt: Math.cbrt,
    floor: Math.floor, ceil: Math.ceil, round: Math.round,
    sign: function(v){ return v > 0 ? 1 : (v < 0 ? -1 : 0); },
    log: function(v, b){ return Math.log(v) / Math.log(b); },
    lg: function(v){ return Math.log(v) / Math.LN10; },
    ln: function(v){ return Math.log(v); },
    log10: function(v){ return Math.log(v) / Math.LN10; },
    log2: function(v){ return Math.log(v) / Math.LN2; },
    mod: function(a, b){ return a % b; },
    pow: function(a, b){ return Math.pow(a, b); },
    root: function(a, b){ return Math.pow(a, 1 / b); },
    atan2: function(a, b){ return Math.atan2(a, b); },
    min: function(){ return Math.min.apply(null, arguments); },
    max: function(){ return Math.max.apply(null, arguments); }
  };
  var FX_NO_PAREN = {
    sin:1, cos:1, tan:1, asin:1, acos:1, atan:1, arcsin:1, arccos:1, arctan:1,
    sinh:1, cosh:1, tanh:1, exp:1, sqrt:1, abs:1, cbrt:1,
    floor:1, ceil:1, round:1, sign:1, ln:1, lg:1, log10:1, log2:1
  };
  var FX_LOG_BASE_TIP = 'log 需要写明底数，如 log(x,10)；常用对数用 lg(x)，自然对数用 ln(x)';
  var FX_GLUE_NAMES = ['arcsin', 'arccos', 'arctan', 'log10', 'log2', 'sqrt', 'cbrt', 'sinh', 'cosh', 'tanh',
    'floor', 'ceil', 'round', 'sign', 'log', 'sin', 'cos', 'tan', 'abs', 'exp', 'ln', 'lg'];
  function fxGlueSplit(id){
    if(Object.prototype.hasOwnProperty.call(FXFUNC, id)) return null;
    if(Object.prototype.hasOwnProperty.call(FXCONST, id)) return null;
    for(var i = 0; i < FX_GLUE_NAMES.length; i++){
      var nm = FX_GLUE_NAMES[i];
      if(id.length > nm.length && id.indexOf(nm) === 0){
        var rest = id.slice(nm.length);
        if(/^[A-Za-z_][A-Za-z0-9_]*$/.test(rest)) return [nm, rest];
      }
    }
    return null;
  }
  var FXCONST = { pi: Math.PI, e: Math.E, tau: Math.PI * 2 };

  var FX_PUNCT = {
    '（':'(', '）':')', '［':'[', '］':']', '｛':'{', '｝':'}',
    '，':',', '；':';', '：':':', '？':'?', '＝':'=',
    '＋':'+', '－':'-', '＊':'*', '／':'/', '＜':'<', '＞':'>', '．':'.'
  };

  function fxNorm(src){
    return String(src == null ? '' : src)
      .replace(/[Ａ-Ｚａ-ｚ０-９]/g, function(ch){ return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); })
      .replace(/[（）［］｛｝，；：？＝＋－＊／＜＞．]/g, function(ch){ return FX_PUNCT[ch] || ch; })
      .replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-')
      .replace(/π/g, 'pi').replace(/τ/g, 'tau');
  }

  function fxTokens(src){
    var s = fxNorm(src);
    var out = [], i = 0;
    var idStart = /[A-Za-z_\u0391-\u03c9]/;
    var idChar = /[A-Za-z0-9_\u0391-\u03c9]/;
    while(i < s.length){
      var ch = s.charAt(i);
      if(/\s/.test(ch)){ i++; continue; }
      if(/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(s.charAt(i + 1)))){
        var m = /^[0-9]*\.?[0-9]+([eE][+-]?[0-9]+)?/.exec(s.slice(i));
        if(!m) throw new Error('数字格式错误');
        out.push({ t:'num', v: parseFloat(m[0]) });
        i += m[0].length;
        continue;
      }
      if(idStart.test(ch)){
        var id = '';
        while(i < s.length && idChar.test(s.charAt(i))){ id += s.charAt(i); i++; }
        var low = id.toLowerCase();
        var glue = fxGlueSplit(low);
        if(glue){
          out.push({ t:'id', v: glue[0] });
          out.push({ t:'id', v: glue[1].toLowerCase() });
        } else {
          out.push({ t:'id', v: low });
        }
        continue;
      }
      var two = s.substr(i, 2);
      if(two === '<=' || two === '>=' || two === '==' || two === '!=' || two === '<>'){
        out.push({ t:'op', v: two === '<>' ? '!=' : two });
        i += 2;
        continue;
      }
      if('+-*/^()<>=?:,;{}'.indexOf(ch) >= 0){ out.push({ t:'op', v: ch }); i++; continue; }
      throw new Error('不支持的字符 ' + ch);
    }
    out.push({ t:'end' });
    return out;
  }

  function fxParse(src){
    var tk = fxTokens(src), pos = 0;
    function cur(){ return tk[pos]; }
    function isOp(v){ return tk[pos].t === 'op' && tk[pos].v === v; }
    function eat(v){ if(!isOp(v)) return false; pos++; return true; }
    function need(v){ if(!eat(v)) throw new Error('缺少符号 ' + v); }
    function startsValue(t){
      return t.t === 'num' || t.t === 'id' || (t.t === 'op' && (t.v === '(' || t.v === '{'));
    }
    function parseAtom(){
      var t = cur();
      if(t.t === 'num'){ pos++; return ['num', t.v]; }
      if(t.t === 'id'){
        var name = t.v === 'θ' ? 'theta' : t.v;
        pos++;
        if(Object.prototype.hasOwnProperty.call(FXFUNC, name)){
          if(!isOp('(')){
            if(name === 'log') throw new Error(FX_LOG_BASE_TIP);
            if(!FX_NO_PAREN[name]) throw new Error(name + ' 后面要加括号，如 ' + name + '(2)');
            return ['call', name, [parsePower()]];
          }
          need('(');
          var args = [];
          if(!isOp(')')){ args.push(parseCond()); while(eat(',')) args.push(parseCond()); }
          need(')');
          if(name === 'log' && args.length < 2) throw new Error(FX_LOG_BASE_TIP);
          return ['call', name, args];
        }
        if(Object.prototype.hasOwnProperty.call(FXCONST, name)) return ['num', FXCONST[name]];
        if(isOp('(') && name.length > 1) throw new Error('未知函数 ' + name);
        return ['var', name];
      }
      if(eat('(')){ var inner = parseCond(); need(')'); return inner; }
      if(eat('{')){
        var segs = [];
        while(!isOp('}')){
          var cond = parseCmp();
          need(':');
          var val = parseCond();
          segs.push([cond, val]);
          if(!eat(';')) break;
        }
        need('}');
        if(!segs.length) throw new Error('分段表达式为空');
        return ['piece', segs];
      }
      if(t.t === 'end') throw new Error('表达式不完整');
      throw new Error('无法识别 ' + (t.v === undefined ? '' : t.v));
    }
    function parsePower(){
      var a = parseAtom();
      if(eat('^')) return ['bin', '^', a, parseUnary()];
      return a;
    }
    function parseUnary(){
      if(eat('-')) return ['un', '-', parseUnary()];
      if(eat('+')) return parseUnary();
      return parsePower();
    }
    function parseValue(){
      var a = parseUnary();
      for(;;){
        if(eat('*')){ a = ['bin', '*', a, parseUnary()]; continue; }
        if(eat('/')){ a = ['bin', '/', a, parseUnary()]; continue; }
        if(startsValue(cur())){ a = ['bin', '*', a, parseUnary()]; continue; }
        break;
      }
      return a;
    }
    function parseAdd(){
      var a = parseValue();
      for(;;){
        if(eat('+')){ a = ['bin', '+', a, parseValue()]; continue; }
        if(eat('-')){ a = ['bin', '-', a, parseValue()]; continue; }
        break;
      }
      return a;
    }
    function parseCmp(){
      var a = parseAdd();
      for(;;){
        var op = null, list = ['<=', '>=', '==', '!=', '<', '>', '='];
        for(var i = 0; i < list.length; i++){ if(isOp(list[i])){ op = list[i]; break; } }
        if(!op) break;
        pos++;
        a = ['cmp', op === '=' ? '==' : op, a, parseAdd()];
      }
      return a;
    }
    function parseCond(){
      var a = parseCmp();
      if(eat('?')){
        var b = parseCond();
        need(':');
        var c = parseCond();
        return ['cond', a, b, c];
      }
      return a;
    }
    if(cur().t === 'end') throw new Error('表达式为空');
    var node = parseCond();
    if(cur().t !== 'end') throw new Error('多余的符号 ' + (cur().v === undefined ? '' : cur().v));
    return node;
  }

  function fxEval(n, env){
    var t = n[0], i;
    if(t === 'num') return n[1];
    if(t === 'var'){
      var v = env[n[1]];
      if(v === undefined) throw new Error('未知变量 ' + n[1]);
      return v;
    }
    if(t === 'un') return -fxEval(n[2], env);
    if(t === 'bin'){
      var a = fxEval(n[2], env), b = fxEval(n[3], env), op = n[1];
      if(op === '+') return a + b;
      if(op === '-') return a - b;
      if(op === '*') return a * b;
      if(op === '/') return a / b;
      var pw = Math.pow(a, b);
      if(!isNaN(pw)) return pw;
      if(a < 0){
        var inv = 1 / b, ri = Math.round(inv);
        if(Math.abs(inv - ri) < 1e-9 && Math.abs(ri % 2) === 1) return -Math.pow(-a, b);
      }
      return pw;
    }
    if(t === 'cmp'){
      var x = fxEval(n[2], env), y = fxEval(n[3], env), c = n[1];
      if(c === '<') return x < y;
      if(c === '>') return x > y;
      if(c === '<=') return x <= y;
      if(c === '>=') return x >= y;
      if(c === '==') return Math.abs(x - y) < 1e-12;
      return Math.abs(x - y) >= 1e-12;
    }
    if(t === 'cond') return fxEval(n[1], env) ? fxEval(n[2], env) : fxEval(n[3], env);
    if(t === 'piece'){
      for(i = 0; i < n[1].length; i++){
        if(fxEval(n[1][i][0], env)) return fxEval(n[1][i][1], env);
      }
      return NaN;
    }
    if(t === 'call'){
      var args = [];
      for(i = 0; i < n[2].length; i++) args.push(fxEval(n[2][i], env));
      return FXFUNC[n[1]].apply(null, args);
    }
    return NaN;
  }

  function fxVars(n, out){
    if(!Array.isArray(n)) return out;
    if(n[0] === 'var'){ out[n[1]] = 1; return out; }
    if(n[0] === 'piece'){
      n[1].forEach(function(sg){ fxVars(sg[0], out); fxVars(sg[1], out); });
      return out;
    }
    if(n[0] === 'call'){
      n[2].forEach(function(a){ fxVars(a, out); });
      return out;
    }
    for(var i = 1; i < n.length; i++) if(Array.isArray(n[i])) fxVars(n[i], out);
    return out;
  }

  function fxColonIndex(s){
    var depth = 0, q = 0;
    for(var i = 0; i < s.length; i++){
      var ch = s.charAt(i);
      if(ch === '(' || ch === '{' || ch === '[') depth++;
      else if(ch === ')' || ch === '}' || ch === ']') depth--;
      else if(depth === 0){
        if(ch === '?') q++;
        else if(ch === ':'){ if(q > 0) q--; else return i; }
      }
    }
    return -1;
  }

  function fxParseAny(src){
    try{ return fxParse(src); }
    catch(err){
      var lines = String(src == null ? '' : src).split(/[\r\n;]+/)
        .map(function(s){ return s.trim(); })
        .filter(function(s){ return s.length > 0; });
      if(lines.length < 2) throw err;
      var segs = [];
      lines.forEach(function(l){
        var k = fxColonIndex(l);
        if(k < 0) throw err;
        segs.push([fxParse(l.slice(0, k)), fxParse(l.slice(k + 1))]);
      });
      return ['piece', segs];
    }
  }

  function fxCompile(src, vars){
    var ast = fxParseAny(src);
    var used = fxVars(ast, {});
    var params = [];
    Object.keys(used).forEach(function(k){ if(vars.indexOf(k) < 0) params.push(k); });
    return { ast: ast, params: params };
  }

  function fxTopLevelEq(s){
    var depth = 0;
    for(var i = 0; i < s.length; i++){
      var ch = s.charAt(i);
      if(ch === '(' || ch === '{' || ch === '[') depth++;
      else if(ch === ')' || ch === '}' || ch === ']') depth--;
      else if(ch === '=' && depth === 0){
        var pv = s.charAt(i - 1), nx = s.charAt(i + 1);
        if(pv === '<' || pv === '>' || pv === '!' || pv === '=' || nx === '=') continue;
        return i;
      }
    }
    return -1;
  }

  function fxPrep(src, mode){
    var s = fxNorm(src).trim();
    if(mode === 'implicit'){
      var k = fxTopLevelEq(s);
      if(k > 0){
        var l = s.slice(0, k), r = s.slice(k + 1);
        if(!r.trim()) return l;
        return '(' + l + ')-(' + r + ')';
      }
      return s;
    }
    var allow = mode === 'cart' ? ['y', 'f'] : (mode === 'param' ? ['x', 'y'] : ['r']);
    var m = /^([A-Za-zθ]+)\s*(\([^)]*\))?\s*=(?!=)([\s\S]+)$/.exec(s);
    if(m && allow.indexOf(m[1].toLowerCase()) > -1) return m[3].trim();
    return s;
  }

  /* ===================== 1. 几何画板 ===================== */
  S.geometry = function(){
    var pts = [{ x:220, y:260, label:'A' }, { x:520, y:200, label:'B' }, { x:420, y:400, label:'C' }];
    var segs = [[0,1],[1,2],[2,0]];
    var circles = [];
    var mode = 'move';
    var dragIdx = -1;
    var pending = null;
    var showMeasure = true;
    var view = { s:1, x:0, y:0 };      // 视图缩放/平移
    var cvs, cv, c;
    var pinch = null;

    S._open({
      title:'几何画板',
      sub:'点 · 线段 · 圆 · 拖动变形 · 实时度量',
      icon:'compass',
      body:'<div id="geo-stage" class="canvas-wrap"></div>',
      side:
        '<div class="side-block"><div class="side-title">工具</div>' +
          '<div class="chips" id="geo-tools">' +
            '<button class="chip on" data-m="move">拖动</button>' +
            '<button class="chip" data-m="point">点</button>' +
            '<button class="chip" data-m="seg">线段</button>' +
            '<button class="chip" data-m="circle">圆</button>' +
            '<button class="chip" data-m="erase">删除</button>' +
          '</div></div>' +
        '<div class="side-block"><div class="side-title">视图</div>' +
          '<div class="chips"><button class="chip" id="geo-zin">放大</button><button class="chip" id="geo-zout">缩小</button><button class="chip" id="geo-fit">复位</button></div>' +
          '<div class="kv" style="margin-top:6px"><span>当前缩放</span><b id="geo-zoom">100%</b></div></div>' +
        '<div class="side-block"><div class="side-title">显示</div>' +
          '<label class="toggle"><input type="checkbox" id="geo-measure" checked><span class="toggle-track"><span class="toggle-thumb"></span></span><span>显示度量</span></label></div>' +
        '<div class="side-block"><div class="side-title">点（可改名 / 删除）</div><div id="geo-pts" class="geo-pts"></div></div>' +
        '<div class="side-block"><div class="side-title">度量结果</div><div id="geo-info" style="font-size:12px;color:#4A5560;line-height:1.9"></div></div>' +
        '<div class="side-block"><button class="s-btn" id="geo-clear" style="width:100%">清空画板</button></div>',
      hint:'滚轮缩放、空白处拖动画布；「点」落点，「线段」依次点两个点连线，拖动模式下按住点即可改变图形。',
      insert:{ label:'插入图形', get:function(api){ api.insertCanvas(cv, 1); }},
      onMount:function(api){
        var stage = api.pane.querySelector('#geo-stage');
        var info = api.side.querySelector('#geo-info');
        var zoomEl = api.side.querySelector('#geo-zoom');

        /* 画布只建一次：尺寸变化时只改后备缓冲，事件监听不会丢 */
        function resize(){
          if(!cv){
            cvs = S._canvas(600, 400);
            cv = cvs.cv; c = cvs.c;
            cv.className = 'tool-canvas';
            stage.appendChild(cv);
          }
          var fit = S._fit(stage);
          if(fit.W === cvs.w && fit.H === cvs.h){ draw(); return; }
          cvs.w = fit.W; cvs.h = fit.H;
          cv.width = Math.round(fit.W * cvs.dpr);
          cv.height = Math.round(fit.H * cvs.dpr);
          cv.style.width = fit.W + 'px';
          cv.style.height = fit.H + 'px';
          if(!fitted){ fitted = true; fitContent(); }
          draw();
        }
        /* 小屏首屏把示例图形缩到看得见的范围，免得一进来只有网格 */
        var fitted = false;
        function fitContent(){
          if(!pts.length) return;
          var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
          pts.forEach(function(p){
            minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
            minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
          });
          var pad = 70;
          var bw = Math.max(120, maxX - minX) + pad * 2;
          var bh = Math.max(120, maxY - minY) + pad * 2;
          var ns = Math.max(0.35, Math.min(1.6, Math.min(cvs.w / bw, cvs.h / bh)));
          view.s = ns;
          view.x = (cvs.w - (minX + maxX) * ns) / 2;
          view.y = (cvs.h - (minY + maxY) * ns) / 2;
        }
        function snap(v){ return Math.round(v / 10) * 10; }

        /* 删除点：连带删掉挂在它上面的线段/圆，并把后面的索引整体前移 */
        function removePt(h){
          if(h < 0 || h >= pts.length) return;
          segs = segs.filter(function(sg){ return sg[0] !== h && sg[1] !== h; });
          circles = circles.filter(function(ci){ return ci.a !== h && ci.b !== h; });
          pts.splice(h, 1);
          segs = segs.map(function(sg){ return [sg[0] > h ? sg[0] - 1 : sg[0], sg[1] > h ? sg[1] - 1 : sg[1]]; });
          circles = circles.map(function(ci){ return { a: ci.a > h ? ci.a - 1 : ci.a, b: ci.b > h ? ci.b - 1 : ci.b }; });
          if(pending === h) pending = null;
          else if(pending != null && pending > h) pending--;
          renderPts();
          draw();
        }
        function renderPts(){
          var box = api.side.querySelector('#geo-pts');
          if(!box) return;
          if(!pts.length){ box.innerHTML = '<div class="geo-empty">还没有点</div>'; return; }
          box.innerHTML = pts.map(function(p, i){
            return '<div class="geo-pt">' +
              '<span class="gp-dot"></span>' +
              '<input class="gp-name" data-i="' + i + '" value="' + esc(p.label) + '" maxlength="6" title="改名">' +
              '<button class="gp-del" data-i="' + i + '" title="删除这个点"><i class="fas fa-trash"></i></button>' +
            '</div>';
          }).join('');
          box.querySelectorAll('.gp-name').forEach(function(inp){
            inp.onchange = function(){
              var i = +inp.dataset.i;
              var v = inp.value.trim();
              if(!v){ inp.value = pts[i].label; return; }
              pts[i].label = v.slice(0, 6);
              inp.value = pts[i].label;
              draw();
            };
          });
          box.querySelectorAll('.gp-del').forEach(function(b){
            b.onclick = function(ev){ ev.stopPropagation(); removePt(+b.dataset.i); };
          });
        }
        /* 屏幕坐标 → 画布逻辑坐标（含视图缩放） */
        function pos(e){
          var r = cv.getBoundingClientRect();
          return {
            x: ((e.clientX - r.left) - view.x) / view.s,
            y: ((e.clientY - r.top) - view.y) / view.s
          };
        }
        function hit(p){
          for(var i = pts.length - 1; i >= 0; i--){
            if(Math.hypot(pts[i].x - p.x, pts[i].y - p.y) < 16 / view.s) return i;
          }
          return -1;
        }
        function nextLabel(){
          var used = pts.map(function(p){ return p.label; });
          for(var i = 0; i < 26; i++){
            var L = String.fromCharCode(65 + i);
            if(used.indexOf(L) < 0) return L;
          }
          return 'P' + pts.length;
        }
        function applyView(){
          c.setTransform(1, 0, 0, 1, 0, 0);
          c.translate(view.x, view.y);
          c.scale(view.s, view.s);
        }
        function draw(){
          if(!c) return;
          var W = cvs.w, H = cvs.h, dpr = cvs.dpr || 1;
          /* 先回到设备像素基准，再叠加视图变换；否则 DPR>1 时只画出左上角四分之一 */
          c.setTransform(dpr, 0, 0, dpr, 0, 0);
          c.clearRect(0, 0, W, H);
          c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
          c.save();
          c.translate(view.x, view.y);
          c.scale(view.s, view.s);
          /* 网格：以 20 逻辑像素为基准，按缩放调整密度，始终铺满可视区 */
          var step = 20;
          while(step * view.s < 12) step *= 2;
          while(step * view.s > 52) step /= 2;
          c.strokeStyle = '#F0F4F7'; c.lineWidth = 1 / view.s;
          var startX = -view.x / view.s, endX = (W - view.x) / view.s;
          var startY = -view.y / view.s, endY = (H - view.y) / view.s;
          for(var x = Math.floor(startX / step) * step; x < endX; x += step){
            c.beginPath(); c.moveTo(x, startY); c.lineTo(x, endY); c.stroke();
          }
          for(var y = Math.floor(startY / step) * step; y < endY; y += step){
            c.beginPath(); c.moveTo(startX, y); c.lineTo(endX, y); c.stroke();
          }
          // 圆
          circles.forEach(function(ci){
            var a = pts[ci.a], b = pts[ci.b];
            if(!a || !b) return;
            var r = Math.hypot(a.x - b.x, a.y - b.y);
            c.beginPath(); c.arc(a.x, a.y, r, 0, Math.PI * 2);
            c.strokeStyle = '#45D47D'; c.lineWidth = 2 / view.s; c.stroke();
            c.fillStyle = 'rgba(69,212,125,.05)'; c.fill();
            if(showMeasure){
              c.fillStyle = '#1B8641'; c.font = (11 / view.s) + 'px "PingFang SC",sans-serif'; c.textAlign = 'left';
              c.fillText('r = ' + (r / 20).toFixed(2) + ' 格', a.x + r + 6, a.y);
            }
          });
          // 线段
          segs.forEach(function(sg){
            var a = pts[sg[0]], b = pts[sg[1]];
            if(!a || !b) return;
            c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y);
            c.strokeStyle = '#2C6BE0'; c.lineWidth = 2.4 / view.s; c.lineCap = 'round'; c.stroke();
            if(showMeasure){
              var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
              var len = Math.hypot(a.x - b.x, a.y - b.y) / 20;
              var ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
              c.fillStyle = '#2C6BE0'; c.font = (11 / view.s) + 'px "PingFang SC",sans-serif'; c.textAlign = 'center';
              c.fillText(len.toFixed(2) + ' 格 / ' + ang.toFixed(0) + '°', mx, my - 10 / view.s);
            }
          });
          // 点
          pts.forEach(function(p, i){
            c.beginPath(); c.arc(p.x, p.y, 6 / view.s, 0, Math.PI * 2);
            c.fillStyle = (i === pending) ? '#FF9500' : '#16241D';
            c.fill();
            c.strokeStyle = '#fff'; c.lineWidth = 2 / view.s; c.stroke();
            c.fillStyle = '#16241D'; c.font = '600 ' + (13 / view.s) + 'px "PingFang SC",sans-serif'; c.textAlign = 'left';
            c.fillText(p.label, p.x + 10 / view.s, p.y - 10 / view.s);
          });
          // 角度
          if(showMeasure && segs.length >= 2){
            var lines = segs.map(function(sg){
              var a = pts[sg[0]], b = pts[sg[1]];
              return a && b ? { a:a, b:b } : null;
            }).filter(Boolean);
            var txt = [];
            for(var i = 0; i < Math.min(3, lines.length); i++){
              for(var j = i + 1; j < Math.min(3, lines.length); j++){
                var L1 = lines[i], L2 = lines[j];
                var shared = null;
                if(L1.a === L2.a) shared = L1.a;
                else if(L1.a === L2.b) shared = L1.a;
                else if(L1.b === L2.a) shared = L1.b;
                else if(L1.b === L2.b) shared = L1.b;
                if(!shared) continue;
                var o1 = (L1.a === shared ? L1.b : L1.a), o2 = (L2.a === shared ? L2.b : L2.a);
                var v1 = Math.atan2(o1.y - shared.y, o1.x - shared.x);
                var v2 = Math.atan2(o2.y - shared.y, o2.x - shared.x);
                var deg = Math.abs((v2 - v1) * 180 / Math.PI);
                if(deg > 180) deg = 360 - deg;
                txt.push('∠' + shared.label + ' = ' + deg.toFixed(1) + '°');
              }
            }
            info.innerHTML = txt.map(function(t){ return '<div>' + t + '</div>'; }).join('') || '<span style="color:#96A1AC">拖动点试试</span>';
          } else if(info){
            info.innerHTML = '<span style="color:#96A1AC">度量已关闭</span>';
          }
          c.restore();
          if(zoomEl) zoomEl.textContent = Math.round(view.s * 100) + '%';
        }
        function zoomAt(mx, my, factor){
          var old = view.s;
          var ns = Math.max(0.35, Math.min(4, old * factor));
          if(Math.abs(ns - old) < 0.001) return;
          view.x = mx - (mx - view.x) * (ns / old);
          view.y = my - (my - view.y) * (ns / old);
          view.s = ns;
          draw();
        }
        resize();
        renderPts();
        api.side.querySelector('#geo-zin').onclick = function(){ zoomAt(cvs.w / 2, cvs.h / 2, 1.25); };
        api.side.querySelector('#geo-zout').onclick = function(){ zoomAt(cvs.w / 2, cvs.h / 2, 1 / 1.25); };
        api.side.querySelector('#geo-fit').onclick = function(){ fitContent(); draw(); };

        cv.addEventListener('pointerdown', function(e){
          if(e.button === 1 || e.button === 2){ pan = { x:e.clientX, y:e.clientY, vx:view.x, vy:view.y }; cv.setPointerCapture(e.pointerId); return; }
          var p = pos(e);
          var h = hit(p);
          if(mode === 'move'){
            if(h >= 0){ dragIdx = h; cv.setPointerCapture(e.pointerId); }
            else { pan = { x:e.clientX, y:e.clientY, vx:view.x, vy:view.y }; cv.setPointerCapture(e.pointerId); }
            return;
          }
          if(mode === 'erase'){
            if(h >= 0) removePt(h);
            return;
          }
          if(mode === 'point'){
            pts.push({ x:snap(p.x), y:snap(p.y), label:nextLabel() });
            renderPts();
            draw(); return;
          }
          if(mode === 'seg' || mode === 'circle'){
            var idx = h;
            if(idx < 0){
              pts.push({ x:snap(p.x), y:snap(p.y), label:nextLabel() });
              idx = pts.length - 1;
              renderPts();
            }
            if(pending == null){ pending = idx; draw(); return; }
            if(pending !== idx){
              if(mode === 'seg') segs.push([pending, idx]);
              else circles.push({ a:pending, b:idx });
            }
            pending = null;
            draw();
          }
        });
        var pan = null;
        cv.addEventListener('pointermove', function(e){
          if(pan){
            view.x = pan.vx + (e.clientX - pan.x);
            view.y = pan.vy + (e.clientY - pan.y);
            draw(); return;
          }
          if(dragIdx < 0) return;
          var p = pos(e);
          pts[dragIdx].x = snap(p.x);
          pts[dragIdx].y = snap(p.y);
          draw();
        });
        function up(e){
          if(pan){ pan = null; try{ cv.releasePointerCapture(e.pointerId); }catch(err){} }
          if(dragIdx < 0) return;
          dragIdx = -1;
          try{ cv.releasePointerCapture(e.pointerId); }catch(err){}
        }
        cv.addEventListener('pointerup', up);
        cv.addEventListener('pointercancel', up);
        cv.addEventListener('contextmenu', function(e){ e.preventDefault(); });
        cv.addEventListener('wheel', function(e){
          e.preventDefault();
          var r = cv.getBoundingClientRect();
          zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY > 0 ? 1 / 1.12 : 1.12);
        }, { passive:false });
        /* 双指捏合缩放 */
        cv.addEventListener('touchstart', function(e){
          if(e.touches.length === 2){
            var a = e.touches[0], b = e.touches[1];
            pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), s: view.s };
            dragIdx = -1; pan = null;
          }
        }, { passive:true });
        cv.addEventListener('touchmove', function(e){
          if(e.touches.length === 2 && pinch){
            e.preventDefault();
            var a = e.touches[0], b = e.touches[1];
            var d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
            var r = cv.getBoundingClientRect();
            var cx = (a.clientX + b.clientX) / 2 - r.left;
            var cy = (a.clientY + b.clientY) / 2 - r.top;
            var target = Math.max(0.35, Math.min(4, pinch.s * d / (pinch.d || 1)));
            zoomAt(cx, cy, target / view.s);
          }
        }, { passive:false });
        cv.addEventListener('touchend', function(){ pinch = null; });

        api.side.querySelector('#geo-tools').addEventListener('click', function(e){
          var b = e.target.closest('.chip');
          if(!b) return;
          mode = b.dataset.m;
          pending = null;
          api.side.querySelectorAll('#geo-tools .chip').forEach(function(x){ x.classList.toggle('on', x === b); });
          draw();
        });
        api.side.querySelector('#geo-measure').addEventListener('change', function(e){
          showMeasure = e.target.checked; draw();
        });
        api.side.querySelector('#geo-clear').onclick = function(){
          pts = []; segs = []; circles = []; pending = null; renderPts(); draw();
        };
        S._observe(stage, resize);
        setTimeout(resize, 120);
      }
    });
  };

  /* ===================== 2. 函数工具 ===================== */
  S.func = function(editEl){
    var COLORS = ['#2DC360', '#2C6BE0', '#FF9500', '#AF52DE', '#E5484D', '#0FA3A3'];
    var MAX = 6;
    var MODES = [
      ['cart', '普通函数'],
      ['param', '参数方程'],
      ['polar', '极坐标'],
      ['implicit', '隐式方程']
    ];
    var TIPS = {
      cart: '普通函数：写 y 关于 x 的表达式，例如 sin(x)',
      param: '参数方程：分别填 x(t) 与 y(t)，t 范围可改',
      polar: '极坐标：写 r 关于 θ 的表达式，θ 范围可改',
      implicit: '隐式方程：写 F(x,y) 的左边，例如 x^2+y^2-4'
    };
    var PRESET = {
      cart: { expr:'sin(x)', expr2:'', r0:'', r1:'' },
      param: { expr:'cos(t)', expr2:'sin(t)', r0:'0', r1:'2pi' },
      polar: { expr:'1+cos(theta)', expr2:'', r0:'0', r1:'2pi' },
      implicit: { expr:'x^2+y^2-4', expr2:'', r0:'', r1:'' }
    };
    var SAMPLES = [
      { g:'基本初等函数', items:[
        { eq:'y = 2x + 1', tag:'一次函数', mode:'cart', expr:'2x+1' },
        { eq:'y = -0.5x + 3', tag:'一次函数', mode:'cart', expr:'-0.5x+3' },
        { eq:'y = 1 / x', tag:'反比例函数', mode:'cart', expr:'1/x' },
        { eq:'y = k / x', tag:'k 可拖动', mode:'cart', expr:'k/x' },
        { eq:'y = x^2 - 4', tag:'二次函数', mode:'cart', expr:'x^2-4' },
        { eq:'y = -x^2 + 2x + 3', tag:'二次函数', mode:'cart', expr:'-x^2+2x+3' },
        { eq:'y = x^3 - 3x', tag:'三次函数', mode:'cart', expr:'x^3-3x' },
        { eq:'y = x^(1/3)', tag:'幂函数', mode:'cart', expr:'x^(1/3)' },
        { eq:'y = sqrt(x)', tag:'幂函数', mode:'cart', expr:'sqrt(x)' },
        { eq:'y = x^-2', tag:'幂函数', mode:'cart', expr:'x^-2' }
      ]},
      { g:'指数函数与对数函数', items:[
        { eq:'y = e^x', tag:'自然指数', mode:'cart', expr:'e^x' },
        { eq:'y = 2^x', tag:'指数函数', mode:'cart', expr:'2^x' },
        { eq:'y = exp(-x^2)', tag:'高斯曲线', mode:'cart', expr:'exp(-x^2)' },
        { eq:'y = ln(x)', tag:'自然对数', mode:'cart', expr:'ln(x)' },
        { eq:'y = lg(x)', tag:'以 10 为底', mode:'cart', expr:'lg(x)' },
        { eq:'y = log(x, 2)', tag:'以 2 为底', mode:'cart', expr:'log(x, 2)' }
      ]},
      { g:'三角函数与反三角函数', items:[
        { eq:'y = sin(x)', tag:'正弦', mode:'cart', expr:'sin(x)' },
        { eq:'y = cos(2x)', tag:'余弦', mode:'cart', expr:'cos(2x)' },
        { eq:'y = tan(x)', tag:'正切，渐近线断开', mode:'cart', expr:'tan(x)' },
        { eq:'y = 3sin(2x - pi/3) + 1', tag:'任意三角函数', mode:'cart', expr:'3sin(2x-pi/3)+1' },
        { eq:'y = a*sin(b*x + c) + d', tag:'四个参数滑块', mode:'cart', expr:'a*sin(b*x+c)+d' },
        { eq:'y = asin(x)', tag:'反正弦', mode:'cart', expr:'asin(x)' },
        { eq:'y = atan(x)', tag:'反正切', mode:'cart', expr:'atan(x)' }
      ]},
      { g:'分段与常用写法', items:[
        { eq:'y = abs(x)', tag:'绝对值', mode:'cart', expr:'abs(x)' },
        { eq:'y = {x<0: -x; x>=0: x}', tag:'分段，花括号', mode:'cart', expr:'{x<0: -x; x>=0: x}' },
        { eq:'y = x<0 ? x^2 : x', tag:'分段，三目', mode:'cart', expr:'x<0 ? x^2 : x' },
        { eq:'y = sin(x) / x', tag:'重要极限', mode:'cart', expr:'sin(x)/x' },
        { eq:'y = floor(x)', tag:'取整函数', mode:'cart', expr:'floor(x)' },
        { eq:'y = max(sin(x), 0)', tag:'取较大值', mode:'cart', expr:'max(sin(x),0)' }
      ]},
      { g:'参数方程', items:[
        { eq:'x = cos(t)，y = sin(t)', tag:'圆', mode:'param', expr:'cos(t)', expr2:'sin(t)', r0:'0', r1:'2pi' },
        { eq:'x = 3cos(t)，y = 2sin(t)', tag:'椭圆', mode:'param', expr:'3cos(t)', expr2:'2sin(t)', r0:'0', r1:'2pi' },
        { eq:'x = t - sin(t)，y = 1 - cos(t)', tag:'摆线', mode:'param', expr:'t-sin(t)', expr2:'1-cos(t)', r0:'0', r1:'4pi' },
        { eq:'x = cos(t)^3，y = sin(t)^3', tag:'星形线', mode:'param', expr:'cos(t)^3', expr2:'sin(t)^3', r0:'0', r1:'2pi' }
      ]},
      { g:'极坐标', items:[
        { eq:'r = 1 + cos(theta)', tag:'心形线', mode:'polar', expr:'1+cos(theta)', r0:'0', r1:'2pi' },
        { eq:'r = cos(3theta)', tag:'三叶玫瑰线', mode:'polar', expr:'cos(3theta)', r0:'0', r1:'2pi' },
        { eq:'r = theta', tag:'阿基米德螺线', mode:'polar', expr:'theta', r0:'0', r1:'6pi' },
        { eq:'r = 2', tag:'圆', mode:'polar', expr:'2', r0:'0', r1:'2pi' }
      ]},
      { g:'隐式方程', items:[
        { eq:'x^2 + y^2 - 4 = 0', tag:'圆', mode:'implicit', expr:'x^2+y^2-4=0' },
        { eq:'x^2/9 + y^2/4 - 1 = 0', tag:'椭圆', mode:'implicit', expr:'x^2/9+y^2/4-1=0' },
        { eq:'x^2 - y^2 - 1 = 0', tag:'双曲线', mode:'implicit', expr:'x^2-y^2-1=0' },
        { eq:'y^2 - x^3 + x = 0', tag:'椭圆曲线', mode:'implicit', expr:'y^2-x^3+x=0' }
      ]}
    ];
    var editing = (editEl && editEl.type === 'image') ? editEl : null;
    var saved = (editing && editing.fx) ? editing.fx : null;
    var fns = [
      { mode:'cart', expr:'sin(x)', expr2:'', r0:'', r1:'', color:COLORS[0], deriv:false },
      { mode:'cart', expr:'x^2/4', expr2:'', r0:'', r1:'', color:COLORS[1], deriv:false }
    ];
    if(saved && Array.isArray(saved.fns) && saved.fns.length){
      fns = saved.fns.slice(0, MAX).map(function(f, i){
        return {
          mode: f.mode || 'cart',
          expr: f.expr == null ? '' : f.expr,
          expr2: f.expr2 == null ? '' : f.expr2,
          r0: f.r0 == null ? '' : f.r0,
          r1: f.r1 == null ? '' : f.r1,
          color: f.color || COLORS[i % COLORS.length],
          deriv: !!f.deriv
        };
      });
    }
    var params = {};
    if(saved && saved.params){
      Object.keys(saved.params).forEach(function(k){
        if(typeof saved.params[k] === 'number') params[k] = saved.params[k];
      });
    }
    var pendingView = (saved && saved.view) ? saved.view : null;
    var view = { cx:0, cy:0, scale:40 };
    var hover = null;
    var cvs, cv, c, W = 600, H = 420;
    var timers = {}, analysisT = null;

    function envBase(){
      var e = {};
      for(var k in params) e[k] = params[k];
      return e;
    }
    function fxValue(cfg, env){
      if(!cfg) return NaN;
      try{
        var v = fxEval(cfg.ast, env);
        if(typeof v === 'boolean') v = v ? 1 : 0;
        return typeof v === 'number' ? v : NaN;
      }catch(e){ return NaN; }
    }
    function rangeVal(txt, dflt){
      if(txt == null || String(txt).trim() === '') return dflt;
      try{
        var v = fxEval(fxParse(String(txt)), {});
        return typeof v === 'number' && isFinite(v) ? v : dflt;
      }catch(e){ return dflt; }
    }
    function build(fn){
      fn.c = null; fn.cx = null; fn.cy = null; fn.err = '';
      try{
        if(fn.mode === 'cart'){
          fn.c = fxCompile(fxPrep(fn.expr, 'cart'), ['x']);
        } else if(fn.mode === 'param'){
          fn.cx = fxCompile(fxPrep(fn.expr, 'param'), ['t']);
          fn.cy = fxCompile(fxPrep(fn.expr2, 'param'), ['t']);
        } else if(fn.mode === 'polar'){
          fn.c = fxCompile(fxPrep(fn.expr, 'polar'), ['theta', 't']);
        } else {
          fn.c = fxCompile(fxPrep(fn.expr, 'implicit'), ['x', 'y']);
        }
      }catch(e){
        fn.err = e.message || '解析失败';
      }
    }
    function snapshot(){
      var out = { fns:[], params:{}, view:{ scale: view.scale, dx: view.cx - W / 2, dy: view.cy - H / 2 } };
      fns.forEach(function(f){
        out.fns.push({ mode:f.mode, expr:f.expr, expr2:f.expr2, r0:f.r0, r1:f.r1, color:f.color, deriv:!!f.deriv });
      });
      Object.keys(params).forEach(function(k){ out.params[k] = params[k]; });
      return out;
    }

    S._open({
      title: editing ? '函数图像 · 修改' : '函数工具',
      sub:'普通函数 · 参数方程 · 极坐标 · 隐式方程',
      icon:'func',
      body:'<div id="fx-stage" class="canvas-wrap"></div>',
      side:
        '<div class="side-block"><div class="side-title">曲线</div><div id="fx-list"></div>' +
          '<div class="fx-btns"><button class="s-btn" id="fx-add"><i class="fas fa-plus"></i>添加曲线</button>' +
          '<button class="s-btn" id="fx-presets"><i class="fas fa-book-open"></i>示例</button></div></div>' +
        '<div class="side-block"><div class="side-title">参数</div><div id="fx-params"></div></div>' +
        '<div class="side-block"><div class="side-title">视图</div>' +
          '<div class="chips"><button class="chip" id="fx-zin">放大</button><button class="chip" id="fx-zout">缩小</button><button class="chip" id="fx-reset">复位</button></div>' +
          '<div class="kv" style="margin-top:8px"><span>x 范围</span><b id="fx-range">—</b></div></div>' +
        '<div class="side-block"><div class="side-title">零点与交点</div><div id="fx-analysis" class="fx-ana"></div></div>' +
        '<div class="side-block"><div class="side-title">追踪</div><div id="fx-trace" class="fx-note">把指针移到画布上查看取值</div></div>',
      hint:'表达式支持 sin、cos、tan、sqrt、abs、^ 与 pi；对数写 ln(x)、lg(x)、log10(x)、log2(x) 或 log(x, 底数)；2x 表示 2×x；单参数函数可省略括号（如 ln x、sin x），带系数要写括号（如 ln(2x)）；分段用 {条件: 表达式; …}。插入后可双击图像继续修改。',
      insert:{ label: editing ? '更新图像' : '插入白板', get:function(api){
        try{
          var cfg = snapshot();
          var url = cv.toDataURL('image/png');
          if(editing && EN10.updateImage){
            EN10.updateImage(editing, url, cfg);
          } else {
            EN10.insertImage(url, cv.width, cv.height, { scale:1, fx:cfg, silent:true });
            EN10.toast('已插入，双击图像可继续修改', 'fa-check');
          }
          api.close();
        }catch(err){
          EN10.toast('插入失败：' + (err.message || err), 'fa-exclamation-triangle');
        }
        return false;
      }},
      onMount:function(api){
        var stage = api.pane.querySelector('#fx-stage');
        var listEl = api.side.querySelector('#fx-list');
        var paramEl = api.side.querySelector('#fx-params');
        var traceEl = api.side.querySelector('#fx-trace');
        var analEl = api.side.querySelector('#fx-analysis');
        var rangeEl = api.side.querySelector('#fx-range');

        function fmtNum(n){
          if(!isFinite(n)) return '—';
          if(n !== 0 && (Math.abs(n) >= 10000 || Math.abs(n) < 0.001)) return n.toExponential(2);
          var s = (Math.round(n * 1000) / 1000).toString();
          return s === '-0' ? '0' : s;
        }
        function sx(x){ return view.cx + x * view.scale; }
        function sy(y){ return view.cy - y * view.scale; }
        function ux(px){ return (px - view.cx) / view.scale; }
        function uy(py){ return (view.cy - py) / view.scale; }

        function resize(keepView){
          if(!cv){
            cvs = S._canvas(600, 420);
            cv = cvs.cv; c = cvs.c;
            cv.className = 'tool-canvas';
            stage.appendChild(cv);
          }
          var fit = S._fit(stage);
          var changed = fit.W !== cvs.w || fit.H !== cvs.h;
          if(changed){
            cvs.w = fit.W; cvs.h = fit.H;
            cv.width = Math.round(fit.W * cvs.dpr);
            cv.height = Math.round(fit.H * cvs.dpr);
            cv.style.width = fit.W + 'px';
            cv.style.height = fit.H + 'px';
            c.setTransform(cvs.dpr, 0, 0, cvs.dpr, 0, 0);
          }
          if(changed || !keepView){
            view.cx = fit.W / 2;
            view.cy = fit.H / 2;
            if(pendingView){
              if(pendingView.scale) view.scale = pendingView.scale;
              view.cx += pendingView.dx || 0;
              view.cy += pendingView.dy || 0;
              pendingView = null;
            }
          }
          W = fit.W; H = fit.H;
          draw();
        }

        function gridStep(){
          var step = 1;
          while(step * view.scale < 34) step *= 2;
          while(step * view.scale > 110) step /= 2;
          return step;
        }

        function drawGrid(){
          var step = gridStep();
          c.strokeStyle = '#EFF3F6'; c.lineWidth = 1;
          var x0 = Math.ceil(ux(0) / step) * step;
          for(var x = x0; sx(x) < W; x += step){
            c.beginPath(); c.moveTo(sx(x), 0); c.lineTo(sx(x), H); c.stroke();
          }
          var y0 = Math.ceil(uy(H) / step) * step;
          for(var y = y0; sy(y) > 0; y += step){
            c.beginPath(); c.moveTo(0, sy(y)); c.lineTo(W, sy(y)); c.stroke();
          }
          if(view.cy > 0 && view.cy < H){
            c.strokeStyle = '#9FB0BC'; c.lineWidth = 1.4;
            c.beginPath(); c.moveTo(0, view.cy); c.lineTo(W, view.cy); c.stroke();
          }
          if(view.cx > 0 && view.cx < W){
            c.strokeStyle = '#9FB0BC'; c.lineWidth = 1.4;
            c.beginPath(); c.moveTo(view.cx, 0); c.lineTo(view.cx, H); c.stroke();
          }
        }

        function drawTicks(){
          var step = gridStep();
          var x0 = Math.ceil(ux(0) / step) * step;
          var y0 = Math.ceil(uy(H) / step) * step;
          var axisY = view.cy, axisX = view.cx;
          var onX = axisY > 16 && axisY < H - 20;
          var onY = axisX > 16 && axisX < W - 16;
          var labY = onX ? axisY + 5 : (axisY <= 16 ? 3 : H - 19);
          var labX = onY ? axisX - 6 : (axisX <= 16 ? 5 : W - 6);
          c.font = '11px "PingFang SC",sans-serif';
          c.lineWidth = 3;
          c.strokeStyle = 'rgba(255,255,255,.92)';
          c.fillStyle = '#5E6B76';
          c.textBaseline = 'top';
          c.textAlign = 'center';
          for(var xt = x0; sx(xt) < W - 4; xt += step){
            if(Math.abs(xt) < 1e-9) continue;
            var tx = sx(xt);
            if(tx < 10) continue;
            var lab = fmtNum(xt);
            c.strokeText(lab, tx, labY);
            c.fillText(lab, tx, labY);
          }
          c.textAlign = onY ? 'right' : (axisX <= 16 ? 'left' : 'right');
          c.textBaseline = 'middle';
          for(var yt = y0; sy(yt) > 2; yt += step){
            if(Math.abs(yt) < 1e-9) continue;
            var ly = sy(yt);
            if(ly < 9 || ly > H - 9) continue;
            var lab2 = fmtNum(yt);
            c.strokeText(lab2, labX, ly);
            c.fillText(lab2, labX, ly);
          }
        }

        function broken(py, prev){
          if(py < -H * 6 || py > H * 7) return true;
          return prev != null && Math.abs(py - prev) > H * 1.4;
        }

        function drawCart(fn, env){
          c.beginPath();
          var started = false, prev = null;
          for(var px = 0; px <= W; px++){
            env.x = ux(px);
            var v = fxValue(fn.c, env);
            if(!isFinite(v)){ started = false; prev = null; continue; }
            var py = sy(v);
            if(broken(py, prev)){ started = false; prev = null; continue; }
            if(!started){ c.moveTo(px, py); started = true; }
            else c.lineTo(px, py);
            prev = py;
          }
          c.stroke();
        }

        function drawDeriv(fn, env){
          c.save();
          c.setLineDash([5, 4]);
          c.globalAlpha = 0.6;
          c.lineWidth = 1.6;
          c.beginPath();
          var h = 0.6 / view.scale, started = false, prev = null;
          for(var px = 0; px <= W; px++){
            var x = ux(px);
            env.x = x - h;
            var a = fxValue(fn.c, env);
            env.x = x + h;
            var b = fxValue(fn.c, env);
            var v = (b - a) / (2 * h);
            if(!isFinite(v)){ started = false; prev = null; continue; }
            var py = sy(v);
            if(broken(py, prev)){ started = false; prev = null; continue; }
            if(!started){ c.moveTo(px, py); started = true; }
            else c.lineTo(px, py);
            prev = py;
          }
          c.stroke();
          c.restore();
        }

        function drawParam(fn, env){
          var t0 = rangeVal(fn.r0, 0), t1 = rangeVal(fn.r1, Math.PI * 2);
          if(t0 > t1){ var sw = t0; t0 = t1; t1 = sw; }
          if(t1 - t0 < 1e-9) return;
          var N = 1600, started = false;
          c.beginPath();
          for(var i = 0; i <= N; i++){
            env.t = t0 + (t1 - t0) * i / N;
            var x = fxValue(fn.cx, env), y = fxValue(fn.cy, env);
            if(!isFinite(x) || !isFinite(y)){ started = false; continue; }
            var px = sx(x), py = sy(y);
            if(px < -W * 4 || px > W * 5 || py < -H * 4 || py > H * 5){ started = false; continue; }
            if(!started){ c.moveTo(px, py); started = true; }
            else c.lineTo(px, py);
          }
          c.stroke();
        }

        function drawPolar(fn, env){
          var a0 = rangeVal(fn.r0, 0), a1 = rangeVal(fn.r1, Math.PI * 2);
          if(Math.abs(a1 - a0) < 1e-9) return;
          var N = 1600, started = false;
          c.beginPath();
          for(var i = 0; i <= N; i++){
            var th = a0 + (a1 - a0) * i / N;
            env.theta = th; env.t = th;
            var r = fxValue(fn.c, env);
            if(!isFinite(r)){ started = false; continue; }
            var px = sx(r * Math.cos(th)), py = sy(r * Math.sin(th));
            if(px < -W * 4 || px > W * 5 || py < -H * 4 || py > H * 5){ started = false; continue; }
            if(!started){ c.moveTo(px, py); started = true; }
            else c.lineTo(px, py);
          }
          c.stroke();
        }

        function drawImplicit(fn, env){
          var g = 6;
          var nx = Math.floor(W / g) + 2, ny = Math.floor(H / g) + 2;
          var vals = new Float64Array(nx * ny);
          for(var j = 0; j < ny; j++){
            env.y = uy(j * g);
            for(var i = 0; i < nx; i++){
              env.x = ux(i * g);
              vals[j * nx + i] = fxValue(fn.c, env);
            }
          }
          c.beginPath();
          for(var j2 = 0; j2 < ny - 1; j2++){
            for(var i2 = 0; i2 < nx - 1; i2++){
              var v0 = vals[j2 * nx + i2], v1 = vals[j2 * nx + i2 + 1];
              var v2 = vals[(j2 + 1) * nx + i2 + 1], v3 = vals[(j2 + 1) * nx + i2];
              if(!isFinite(v0) || !isFinite(v1) || !isFinite(v2) || !isFinite(v3)) continue;
              var pts = [];
              if((v0 > 0) !== (v1 > 0)) pts.push([i2 * g + g * v0 / (v0 - v1), j2 * g]);
              if((v1 > 0) !== (v2 > 0)) pts.push([(i2 + 1) * g, j2 * g + g * v1 / (v1 - v2)]);
              if((v2 > 0) !== (v3 > 0)) pts.push([i2 * g + g * v3 / (v3 - v2), (j2 + 1) * g]);
              if((v3 > 0) !== (v0 > 0)) pts.push([i2 * g, j2 * g + g * v0 / (v0 - v3)]);
              if(pts.length === 2){
                c.moveTo(pts[0][0], pts[0][1]);
                c.lineTo(pts[1][0], pts[1][1]);
              } else if(pts.length === 4){
                var fc = (v0 + v1 + v2 + v3) / 4;
                var pairs = ((fc > 0) === (v0 > 0)) ? [[0, 3], [1, 2]] : [[0, 1], [2, 3]];
                for(var k = 0; k < 2; k++){
                  c.moveTo(pts[pairs[k][0]][0], pts[pairs[k][0]][1]);
                  c.lineTo(pts[pairs[k][1]][0], pts[pairs[k][1]][1]);
                }
              }
            }
          }
          c.lineWidth = 2;
          c.stroke();
        }

        function drawCurve(fn, env){
          c.strokeStyle = fn.color;
          c.lineWidth = 2.2;
          c.lineJoin = 'round';
          c.lineCap = 'round';
          if(fn.mode === 'cart'){
            drawCart(fn, env);
            if(fn.deriv) drawDeriv(fn, env);
          } else if(fn.mode === 'param'){
            drawParam(fn, env);
          } else if(fn.mode === 'polar'){
            drawPolar(fn, env);
          } else {
            drawImplicit(fn, env);
          }
        }

        function drawTrace(env){
          if(hover == null) return;
          fns.forEach(function(fn){
            if(fn.err || fn.mode !== 'cart' || !fn.c) return;
            env.x = hover;
            var v = fxValue(fn.c, env);
            if(!isFinite(v)) return;
            var px = sx(hover), py = sy(v);
            if(py < 0 || py > H) return;
            c.beginPath(); c.arc(px, py, 4.5, 0, Math.PI * 2);
            c.fillStyle = fn.color; c.fill();
            c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
          });
        }

        function draw(){
          if(!c) return;
          W = cvs.w; H = cvs.h;
          c.setTransform(cvs.dpr, 0, 0, cvs.dpr, 0, 0);
          c.clearRect(0, 0, W, H);
          c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
          drawGrid();
          var env = envBase();
          fns.forEach(function(fn){
            if(fn.err) return;
            if(!fn.c && !fn.cx) return;
            drawCurve(fn, env);
          });
          drawTicks();
          drawTrace(env);
          rangeEl.textContent = fmtNum(ux(0)) + ' ~ ' + fmtNum(ux(W));
          queueAnalysis();
        }

        function pushUniq(arr, v){
          for(var i = 0; i < arr.length; i++) if(Math.abs(arr[i] - v) < 1e-6) return;
          arr.push(v);
        }
        function refineMin(f, env, a, b){
          var lo = a, hi = b;
          for(var i = 0; i < 70; i++){
            var m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
            env.x = m1;
            var v1 = Math.abs(fxValue(f.c, env));
            env.x = m2;
            var v2 = Math.abs(fxValue(f.c, env));
            if(!isFinite(v1) || !isFinite(v2)) return null;
            if(v1 > v2) lo = m1; else hi = m2;
          }
          var mid = (lo + hi) / 2;
          env.x = mid;
          var v = fxValue(f.c, env);
          return isFinite(v) ? { x: mid, y: v } : null;
        }

        function findRoots(f, env, a, b){
          var out = [], n = 260, step = (b - a) / n;
          var xs = [], ys = [];
          for(var i = 0; i <= n; i++){
            var x = a + step * i;
            env.x = x;
            xs.push(x);
            ys.push(fxValue(f.c, env));
          }
          var tol = Math.max(1e-9, (H / view.scale) * 1e-5);
          for(var i2 = 0; i2 < xs.length; i2++){
            var y = ys[i2];
            if(!isFinite(y)) continue;
            if(y === 0){ pushUniq(out, xs[i2]); continue; }
            if(i2 > 0){
              var py = ys[i2 - 1];
              if(isFinite(py) && py * y < 0){
                var blo = xs[i2 - 1], bhi = xs[i2], bflo = py;
                for(var k = 0; k < 50; k++){
                  var bmid = (blo + bhi) / 2;
                  env.x = bmid;
                  var bfm = fxValue(f.c, env);
                  if(!isFinite(bfm)) break;
                  if(bflo * bfm <= 0) bhi = bmid; else { blo = bmid; bflo = bfm; }
                }
                pushUniq(out, (blo + bhi) / 2);
              }
            }
            if(i2 > 0 && i2 < xs.length - 1){
              var pv = ys[i2 - 1], nv = ys[i2 + 1];
              if(isFinite(pv) && isFinite(nv) && Math.abs(y) <= Math.abs(pv) && Math.abs(y) <= Math.abs(nv)){
                var r = refineMin(f, env, xs[i2 - 1], xs[i2 + 1]);
                if(r && Math.abs(r.y) < tol) pushUniq(out, r.x);
              }
            }
          }
          return out.slice(0, 8);
        }
        function findCross(f1, f2, env, a, b){
          var out = [], n = 260, step = (b - a) / n;
          var x0 = a;
          env.x = x0;
          var y0 = fxValue(f1.c, env) - fxValue(f2.c, env);
          for(var i = 1; i <= n; i++){
            var x1 = a + step * i;
            env.x = x1;
            var y1 = fxValue(f1.c, env) - fxValue(f2.c, env);
            if(isFinite(y0) && isFinite(y1) && y0 * y1 < 0){
              var lo = x0, hi = x1, flo = y0;
              for(var k = 0; k < 50; k++){
                var mid = (lo + hi) / 2;
                env.x = mid;
                var fm = fxValue(f1.c, env) - fxValue(f2.c, env);
                if(!isFinite(fm)) break;
                if(flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; }
              }
              pushUniq(out, (lo + hi) / 2);
            }
            x0 = x1; y0 = y1;
          }
          return out.slice(0, 8);
        }
        function shortExpr(s){
          s = String(s == null ? '' : s).replace(/\s+/g, ' ');
          return s.length > 22 ? s.slice(0, 22) + '…' : s;
        }
        function queueAnalysis(){
          if(analysisT) return;
          analysisT = setTimeout(function(){ analysisT = null; runAnalysis(); }, 260);
        }
        function runAnalysis(){
          if(!analEl) return;
          var env = envBase();
          var carts = fns.filter(function(f){ return !f.err && f.mode === 'cart' && f.c; });
          if(!carts.length){
            analEl.innerHTML = '<div class="fx-note">仅对 y = f(x) 计算零点和交点。</div>';
            return;
          }
          var a = ux(0), b = ux(W), html = '';
          carts.forEach(function(f){
            var rs = findRoots(f, env, a, b);
            html += '<div><b>' + esc(shortExpr(f.expr)) + '</b> 零点：' + (rs.length ? rs.map(fmtNum).join(' , ') : '无') + '</div>';
          });
          var cross = [];
          for(var i = 0; i < carts.length; i++){
            for(var j = i + 1; j < carts.length; j++){
              var xs = findCross(carts[i], carts[j], env, a, b);
              if(xs.length){
                cross.push('<div>' + esc(shortExpr(carts[i].expr)) + ' ∩ ' + esc(shortExpr(carts[j].expr)) + '：' + xs.map(fmtNum).join(' , ') + '</div>');
              }
            }
          }
          if(cross.length) html += '<span class="fx-k">曲线交点</span>' + cross.join('');
          analEl.innerHTML = html;
        }

        function renderList(){
          listEl.innerHTML = fns.map(function(fn, i){
            var opts = MODES.map(function(m){
              return '<option value="' + m[0] + '"' + (fn.mode === m[0] ? ' selected' : '') + '>' + m[1] + '</option>';
            }).join('');
            var fields;
            if(fn.mode === 'param'){
              fields = '<textarea class="field sm fx-expr" rows="1" spellcheck="false" data-i="' + i + '" data-k="expr" placeholder="x = cos(t)">' + esc(fn.expr) + '</textarea>' +
                       '<textarea class="field sm fx-expr" rows="1" spellcheck="false" data-i="' + i + '" data-k="expr2" placeholder="y = sin(t)">' + esc(fn.expr2) + '</textarea>';
            } else {
              var ph = fn.mode === 'polar' ? 'r = 1+cos(theta)'
                : (fn.mode === 'implicit' ? 'x^2+y^2-4 = 0' : 'y = sin(x)');
              fields = '<textarea class="field sm fx-expr" rows="1" spellcheck="false" data-i="' + i + '" data-k="expr" placeholder="' + ph + '">' + esc(fn.expr) + '</textarea>';
            }
            var extra = '';
            if(fn.mode === 'param' || fn.mode === 'polar'){
              extra = '<div class="fx-row2"><span class="fx-lb">' + (fn.mode === 'polar' ? 'θ 范围' : 't 范围') + '</span>' +
                '<input class="field sm fx-rng" data-i="' + i + '" data-k="r0" value="' + esc(fn.r0) + '">' +
                '<span class="fx-tilde">~</span>' +
                '<input class="field sm fx-rng" data-i="' + i + '" data-k="r1" value="' + esc(fn.r1) + '"></div>';
            }
            var deriv = fn.mode === 'cart'
              ? '<button class="fx-icon' + (fn.deriv ? ' on' : '') + '" data-deriv="' + i + '" title="叠加导函数曲线">ƒ′</button>'
              : '';
            return '<div class="fx-item" data-i="' + i + '">' +
              '<div class="fx-row1">' +
                '<span class="fx-dot" style="background:' + fn.color + '"></span>' +
                '<select class="field sm fx-mode" data-i="' + i + '">' + opts + '</select>' +
                deriv +
                '<button class="bib-mini" data-del="' + i + '" title="删除这条曲线"><i class="fas fa-times"></i></button>' +
              '</div>' + fields + extra +
              '<div class="fx-err">' + (fn.err ? esc(fn.err) : '') + '</div>' +
            '</div>';
          }).join('');
        }

        function renderParams(){
          var names = Object.keys(params).sort();
          if(!names.length){
            paramEl.innerHTML = '<div class="fx-note">表达式里写 a、b、k 等字母即可生成参数滑块。</div>';
            return;
          }
          paramEl.innerHTML = names.map(function(n){
            var v = params[n];
            return '<div class="fx-param"><b>' + esc(n) + '</b>' +
              '<input type="range" data-p="' + esc(n) + '" min="-20" max="20" step="0.1" value="' + v + '">' +
              '<input type="number" data-pn="' + esc(n) + '" step="0.1" value="' + v + '">' +
            '</div>';
          }).join('');
        }

        function syncParams(){
          var used = {};
          fns.forEach(function(fn){
            if(fn.err) return;
            [fn.c, fn.cx, fn.cy].forEach(function(cc){
              if(!cc) return;
              cc.params.forEach(function(p){ used[p] = 1; });
            });
          });
          Object.keys(used).forEach(function(k){ if(params[k] === undefined) params[k] = 1; });
          Object.keys(params).forEach(function(k){ if(!used[k]) delete params[k]; });
          renderParams();
        }

        function switchMode(i, mode){
          var fn = fns[i];
          if(!fn || fn.mode === mode) return;
          fn.mode = mode;
          var p = PRESET[mode] || PRESET.cart;
          fn.expr = p.expr; fn.expr2 = p.expr2; fn.r0 = p.r0; fn.r1 = p.r1;
          fn.deriv = false;
          if((mode === 'param' || mode === 'polar') && view.scale < 60){
            view.scale = 70;
            view.cx = W / 2;
            view.cy = H / 2;
          }
          build(fn);
          syncParams();
          renderList();
          draw();
          if(TIPS[mode]) EN10.toast(TIPS[mode], 'fa-circle-info');
        }

        function scheduleBuild(i){
          clearTimeout(timers[i]);
          timers[i] = setTimeout(function(){
            build(fns[i]);
            var box = listEl.querySelector('.fx-item[data-i="' + i + '"] .fx-err');
            if(box) box.textContent = fns[i].err || '';
            syncParams();
            draw();
          }, 260);
        }

        listEl.addEventListener('change', function(e){
          var el = e.target;
          if(el.tagName === 'SELECT'){
            switchMode(+el.dataset.i, el.value);
          }
        });
        listEl.addEventListener('input', function(e){
          var el = e.target, i = +el.dataset.i;
          if(el.classList.contains('fx-expr')){
            fns[i][el.dataset.k] = el.value;
            scheduleBuild(i);
            return;
          }
          if(el.classList.contains('fx-rng')){
            fns[i][el.dataset.k] = el.value;
            draw();
          }
        });
        listEl.addEventListener('click', function(e){
          var dv = e.target.closest('[data-deriv]');
          if(dv){
            var di = +dv.dataset.deriv;
            fns[di].deriv = !fns[di].deriv;
            dv.classList.toggle('on', fns[di].deriv);
            draw();
            return;
          }
          var b = e.target.closest('[data-del]');
          if(!b) return;
          if(fns.length <= 1){ EN10.toast('至少保留一条曲线', 'fa-exclamation-triangle'); return; }
          fns.splice(+b.dataset.del, 1);
          fns.forEach(build);
          syncParams();
          renderList();
          draw();
        });
        paramEl.addEventListener('input', function(e){
          var el = e.target;
          var name = el.dataset.p || el.dataset.pn;
          if(!name) return;
          var v = parseFloat(el.value);
          if(!isFinite(v)) return;
          params[name] = v;
          var rng = paramEl.querySelector('input[data-p="' + name + '"]');
          var num = paramEl.querySelector('input[data-pn="' + name + '"]');
          if(el.dataset.p && num) num.value = v;
          if(el.dataset.pn && rng) rng.value = String(Math.max(-20, Math.min(20, v)));
          draw();
        });

        fns.forEach(build);
        syncParams();
        renderList();

        api.side.querySelector('#fx-add').onclick = function(){
          if(fns.length >= MAX){ EN10.toast('最多同时画 ' + MAX + ' 条曲线', 'fa-exclamation-triangle'); return; }
          var fn = { mode:'cart', expr:'x', expr2:'', r0:'', r1:'', color:COLORS[fns.length % COLORS.length], deriv:false };
          build(fn);
          fns.push(fn);
          syncParams();
          renderList();
          draw();
          var ta = listEl.querySelector('.fx-item[data-i="' + (fns.length - 1) + '"] .fx-expr');
          if(ta) ta.focus();
        };

        function applySample(p){
          var fn;
          if(fns.length < MAX){
            fn = {
              mode: p.mode,
              expr: p.expr,
              expr2: p.expr2 || '',
              r0: p.r0 || '',
              r1: p.r1 || '',
              color: COLORS[fns.length % COLORS.length],
              deriv: false
            };
            fns.push(fn);
          } else {
            fn = fns[fns.length - 1];
            fn.mode = p.mode;
            fn.expr = p.expr;
            fn.expr2 = p.expr2 || '';
            fn.r0 = p.r0 || '';
            fn.r1 = p.r1 || '';
            fn.deriv = false;
          }
          if((p.mode === 'param' || p.mode === 'polar') && view.scale < 60){
            view.scale = 70;
            view.cx = W / 2;
            view.cy = H / 2;
          }
          build(fn);
          syncParams();
          renderList();
          draw();
          EN10.toast('已加入示例：' + p.tag, 'fa-check');
        }

        function openSamples(){
          var old = api.root.querySelector('.fx-pre-layer');
          if(old) old.remove();
          var flat = [], html = '', idx = 0;
          SAMPLES.forEach(function(g){
            html += '<div class="fx-pre-grp">' + esc(g.g) + '</div>';
            g.items.forEach(function(it){
              flat.push(it);
              html += '<button class="fx-pre-item" data-pre="' + (idx++) + '">' +
                '<span class="fx-pre-eq">' + esc(it.eq) + '</span>' +
                '<span class="fx-pre-tag">' + esc(it.tag) + '</span>' +
              '</button>';
            });
          });
          var layer = document.createElement('div');
          layer.className = 'fx-pre-layer';
          layer.innerHTML =
            '<div class="fx-pre-card">' +
              '<div class="fx-pre-head"><b>示例写法</b><span>点一下加到画布</span>' +
                '<button class="s-x" id="fx-pre-x" title="关闭"><i class="fas fa-times"></i></button>' +
              '</div>' +
              '<div class="fx-pre-body">' + html + '</div>' +
            '</div>';
          api.root.appendChild(layer);
          layer.querySelector('#fx-pre-x').onclick = function(){ layer.remove(); };
          layer.addEventListener('click', function(e){
            if(e.target === layer){ layer.remove(); return; }
            var b = e.target.closest('[data-pre]');
            if(!b) return;
            var p = flat[+b.dataset.pre];
            layer.remove();
            if(p) applySample(p);
          });
        }
        api.side.querySelector('#fx-presets').onclick = openSamples;
        api.side.querySelector('#fx-zin').onclick = function(){ view.scale *= 1.3; draw(); };
        api.side.querySelector('#fx-zout').onclick = function(){ view.scale /= 1.3; draw(); };
        api.side.querySelector('#fx-reset').onclick = function(){ view.scale = 40; resize(false); };

        resize(true);
        var drag = null;
        cv.addEventListener('pointerdown', function(e){
          drag = { x:e.clientX, y:e.clientY, cx:view.cx, cy:view.cy };
          cv.setPointerCapture(e.pointerId);
        });
        cv.addEventListener('pointermove', function(e){
          var r = cv.getBoundingClientRect();
          if(drag){
            view.cx = drag.cx + (e.clientX - drag.x);
            view.cy = drag.cy + (e.clientY - drag.y);
            draw();
            return;
          }
          var px = e.clientX - r.left;
          var val = ux(px);
          hover = val;
          var env = envBase();
          env.x = val;
          var lines = fns.map(function(f){
            if(f.err || f.mode !== 'cart' || !f.c) return '';
            var y = fxValue(f.c, env);
            return isFinite(y) ? ('<div style="color:' + f.color + '">y = ' + fmtNum(y) + '</div>') : '';
          }).join('');
          traceEl.innerHTML = '<div style="color:#8B97A2">x = ' + fmtNum(val) + '</div>' + (lines || '<div>此处没有取值</div>');
          draw();
        });
        function end(e){
          if(!drag) return;
          drag = null;
          try{ cv.releasePointerCapture(e.pointerId); }catch(err){}
        }
        cv.addEventListener('pointerup', end);
        cv.addEventListener('pointercancel', end);
        cv.addEventListener('pointerleave', function(){
          hover = null;
          traceEl.innerHTML = '<div>把指针移到画布上查看取值</div>';
          draw();
        });
        cv.addEventListener('wheel', function(e){
          e.preventDefault();
          var old = view.scale;
          var s = Math.max(6, Math.min(400, old * (e.deltaY > 0 ? 1 / 1.1 : 1.1)));
          var r = cv.getBoundingClientRect();
          var mx = e.clientX - r.left, my = e.clientY - r.top;
          view.cx = mx - (mx - view.cx) * (s / old);
          view.cy = my - (my - view.cy) * (s / old);
          view.scale = s;
          draw();
        }, { passive:false });

        /* 双指捏合缩放 */
        var pinch = null;
        cv.addEventListener('touchstart', function(e){
          if(e.touches.length === 2){
            var a = e.touches[0], b = e.touches[1];
            pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), s: view.scale };
            drag = null;
          }
        }, { passive:true });
        cv.addEventListener('touchmove', function(e){
          if(e.touches.length !== 2 || !pinch) return;
          e.preventDefault();
          var a = e.touches[0], b = e.touches[1];
          var d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
          var r = cv.getBoundingClientRect();
          var mx = (a.clientX + b.clientX) / 2 - r.left;
          var my = (a.clientY + b.clientY) / 2 - r.top;
          var target = Math.max(6, Math.min(400, pinch.s * d / (pinch.d || 1)));
          var old = view.scale;
          if(Math.abs(target - old) > 0.01){
            view.cx = mx - (mx - view.cx) * (target / old);
            view.cy = my - (my - view.cy) * (target / old);
            view.scale = target;
            draw();
          }
        }, { passive:false });
        cv.addEventListener('touchend', function(){ pinch = null; });

        S._observe(stage, function(){ resize(true); });
        setTimeout(function(){ resize(true); }, 120);
      }
    });
  };

  /* ===================== 3. 公式编辑 ===================== */
  S.formula = function(){
    var tex = '\\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}';
    var GROUPS = [
      { l:'常用', items:[
        { t:'\\frac{a}{b}', l:'分式', k:'a/b' },
        { t:'\\sqrt{x}', l:'根号', k:'√' },
        { t:'x^{2}', l:'上标', k:'x²' },
        { t:'x_{1}', l:'下标', k:'x₁' },
        { t:'\\le', l:'≤', k:'≤' },
        { t:'\\ge', l:'≥', k:'≥' },
        { t:'\\ne', l:'≠', k:'≠' },
        { t:'\\pm', l:'±', k:'±' },
        { t:'\\times', l:'×', k:'×' },
        { t:'\\div', l:'÷', k:'÷' },
        { t:'\\angle', l:'∠', k:'∠' },
        { t:'\\triangle', l:'△', k:'△' },
        { t:'\\pi', l:'π', k:'π' },
        { t:'\\infty', l:'∞', k:'∞' },
        { t:'\\because', l:'∵', k:'∵' },
        { t:'\\therefore', l:'∴', k:'∴' }
      ]},
      { l:'结构', items:[
        { t:'\\sqrt[n]{x}', l:'n 次根', k:'ⁿ√x' },
        { t:'\\sum_{i=1}^{n}', l:'求和', k:'∑' },
        { t:'\\int_{a}^{b}', l:'积分', k:'∫' },
        { t:'\\lim_{x \\to 0}', l:'极限', k:'lim' },
        { t:'\\begin{cases} a \\\\ b \\end{cases}', l:'分段', k:'{ 分段' },
        { t:'\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}', l:'矩阵', k:'▦' },
        { t:'\\vec{a}', l:'向量', k:'→a' },
        { t:'\\bar{x}', l:'平均', k:'x̄' },
        { t:'\\overline{AB}', l:'线段', k:'AB' },
        { t:'\\alpha \\beta \\gamma', l:'希腊', k:'αβγ' }
      ]}
    ];
    var TPL = [
      { l:'一元二次求根', t:'x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}' },
      { l:'勾股定理', t:'a^2 + b^2 = c^2' },
      { l:'球的体积', t:'V = \\frac{4}{3}\\pi r^3' },
      { l:'导数定义', t:"f'(x) = \\lim_{\\Delta x \\to 0} \\frac{f(x+\\Delta x)-f(x)}{\\Delta x}" },
      { l:'等差数列', t:'S_n = \\frac{n(a_1+a_n)}{2}' },
      { l:'二项式', t:'(a+b)^n = \\sum_{k=0}^{n} \\binom{n}{k} a^{n-k} b^{k}' }
    ];
    var lastSvg = null, lastW = 0, lastH = 0;

    function num(v, dflt){
      var n = parseFloat(v);
      return isFinite(n) && n > 0 ? n : dflt;
    }
    /* MathJax 的宽高常是 ex 单位，换算成 px 才不会缩成一团 */
    function px(v, dflt){
      var m = /^([\d.]+)(ex|em|px)?$/.exec(String(v || '').trim());
      if(!m) return dflt;
      var n = parseFloat(m[1]);
      if(!isFinite(n)) return dflt;
      if(m[2] === 'ex') return n * 8.4;
      if(m[2] === 'em') return n * 16;
      return n;
    }

    S._open({
      title:'公式编辑',
      sub:'直接改字 · 按键插入 · 实时预览',
      icon:'sigma',
      body:
        '<div class="fx-wrap">' +
          '<div class="fx-edit">' +
            '<div class="fx-lbl">公式内容<span>可直接编辑，点下面的键插入结构</span></div>' +
            '<textarea class="area fx-area" id="fx-tex" spellcheck="false" placeholder="例如：x = \\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}"></textarea>' +
            '<div class="fx-tabs" id="fx-tabs"></div>' +
            '<div class="fx-keys" id="fx-pal"></div>' +
          '</div>' +
          '<div class="fx-prev">' +
            '<div class="fx-lbl">实时预览</div>' +
            '<div class="fx-prevbox"><div id="fx-preview"></div></div>' +
            '<div class="fx-err" id="fx-err"></div>' +
          '</div>' +
        '</div>',
      side:
        '<div class="side-block"><div class="side-title">常用公式</div><div class="chips" id="fx-tpl"></div></div>' +
        '<div class="side-block"><div class="side-title">写法提示</div>' +
          '<div class="fx-tip">分式 <b>\\frac{分子}{分母}</b><br>根号 <b>\\sqrt{x}</b><br>' +
          '上标 <b>x^{2}</b>　下标 <b>x_{1}</b><br>中文可在 <b>\\text{…}</b> 里写</div></div>',
      hint:'左栏可像打字一样改公式；不确定写法就先点「常用公式」套模板，再改里面的数字。',
      insert:{ label:'插入白板', get:function(api){
        if(!lastSvg){ EN10.toast('公式还没渲染好，稍等一下', 'fa-exclamation-triangle'); return false; }
        rasterize(lastSvg, lastW, lastH, function(url, ww, hh){
          if(!url){ EN10.toast('公式导出失败，请检查写法', 'fa-exclamation-triangle'); return; }
          EN10.insertImage(url, ww || lastW, hh || lastH, { silent:true });
          EN10.toast('公式已插入白板', 'fa-check');
          api.close();
        });
      }},
      onMount:function(api){
        var ta = api.pane.querySelector('#fx-tex');
        var pv = api.pane.querySelector('#fx-preview');
        var errEl = api.pane.querySelector('#fx-err');
        var pal = api.pane.querySelector('#fx-pal');
        var tabs = api.pane.querySelector('#fx-tabs');
        var tpl = api.side.querySelector('#fx-tpl');
        var gi = 0;

        function render(){
          var t = ta.value.trim();
          if(!t){
            pv.innerHTML = '<span class="fx-empty">在上面输入公式，这里会实时显示</span>';
            errEl.textContent = '';
            lastSvg = null;
            return;
          }
          if(!window.MathJax || !MathJax.tex2svg){
            pv.textContent = t;
            errEl.textContent = '公式引擎还在加载…';
            setTimeout(render, 300);
            return;
          }
          try{
            var node = MathJax.tex2svg(t, { display:true });
            var svg = node.querySelector('svg');
            if(!svg) throw new Error('无法解析');
            /* 去掉隐藏的 MathML 副本，否则个别环境会重复显示一份 */
            var as = node.querySelector('mjx-assistive-mml');
            if(as && as.parentNode) as.parentNode.removeChild(as);

            var naturalW = px(svg.getAttribute('width'), 300);
            var naturalH = px(svg.getAttribute('height'), 60);
            var vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
            var ratio = (vb.length === 4 && vb[2] > 0) ? Math.abs(vb[3] / vb[2]) : naturalH / naturalW;
            var W = Math.max(180, Math.min(860, naturalW * 2.1));
            var H = Math.max(40, W * ratio);

            var out = svg.cloneNode(true);
            out.removeAttribute('style');
            out.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
            out.setAttribute('width', W);
            out.setAttribute('height', H);
            if(!out.getAttribute('viewBox')) out.setAttribute('viewBox', '0 0 ' + naturalW + ' ' + naturalH);
            /* currentColor 在离屏 canvas 里会变黑，先固定成墨色 */
            out.querySelectorAll('[fill="currentColor"]').forEach(function(g){ g.setAttribute('fill', '#16241D'); });
            out.querySelectorAll('[stroke="currentColor"]').forEach(function(g){ g.setAttribute('stroke', '#16241D'); });
            lastSvg = new XMLSerializer().serializeToString(out);
            lastW = W; lastH = H;

            var show = out.cloneNode(true);
            show.setAttribute('width', Math.min(560, W));
            show.setAttribute('height', Math.min(560, W) * ratio);
            pv.innerHTML = '';
            pv.appendChild(show);
            errEl.textContent = '';
          }catch(e){
            lastSvg = null;
            errEl.textContent = '写法有误：检查括号是否成对、反斜杠是否漏写';
            pv.innerHTML = '<span class="fx-empty">暂时显示不出来</span>';
          }
        }

        function insertText(t, selectInner){
          var s0 = ta.selectionStart || 0, e0 = ta.selectionEnd || 0;
          ta.value = ta.value.slice(0, s0) + t + ta.value.slice(e0);
          ta.focus();
          var caret = s0 + t.length;
          if(selectInner){
            var i = t.indexOf('{');
            var j = t.indexOf('}');
            if(i >= 0 && j > i){ ta.selectionStart = s0 + i + 1; ta.selectionEnd = s0 + j; }
            else { ta.selectionStart = ta.selectionEnd = caret; }
          } else {
            ta.selectionStart = ta.selectionEnd = caret;
          }
          render();
        }

        function paintPal(){
          tabs.innerHTML = GROUPS.map(function(g, i){
            return '<button class="fx-tab' + (i === gi ? ' on' : '') + '" data-g="' + i + '">' + g.l + '</button>';
          }).join('');
          pal.innerHTML = GROUPS[gi].items.map(function(p, i){
            return '<button class="fx-key" data-i="' + i + '" title="' + esc(p.t) + '">' +
              '<b>' + esc(p.k || p.t) + '</b><span>' + esc(p.l) + '</span></button>';
          }).join('');
        }
        tabs.addEventListener('click', function(e){
          var b = e.target.closest('.fx-tab'); if(!b) return;
          gi = +b.dataset.g; paintPal();
        });
        pal.addEventListener('click', function(e){
          var b = e.target.closest('.fx-key'); if(!b) return;
          var it = GROUPS[gi].items[+b.dataset.i];
          insertText(it.t, /\{/.test(it.t));
        });

        tpl.innerHTML = TPL.map(function(p, i){ return '<button class="chip" data-t="' + i + '">' + p.l + '</button>'; }).join('');
        tpl.querySelectorAll('.chip').forEach(function(b){
          b.onclick = function(){
            ta.value = TPL[+b.dataset.t].t;
            render();
            ta.focus();
          };
        });

        ta.addEventListener('input', render);
        ta.value = tex;
        paintPal();
        var tries = 0;
        (function wait(){
          if(window.MathJax && MathJax.tex2svg){ render(); return; }
          if(tries++ < 50) setTimeout(wait, 200);
          else { pv.textContent = '公式引擎加载失败'; }
        })();
      }
    });
  };

  /* SVG → PNG（离屏栅格化）：白板里存位图，任何浏览器都不会因 <use>/currentColor 画不出来 */
  function rasterize(svgStr, w, h, cb){
    var img = new Image();
    img.onload = function(){
      try{
        var s = 2, pad = 6;
        var cv = document.createElement('canvas');
        cv.width = Math.max(2, Math.round((w + pad * 2) * s));
        cv.height = Math.max(2, Math.round((h + pad * 2) * s));
        var c = cv.getContext('2d');
        /* 和化学方程式一致：铺一层白底再画，深色白板上也看得清 */
        c.fillStyle = '#ffffff';
        c.fillRect(0, 0, cv.width, cv.height);
        c.drawImage(img, pad * s, pad * s, Math.round(w * s), Math.round(h * s));
        cb(cv.toDataURL('image/png'), w + pad * 2, h + pad * 2);
      }catch(e){ cb(null); }
    };
    img.onerror = function(){ cb(null); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
  }
})();
