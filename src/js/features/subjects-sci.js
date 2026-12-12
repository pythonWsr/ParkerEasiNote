/* ============================================================
   理科工具：化学方程式（自动配平）· 3D 星球（旋转缩放）
   ============================================================ */
(function(){
  var S = window.EN10Subjects;
  var esc = S._esc;

  /* ===================== 1. 化学方程式 ===================== */
  var BANK = [
    { eq:'H2 + O2 -> H2O', note:'氢气在氧气中燃烧，淡蓝色火焰，放热，产物为水。' },
    { eq:'C + O2 -> CO2', note:'木炭在氧气中剧烈燃烧，发白光，放热，生成能使澄清石灰水变浑浊的气体。' },
    { eq:'Fe + O2 -> Fe3O4', note:'铁丝在氧气中燃烧，火星四射，生成黑色固体（集气瓶底需留少量水）。' },
    { eq:'Mg + O2 -> MgO', note:'镁条燃烧，发出耀眼白光，生成白色固体。' },
    { eq:'P + O2 -> P2O5', note:'红磷燃烧产生大量白烟，可用于测定空气中氧气含量。' },
    { eq:'H2O -> H2↑ + O2↑', note:'电解水：正极产生氧气，负极产生氢气，体积比约 1:2。' },
    { eq:'KClO3 -> KCl + O2↑', note:'加热氯酸钾（二氧化锰催化）制氧气。' },
    { eq:'KMnO4 -> K2MnO4 + MnO2 + O2↑', note:'加热高锰酸钾制氧气，试管口略向下倾斜。' },
    { eq:'CaCO3 -> CaO + CO2↑', note:'高温煅烧石灰石，工业制生石灰。' },
    { eq:'CO2 + Ca(OH)2 -> CaCO3↓ + H2O', note:'澄清石灰水变浑浊，用于检验二氧化碳。' },
    { eq:'CO + Fe2O3 -> Fe + CO2', note:'一氧化碳还原氧化铁，红棕色粉末变黑，尾气需处理。' },
    { eq:'Zn + HCl -> ZnCl2 + H2↑', note:'锌与稀盐酸反应，产生气泡，实验室制氢气。' },
    { eq:'NaOH + HCl -> NaCl + H2O', note:'中和反应，放热，酚酞由红变无色。' },
    { eq:'Na2CO3 + HCl -> NaCl + H2O + CO2↑', note:'产生大量气泡，可用于检验碳酸盐。' },
    { eq:'Fe + CuSO4 -> FeSO4 + Cu', note:'铁钉表面析出红色铜，溶液由蓝色变浅绿色。' },
    { eq:'CH4 + O2 -> CO2 + H2O', note:'甲烷（天然气）燃烧，淡蓝色火焰。' },
    { eq:'C2H5OH + O2 -> CO2 + H2O', note:'乙醇燃烧，放出大量热，可作燃料。' },
    { eq:'NH3 + HCl -> NH4Cl', note:'两种气体相遇产生白烟，可用于检验氨气。' },
    { eq:'H2O2 -> H2O + O2↑', note:'过氧化氢在二氧化锰催化下分解制氧气，是实验室常用方法。' },
    { eq:'S + O2 -> SO2', note:'硫在氧气中燃烧，发出明亮的蓝紫色火焰，生成有刺激性气味的气体。' },
    { eq:'Al + O2 -> Al2O3', note:'铝在空气中表面生成致密氧化膜，是铝抗腐蚀的原因。' },
    { eq:'Cu + O2 -> CuO', note:'铜在空气中加热，表面变黑。' },
    { eq:'Fe2O3 + HCl -> FeCl3 + H2O', note:'氧化铁溶于盐酸，溶液呈黄色，工业除锈原理。' },
    { eq:'NaOH + CO2 -> Na2CO3 + H2O', note:'氢氧化钠吸收二氧化碳，需密封保存。' },
    { eq:'CaO + H2O -> Ca(OH)2', note:'生石灰与水反应放出大量热，可作干燥剂。' },
    { eq:'Na2CO3 + Ca(OH)2 -> CaCO3↓ + NaOH', note:'工业制烧碱（苛化法）。' },
    { eq:'BaCl2 + H2SO4 -> BaSO4↓ + HCl', note:'生成不溶于酸的白色沉淀，用于检验硫酸根。' },
    { eq:'AgNO3 + NaCl -> AgCl↓ + NaNO3', note:'生成白色沉淀，用于检验氯离子。' },
    { eq:'Fe + HCl -> FeCl2 + H2↑', note:'铁与稀盐酸反应，溶液变浅绿色。' },
    { eq:'CuO + H2 -> Cu + H2O', note:'氢气还原氧化铜，黑色粉末变红，试管口有水珠。' },
    { eq:'C + CO2 -> CO', note:'高温下二氧化碳被碳还原为一氧化碳。' },
    { eq:'CO + O2 -> CO2', note:'一氧化碳燃烧，发出蓝色火焰。' },
    { eq:'NH4HCO3 -> NH3↑ + H2O + CO2↑', note:'碳酸氢铵受热分解，是氮肥需防潮防晒的原因。' },
    { eq:'Na + H2O -> NaOH + H2↑', note:'钠与水剧烈反应，浮、熔、游、响、红。' },
    { eq:'Na + O2 -> Na2O2', note:'钠在空气中燃烧生成淡黄色过氧化钠。' },
    { eq:'Na2O2 + H2O -> NaOH + O2↑', note:'过氧化钠与水反应，可作供氧剂。' },
    { eq:'Na2O2 + CO2 -> Na2CO3 + O2', note:'过氧化钠用于呼吸面具和潜水艇供氧。' },
    { eq:'Al + NaOH + H2O -> NaAlO2 + H2↑', note:'铝溶于强碱溶液，体现铝的两性。' },
    { eq:'Al + Fe2O3 -> Al2O3 + Fe', note:'铝热反应，放出大量热，可用于焊接钢轨。' },
    { eq:'Fe + Cl2 -> FeCl3', note:'铁在氯气中燃烧，生成棕黄色的烟。' },
    { eq:'FeCl3 + Fe -> FeCl2', note:'三氯化铁溶液可腐蚀铜板制印刷电路。' },
    { eq:'Cu + HNO3 -> Cu(NO3)2 + NO↑ + H2O', note:'铜与稀硝酸反应，生成无色气体，遇空气变红棕色。' },
    { eq:'Cu + H2SO4 -> CuSO4 + SO2↑ + H2O', note:'铜与浓硫酸共热，体现浓硫酸的强氧化性。' },
    { eq:'NH3 + O2 -> NO + H2O', note:'氨的催化氧化，工业制硝酸的第一步。' },
    { eq:'NO + O2 -> NO2', note:'无色一氧化氮遇空气立即变为红棕色二氧化氮。' },
    { eq:'NO2 + H2O -> HNO3 + NO', note:'二氧化氮与水反应，工业制硝酸。' },
    { eq:'SO2 + O2 -> SO3', note:'二氧化硫催化氧化，接触法制硫酸的关键一步。' },
    { eq:'SO2 + H2O -> H2SO3', note:'二氧化硫溶于水生成亚硫酸，溶液显酸性。' },
    { eq:'Cl2 + NaOH -> NaCl + NaClO + H2O', note:'氯气与碱反应，工业制漂白液。' },
    { eq:'Cl2 + H2 -> HCl', note:'氢气在氯气中燃烧，发出苍白色火焰。' },
    { eq:'NaCl + H2O -> NaOH + H2↑ + Cl2↑', note:'电解饱和食盐水（氯碱工业）。' },
    { eq:'CaCO3 + CO2 + H2O -> Ca(HCO3)2', note:'碳酸钙溶于含二氧化碳的水，溶洞形成原理。' },
    { eq:'Na2CO3 + CO2 + H2O -> NaHCO3', note:'侯氏制碱法中的重要反应。' },
    { eq:'NaHCO3 -> Na2CO3 + H2O + CO2↑', note:'碳酸氢钠受热分解，用于焙制糕点。' },
    { eq:'N2 + H2 -> NH3', note:'合成氨，工业固氮的核心反应。' },
    { eq:'Mg + CO2 -> MgO + C', note:'镁在二氧化碳中继续燃烧，生成白色固体和黑色碳粒。' },
    { eq:'Si + NaOH + H2O -> Na2SiO3 + H2↑', note:'硅与强碱反应，体现硅的还原性。' },
    { eq:'SiO2 + NaOH -> Na2SiO3 + H2O', note:'二氧化硅与碱反应，故盛碱试剂瓶用橡胶塞。' },
    { eq:'C6H12O6 + O2 -> CO2 + H2O', note:'葡萄糖氧化，是细胞呼吸与发酵的基础反应。' }
  ];

  function gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while(b){ var t = a % b; a = b; b = t; } return a || 1; }
  function lcm(a, b){ return Math.abs(a * b) / gcd(a, b); }

  var FRAC_LIMIT = 1e15;
  function frac(n, d){
    d = d || 1;
    if(d < 0){ n = -n; d = -d; }
    var g = gcd(Math.abs(n), Math.abs(d)) || 1;
    n = n / g;
    d = d / g;
    if(Math.abs(n) > FRAC_LIMIT || d > FRAC_LIMIT) throw new Error('系数过大，请检查化学式');
    return { n: n, d: d };
  }
  function fSub(a, b){ return frac(a.n * b.d - b.n * a.d, a.d * b.d); }
  function fMul(a, b){ return frac(a.n * b.n, a.d * b.d); }
  function fDiv(a, b){ return frac(a.n * b.d, a.d * b.n); }
  function fIsZero(a){ return a.n === 0; }

  /* 解析化学式 → {元素: 个数}，支持括号与嵌套 */
  function parseFormula(f){
    var i = 0;
    function group(){
      var map = {};
      while(i < f.length){
        var ch = f[i];
        if(ch === '(' || ch === '['){
          i++;
          var sub = group();
          var mult = 1, num = '';
          while(i < f.length && /\d/.test(f[i])) num += f[i++];
          if(num) mult = parseInt(num, 10);
          Object.keys(sub).forEach(function(k){ map[k] = (map[k] || 0) + sub[k] * mult; });
        } else if(ch === ')' || ch === ']'){
          i++;
          return map;
        } else if(/[A-Z]/.test(ch)){
          var el = ch; i++;
          while(i < f.length && /[a-z]/.test(f[i])) el += f[i++];
          var n = 1, d = '';
          while(i < f.length && /\d/.test(f[i])) d += f[i++];
          if(d) n = parseInt(d, 10);
          map[el] = (map[el] || 0) + n;
        } else if(ch === '·' || ch === '.' || ch === '*'){
          // 结晶水：把后面部分当作独立组分相加
          i++;
          var rest = f.slice(i);
          var m2 = parseFormula(rest);
          Object.keys(m2).forEach(function(k){ map[k] = (map[k] || 0) + m2[k]; });
          i = f.length;
          return map;
        } else {
          i++;
        }
      }
      return map;
    }
    return group();
  }

  function splitSide(side){
    return side.split('+').map(function(s){ return s.trim(); }).filter(Boolean);
  }
  /* ↑ 气体 / ↓ 沉淀：允许直接写在化学式后面，配平时先摘掉再算原子数 */
  function takeMark(f){ var m = /([↑↓])\s*$/.exec(f); return m ? m[1] : ''; }
  function stripMark(f){ return f.replace(/[↑↓]\s*$/, ''); }

  function balance(eq){
    var norm = eq.replace(/[=＝]/g, '->').replace(/→|—>|⟶/g, '->');
    var parts = norm.split('->');
    if(parts.length !== 2) throw new Error('请用 -> 或 = 分隔反应物与生成物');
    var leftRaw = splitSide(parts[0]), rightRaw = splitSide(parts[1]);
    var left = leftRaw.map(stripMark), right = rightRaw.map(stripMark);
    if(!left.length || !right.length) throw new Error('方程式不完整');
    var marks = leftRaw.map(takeMark).concat(rightRaw.map(takeMark));
    var species = left.concat(right);
    var coefRe = /^(\d+\/\d+|\d*\.?\d+)/;
    var counts = species.map(function(f){ return parseFormula(f.replace(coefRe, '')); });
    var atoms = {};
    counts.forEach(function(m){ Object.keys(m).forEach(function(k){ atoms[k] = 1; }); });
    var atomList = Object.keys(atoms);
    if(!atomList.length) throw new Error('没有识别到元素，请检查化学式');
    var cols = species.length;
    var M = atomList.map(function(el){
      return counts.map(function(m, i){
        return frac((m[el] || 0) * (i < left.length ? 1 : -1), 1);
      });
    });
    var rows = M.length;
    var pivots = [];
    var r = 0;
    for(var c = 0; c < cols && r < rows; c++){
      var piv = -1;
      for(var i = r; i < rows; i++){ if(!fIsZero(M[i][c])){ piv = i; break; } }
      if(piv < 0) continue;
      var tmp = M[r]; M[r] = M[piv]; M[piv] = tmp;
      var pv = M[r][c];
      for(var j = 0; j < cols; j++) M[r][j] = fDiv(M[r][j], pv);
      for(var i2 = 0; i2 < rows; i2++){
        if(i2 === r) continue;
        var f2 = M[i2][c];
        if(fIsZero(f2)) continue;
        for(var j2 = 0; j2 < cols; j2++) M[i2][j2] = fSub(M[i2][j2], fMul(f2, M[r][j2]));
      }
      pivots.push(c);
      r++;
    }
    var freeCols = [];
    for(var c2 = 0; c2 < cols; c2++){ if(pivots.indexOf(c2) < 0) freeCols.push(c2); }
    if(!freeCols.length) throw new Error('无法配平，请检查方程式是否完整');
    var free = freeCols[0];
    var sol = [];
    for(var s = 0; s < cols; s++) sol.push(frac(0, 1));
    sol[free] = frac(1, 1);
    pivots.forEach(function(pc, ri){
      sol[pc] = frac(-M[ri][free].n, M[ri][free].d);
    });
    var negs = sol.filter(function(v){ return v.n < 0; }).length;
    var poss = sol.filter(function(v){ return v.n > 0; }).length;
    if(negs && poss) throw new Error('配平失败，请检查化学式');
    if(negs) sol = sol.map(function(v){ return frac(-v.n, v.d); });
    if(sol.some(function(v){ return v.n <= 0; })) throw new Error('配平失败：有物质未参与反应');
    var den = 1;
    sol.forEach(function(v){ den = lcm(den, v.d); });
    var ints = sol.map(function(v){ return v.n * (den / v.d); });
    var g = 0;
    ints.forEach(function(v){ g = gcd(g, v); });
    if(!g) throw new Error('配平失败，请检查化学式');
    ints = ints.map(function(v){ return v / g; });
    var maxK = Math.max.apply(null, ints);
    if(maxK > 1000) throw new Error('系数过大，请检查化学式');
    var base = frac(ints[0], 1);
    var fracs = ints.map(function(v){ return fDiv(frac(v, 1), base); });
    var conserved = atomList.every(function(el){
      var sum = 0;
      counts.forEach(function(m, i){ sum += (m[el] || 0) * ints[i] * (i < left.length ? 1 : -1); });
      return sum === 0;
    });
    if(!conserved) throw new Error('配平结果未通过守恒校验，请检查化学式');
    return {
      left: left.map(function(f, i){ return { f:f.replace(coefRe, ''), k:ints[i], m:marks[i] }; }),
      right: right.map(function(f, i){ return { f:f.replace(coefRe, ''), k:ints[left.length + i], m:marks[left.length + i] }; }),
      ints: ints,
      fracs: fracs
    };
  }

  function verifyBalance(res){
    if(!res || !res.left || !res.right) return false;
    var total = res.left.length + res.right.length;
    if(!res.ints || res.ints.length !== total) return false;
    var tally = {};
    var ok = true;
    function side(list, sign){
      list.forEach(function(item){
        if(!item || !item.f){ ok = false; return; }
        var k = Number(item.k);
        if(!isFinite(k) || k <= 0 || Math.round(k) !== k){ ok = false; return; }
        var m = parseFormula(String(item.f).replace(/^\s*(\d+\/\d+|\d*\.?\d+)/, ''));
        var els = Object.keys(m);
        if(!els.length){ ok = false; return; }
        els.forEach(function(el){ tally[el] = (tally[el] || 0) + sign * m[el] * k; });
      });
    }
    side(res.left, 1);
    side(res.right, -1);
    if(!ok) return false;
    return Object.keys(tally).every(function(el){ return tally[el] === 0; });
  }

  /* 化学式 → 带下标与 ↑/↓ 的 HTML */
  function pretty(f, mark){
    var mk = mark || '';
    f = String(f || '');
    if(!mk){
      var mm = /([↑↓])\s*$/.exec(f);
      if(mm){ mk = mm[1]; f = f.slice(0, mm.index); }
    }
    return esc(f).replace(/([A-Za-z\)\]])(\d+)/g, '$1<sub>$2</sub>').replace(/·/g, '·') +
      (mk ? '<span class="chem-mark">' + mk + '</span>' : '');
  }

  S.chem = function(){
    var res = null;

    S._open({
      title:'化学方程式',
      sub:'自动配平 · 现象说明 · 常用方程式库',
      icon:'chem',
      body:
        '<div style="display:flex;flex-direction:column;gap:12px;height:100%">' +
          '<div><label class="lbl">输入方程式（用 -> 或 = 分隔，可不配平）</label>' +
            '<div style="display:flex;gap:8px"><input class="field" id="ch-input" value="Fe + O2 -> Fe3O4" placeholder="如 C2H5OH + O2 -> CO2 + H2O">' +
            '<button class="s-btn primary" id="ch-go" style="flex:0 0 auto">配平</button></div></div>' +
          '<div id="ch-result" style="flex:1;min-height:0;overflow:auto;background:#fff;border-radius:14px;border:1px solid #E6EBF0;padding:18px"></div>' +
        '</div>',
      side:
        '<div class="side-block"><div class="side-title">常用方程式</div><div class="chem-bank" id="ch-bank"></div></div>',
      hint:'支持括号、结晶水与有机物的完整配平；点左侧方程式可一键载入。',
      insert:{ label:'插入方程式', get:function(api){
        if(!res){ EN10.toast('先配平一个方程式', 'fa-exclamation-triangle'); return false; }
        if(!verifyBalance(res)){ EN10.toast('配平结果未通过校验，请重新配平', 'fa-exclamation-triangle'); return false; }
        var text = res.left.map(function(x){ return (x.k > 1 ? x.k : '') + x.f + (x.m || ''); }).join(' + ') + ' → ' +
                   res.right.map(function(x){ return (x.k > 1 ? x.k : '') + x.f + (x.m || ''); }).join(' + ');
        var cv = drawEq(text);
        api.insertCanvas(cv, 1);
      }},
      onMount:function(api){
        var input = api.pane.querySelector('#ch-input');
        var out = api.pane.querySelector('#ch-result');
        var bank = api.side.querySelector('#ch-bank');
        bank.innerHTML = BANK.map(function(b, i){
          return '<button data-i="' + i + '">' + pretty(b.eq.replace(/->/g, '→')) + '</button>';
        }).join('');
        bank.querySelectorAll('button').forEach(function(btn){
          btn.onclick = function(){
            input.value = BANK[+btn.dataset.i].eq;
            bank.querySelectorAll('button').forEach(function(x){ x.classList.toggle('on', x === btn); });
            api.pane.querySelector('#ch-note') && null;
            run(true);
          };
        });
        var ratioMode = 'int';
        function fracHtml(f){
          if(f.d === 1) return String(f.n);
          return '<span class="chem-frac"><i>' + f.n + '</i><i>' + f.d + '</i></span>';
        }
        function renderResult(idx){
          if(!res) return;
          function side(arr, tag){
            return arr.map(function(x, i){
              return '<span class="chem-sp" data-side="' + tag + '" data-i="' + i + '" title="点击切换 ↑ / ↓ 标注">' +
                (x.k > 1 ? '<b>' + x.k + '</b>' : '') + pretty(x.f, x.m) + '</span>';
            }).join(' + ');
          }
          var verified = verifyBalance(res);
          var hasFrac = !!(res.fracs && res.fracs.some(function(f){ return f.d !== 1; }));
          var ratio = (ratioMode === 'frac' && hasFrac)
            ? res.fracs.map(fracHtml).join(' : ')
            : res.ints.join(' : ');
          out.innerHTML =
            '<div class="chem-eq">' + side(res.left, 'l') + ' &nbsp;⟶&nbsp; ' + side(res.right, 'r') + '</div>' +
            (verified
              ? '<div style="text-align:center;font-size:11px;color:#96A1AC;letter-spacing:1px">已配平 · 点化学式可加 ↑ 气体 / ↓ 沉淀</div>'
              : '<div style="text-align:center;font-size:12px;color:#C0392B;font-weight:700;letter-spacing:.5px">未通过守恒校验 · 请检查化学式与输入</div>') +
            (verified && idx > -1 ? '<div class="poem-note" style="margin-top:16px"><b>现象：</b>' + esc(BANK[idx].note) + '</div>' : '') +
            (verified ? '<div class="poem-note" style="margin-top:10px"><b>系数比：</b><span class="chem-ratio">' + ratio + '</span>' +
              (hasFrac ? '<button type="button" class="chem-ratio-btn" id="ch-ratio-btn" title="以第一个物质的系数为 1">' +
                (ratioMode === 'frac' ? '整数比' : '分数比') + '</button>' : '') +
            '</div>' : '');
          var rb = out.querySelector('#ch-ratio-btn');
          if(rb) rb.onclick = function(){
            ratioMode = ratioMode === 'frac' ? 'int' : 'frac';
            renderResult(idx);
          };
          out.querySelectorAll('.chem-sp').forEach(function(el){
            el.onclick = function(){
              var arr = el.getAttribute('data-side') === 'l' ? res.left : res.right;
              var it = arr[+el.getAttribute('data-i')];
              if(!it) return;
              it.m = it.m === '↑' ? '↓' : (it.m === '↓' ? '' : '↑');
              renderResult(idx);
            };
          });
        }
        function run(fromBank){
          var eq = input.value.trim();
          if(!eq){ EN10.toast('先输入方程式', 'fa-pencil'); return; }
          var idx = -1;
          BANK.forEach(function(b, i){ if(b.eq.replace(/\s/g, '') === eq.replace(/\s/g, '')) idx = i; });
          try{
            var next = balance(eq);
            if(!verifyBalance(next)) throw new Error('配平结果未通过守恒校验，请检查化学式');
            res = next;
            renderResult(idx);
          }catch(e){
            res = null;
            out.innerHTML = '<div class="panel-empty" style="height:auto;padding:30px 0;color:#C0392B">' + esc(e.message) + '<br><span style="color:#96A1AC">例：Fe + O2 -> Fe3O4</span></div>';
          }
        }
        api.pane.querySelector('#ch-go').onclick = function(){ run(); };
        input.addEventListener('keydown', function(e){ if(e.key === 'Enter') run(); });
        run();
      }
    });

    function drawEq(text){
      var W = 900, H = 190;
      var cvs = S._canvas(W, H);
      var c = cvs.c;
      c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
      c.strokeStyle = '#E6EBF0'; c.lineWidth = 2; c.strokeRect(1, 1, W - 2, H - 2);
      // 逐段绘制，数字自动变下标
      var x = 46, base = H / 2 + 18;
      c.fillStyle = '#16241D';
      c.font = '600 40px "PingFang SC","Microsoft YaHei",sans-serif';
      c.textBaseline = 'alphabetic';
      for(var i = 0; i < text.length; i++){
        var ch = text[i];
        var isSub = /\d/.test(ch) && i > 0 && /[A-Za-z\)\]]/.test(text[i - 1]);
        var isMark = ch === '↑' || ch === '↓';
        var label = ch === '->' ? '→' : ch;
        if(ch === '-' && text[i + 1] === '>'){ label = '→'; i++; }
        if(isMark){
          /* 与字母同号：气体/沉淀符号是化学式的一部分，缩成小字反而像备注 */
          c.font = '600 40px "PingFang SC","Microsoft YaHei",sans-serif';
          c.fillText(ch, x + 1, base - 26);
          x += c.measureText(ch).width + 2;
        } else if(isSub){
          c.font = '600 24px "PingFang SC",sans-serif';
          c.fillText(ch, x, base + 10);
          x += c.measureText(ch).width + 1;
        } else {
          c.font = '600 40px "PingFang SC","Microsoft YaHei",sans-serif';
          c.fillText(label, x, base);
          x += c.measureText(label).width + 2;
        }
      }
      c.fillStyle = '#C6D0DA'; c.font = '12px "PingFang SC",sans-serif';
      c.fillText('ParkerEasiNote · 化学方程式', 46, H - 18);
      return cvs.cv;
    }
  };

  var PLANETS = [
    { name:'水星', en:'Mercury', type:'类地行星', r:1.2, d:8, color:'#9C8E80', speed:.024, tilt:.03,
      dia:'4,879 km', diaNum:4879, auNum:.39, yrNum:.241,
      mass:'3.30×10²³ kg（0.055 地球）', gravity:'3.7 m/s²', temp:'-173℃ ~ 427℃',
      orbit:'0.39 AU（约 5,790 万 km）', period:'88 天', rotation:'58.6 天', tiltText:'0.03°', moons:'0 颗',
      atmos:'几乎没有大气，只有极稀薄的钠、氦、氢',
      facts:['离太阳最近，也是八颗行星中最小的一颗。','没有大气保温，昼夜温差超过 600℃。','表面布满环形山，外观与月球十分相似。'],
      info:'离太阳最近，无大气，昼夜温差可达 600℃。' },
    { name:'金星', en:'Venus', type:'类地行星', r:1.9, d:11, color:'#E2B96B', speed:.018, tilt:177.4,
      dia:'12,104 km', diaNum:12104, auNum:.72, yrNum:.615,
      mass:'4.87×10²⁴ kg（0.815 地球）', gravity:'8.87 m/s²', temp:'平均 464℃',
      orbit:'0.72 AU（约 1.08 亿 km）', period:'224.7 天', rotation:'243 天（逆向自转）', tiltText:'177.4°', moons:'0 颗',
      atmos:'二氧化碳约 96.5%、氮约 3.5%，浓硫酸云层覆盖全球',
      facts:['浓密的二氧化碳大气造成极强温室效应，表面比水星更热。','自转方向与其他行星相反，一个恒星日比一年还长。','是夜空中除月球外最亮的天体，被称为启明星。'],
      info:'浓密的二氧化碳大气造成强烈温室效应，表面约 460℃。' },
    { name:'地球', en:'Earth', type:'类地行星', r:2.0, d:14.5, color:'#2E7BC4', speed:.015, tilt:23.44,
      dia:'12,756 km', diaNum:12756, auNum:1, yrNum:1,
      mass:'5.97×10²⁴ kg', gravity:'9.81 m/s²', temp:'平均 15℃',
      orbit:'1 AU（约 1.496 亿 km）', period:'365.26 天', rotation:'23 小时 56 分', tiltText:'23.44°', moons:'1 颗（月球）',
      atmos:'氮约 78%、氧约 21%，另有氩、二氧化碳与水汽',
      facts:['71% 的表面被液态水覆盖，是已知唯一存在生命的行星。','自转轴倾角 23.44°，因此产生四季变化。','磁场阻挡太阳风，保护了大气层与地表生命。'],
      info:'目前已知唯一存在生命的行星，71% 表面被水覆盖。' },
    { name:'火星', en:'Mars', type:'类地行星', r:1.6, d:18, color:'#C1572F', speed:.012, tilt:25.19,
      dia:'6,792 km', diaNum:6792, auNum:1.52, yrNum:1.881,
      mass:'6.42×10²³ kg（0.107 地球）', gravity:'3.71 m/s²', temp:'平均 -63℃',
      orbit:'1.52 AU（约 2.28 亿 km）', period:'687 天', rotation:'24 小时 37 分', tiltText:'25.19°', moons:'2 颗（火卫一、火卫二）',
      atmos:'二氧化碳约 95%，大气稀薄，气压不足地球的 1%',
      facts:['红色来自表面富含的氧化铁，也就是铁锈。','拥有太阳系最高的火山奥林匹斯山，高约 22 km。','两极存在由水冰与干冰组成的极冠。'],
      info:'红色来自表面氧化铁；拥有太阳系最高的火山奥林匹斯山。' },
    { name:'木星', en:'Jupiter', type:'气态巨行星', r:4.4, d:26, color:'#D9B48A', speed:.009, tilt:3.13,
      dia:'142,984 km', diaNum:142984, auNum:5.2, yrNum:11.86,
      mass:'1.90×10²⁷ kg（317.8 地球）', gravity:'24.79 m/s²', temp:'平均 -110℃',
      orbit:'5.20 AU（约 7.78 亿 km）', period:'11.86 年', rotation:'9 小时 55 分', tiltText:'3.13°', moons:'95 颗以上',
      atmos:'氢约 90%、氦约 10%，含氨与甲烷',
      facts:['太阳系最大的行星，质量是其余七颗行星总和的 2.5 倍。','大红斑是持续数百年的巨型风暴，直径可容纳整个地球。','四颗伽利略卫星由伽利略在 1610 年发现。'],
      info:'太阳系最大的行星，大红斑是持续数百年的巨型风暴。' },
    { name:'土星', en:'Saturn', type:'气态巨行星', r:3.8, d:33, color:'#E0CE9A', speed:.007, tilt:26.73,
      dia:'120,536 km', diaNum:120536, auNum:9.54, yrNum:29.46,
      mass:'5.68×10²⁶ kg（95.2 地球）', gravity:'10.44 m/s²', temp:'平均 -140℃',
      orbit:'9.54 AU（约 14.3 亿 km）', period:'29.46 年', rotation:'10 小时 42 分', tiltText:'26.73°', moons:'146 颗以上',
      atmos:'氢约 96%、氦约 3%，含少量甲烷',
      facts:['平均密度只有 0.69 g/cm³，比水还小。','主环由冰粒与岩石碎块组成，厚度却不足 1 公里。','环中最大的缝隙卡西尼缝宽约 4,800 km。'],
      info:'壮观的行星环由冰粒与岩石碎块组成，厚度却不足 1 公里。' },
    { name:'天王星', en:'Uranus', type:'冰巨星', r:2.6, d:39, color:'#8FD3D8', speed:.005, tilt:97.77,
      dia:'51,118 km', diaNum:51118, auNum:19.19, yrNum:84.01,
      mass:'8.68×10²⁵ kg（14.5 地球）', gravity:'8.87 m/s²', temp:'平均 -195℃',
      orbit:'19.19 AU（约 28.7 亿 km）', period:'84 年', rotation:'17 小时 14 分（逆向）', tiltText:'97.77°', moons:'28 颗',
      atmos:'氢约 83%、氦约 15%、甲烷约 2%',
      facts:['自转轴几乎躺倒，像滚球一样绕太阳公转。','甲烷吸收红光，因此整体呈现青蓝色。','是第一颗借助望远镜发现的行星，1781 年由赫歇尔发现。'],
      info:'自转轴几乎躺倒，像滚球一样绕太阳公转。' },
    { name:'海王星', en:'Neptune', type:'冰巨星', r:2.5, d:45, color:'#3E6FD1', speed:.004, tilt:28.32,
      dia:'49,528 km', diaNum:49528, auNum:30.07, yrNum:164.8,
      mass:'1.02×10²⁶ kg（17.1 地球）', gravity:'11.15 m/s²', temp:'平均 -200℃',
      orbit:'30.07 AU（约 45 亿 km）', period:'164.8 年', rotation:'16 小时 6 分', tiltText:'28.32°', moons:'16 颗',
      atmos:'氢约 80%、氦约 19%、甲烷约 1%',
      facts:['风速可达 2,100 km/h，是太阳系风暴最猛烈的行星。','先由数学计算预测位置，再于 1846 年被观测证实。','最大的卫星海卫一沿逆行轨道运行。'],
      info:'风速可达 2100 km/h，是太阳系风暴最猛烈的行星。' }
  ];

  var SUN = {
    name:'太阳', en:'Sun', type:'恒星（G2 型主序星）', r:3.2, d:0, color:'#FFD27A', speed:0, tilt:7.25,
    dia:'1,392,000 km', diaNum:1392000, auNum:0, yrNum:0,
    mass:'1.989×10³⁰ kg（33.3 万地球）', gravity:'274 m/s²', temp:'表面 5,500℃ / 核心 1,500 万℃',
    orbit:'太阳系中心', period:'绕银心约 2.3 亿年', rotation:'赤道 25.4 天', tiltText:'7.25°', moons:'8 颗行星',
    atmos:'氢约 73%、氦约 25%，其余为氧、碳、铁等',
    facts:['质量占整个太阳系的 99.86%，靠核心的氢核聚变发光。','光从太阳到地球约需 8 分 20 秒。','核心温度约 1,500 万℃，每秒把约 6 亿吨氢聚变为氦。'],
    info:'太阳系的中心天体，质量占整个太阳系的 99.86%。'
  };

  var SATS = [
    { planet:2, name:'月球', en:'Moon', r:.55, orb:4.6, sp:.55,
      dia:'3,474 km', period:'27.3 天', dist:'距地球约 38.4 万 km', temp:'-173℃ ~ 127℃',
      info:'地球唯一的天然卫星，自转与公转周期相同，因此总以同一面朝向地球。',
      facts:['月球引力引起地球的潮汐。','表面重力约为地球的 1/6。'] },
    { planet:3, name:'火卫一', en:'Phobos', r:.14, orb:3.4, sp:.9,
      dia:'22.2 km', period:'7 小时 39 分', dist:'距火星约 9,378 km', temp:'平均 -40℃',
      info:'太阳系中距离母星最近的卫星，形状不规则，表面布满撞击坑。',
      facts:['轨道每年下降约 1.8 cm，未来可能撞向火星或碎成行星环。','表面有一条宽约 10 km 的巨型沟槽。'] },
    { planet:3, name:'火卫二', en:'Deimos', r:.11, orb:4.2, sp:.7,
      dia:'12.4 km', period:'30 小时 18 分', dist:'距火星约 23,460 km', temp:'平均 -40℃',
      info:'火星两颗卫星中较小的一颗，表面覆盖厚厚的尘土。',
      facts:['从火星上看只像一个明亮的星点。','可能是被火星俘获的小行星。'] },
    { planet:4, name:'木卫一', en:'Io', r:.3, orb:9.6, sp:.6,
      dia:'3,643 km', period:'1.77 天', dist:'距木星约 42.2 万 km', temp:'平均 -163℃',
      info:'太阳系火山活动最剧烈的天体，表面被硫化物染成黄橙色。',
      facts:['拥有 400 多座活火山。','潮汐加热使内部长期保持熔融状态。'] },
    { planet:4, name:'木卫二', en:'Europa', r:.28, orb:11.2, sp:.5,
      dia:'3,122 km', period:'3.55 天', dist:'距木星约 67.1 万 km', temp:'平均 -160℃',
      info:'表面覆盖平滑冰壳，冰壳之下可能存在液态海洋。',
      facts:['是寻找地外生命的重点目标之一。','表面几乎没有撞击坑，说明冰壳在不断更新。'] },
    { planet:4, name:'木卫三', en:'Ganymede', r:.4, orb:12.8, sp:.4,
      dia:'5,268 km', period:'7.15 天', dist:'距木星约 107 万 km', temp:'平均 -163℃',
      info:'太阳系最大的卫星，直径比水星还大，也是唯一拥有自身磁场的卫星。',
      facts:['由伽利略在 1610 年发现。','表面由古老暗区与年轻亮区交错组成。'] },
    { planet:4, name:'木卫四', en:'Callisto', r:.36, orb:14.6, sp:.32,
      dia:'4,821 km', period:'16.7 天', dist:'距木星约 188 万 km', temp:'平均 -139℃',
      info:'太阳系撞击坑最密集的天体之一，表面十分古老。',
      facts:['几乎没有地质活动，记录着早期太阳系的历史。','被认为可能存在地下海洋。'] },
    { planet:5, name:'土卫六', en:'Titan', r:.34, orb:12.5, sp:.42,
      dia:'5,150 km', period:'15.9 天', dist:'距土星约 122 万 km', temp:'平均 -179℃',
      info:'太阳系唯一拥有浓密大气的卫星，大气以氮为主。',
      facts:['表面有液态甲烷与乙烷组成的湖泊和河流。','惠更斯号探测器于 2005 年在此着陆。'] },
    { planet:5, name:'土卫二', en:'Enceladus', r:.16, orb:14.6, sp:.55,
      dia:'504 km', period:'1.37 天', dist:'距土星约 23.8 万 km', temp:'平均 -198℃',
      info:'冰壳下存在全球性海洋，南极不断喷出水汽与冰粒。',
      facts:['喷出的冰粒形成了土星的 E 环。','是太阳系中最有可能存在生命的环境之一。'] },
    { planet:5, name:'土卫五', en:'Rhea', r:.22, orb:16.8, sp:.45,
      dia:'1,527 km', period:'4.52 天', dist:'距土星约 52.7 万 km', temp:'平均 -174℃',
      info:'土星第二大卫星，主要由水冰构成，表面布满撞击坑。',
      facts:['几乎没有大气。','自转与公转同步，总以同一面朝向土星。'] },
    { planet:5, name:'土卫八', en:'Iapetus', r:.2, orb:18.8, sp:.3,
      dia:'1,469 km', period:'79.3 天', dist:'距土星约 356 万 km', temp:'平均 -143℃',
      info:'两个半球明暗差异极大，被称为太空中最大的“阴阳脸”。',
      facts:['赤道处有一道高达 20 km 的山脊。','暗面覆盖含碳尘埃，亮面为洁净水冰。'] },
    { planet:6, name:'天卫三', en:'Titania', r:.22, orb:7, sp:.5,
      dia:'1,578 km', period:'8.71 天', dist:'距天王星约 43.6 万 km', temp:'平均 -203℃',
      info:'天王星最大的卫星，表面有巨大的峡谷与断层。',
      facts:['由赫歇尔在 1787 年发现。','峡谷系统绵延上千公里。'] },
    { planet:6, name:'天卫四', en:'Oberon', r:.2, orb:8.6, sp:.38,
      dia:'1,523 km', period:'13.46 天', dist:'距天王星约 58.4 万 km', temp:'平均 -193℃',
      info:'天王星最外侧的大卫星，表面古老且撞击坑密布。',
      facts:['部分坑底有深色物质。','和天王星一样，可能由冰与岩石混合组成。'] },
    { planet:7, name:'海卫一', en:'Triton', r:.26, orb:6.8, sp:.42,
      dia:'2,707 km', period:'5.88 天（逆行）', dist:'距海王星约 35.5 万 km', temp:'平均 -235℃',
      info:'沿逆行轨道运行，很可能是被海王星俘获的柯伊伯带天体。',
      facts:['表面有活跃的冰火山，喷出氮气。','是太阳系中最冷的大型卫星之一。'] }
  ];

  var ALL = [SUN].concat(PLANETS);

  var CONTINENTS = [
    { c:'#3C7A3F', p:[[-168,66],[-158,58],[-140,60],[-128,52],[-124,40],[-117,32],[-108,24],[-98,18],[-88,16],[-83,9],[-79,8],[-77,20],[-81,26],[-80,32],[-70,42],[-58,47],[-52,50],[-56,58],[-68,66],[-80,70],[-95,73],[-115,72],[-135,70],[-155,71]] },
    { c:'#3A7A38', p:[[-81,7],[-70,11],[-60,10],[-50,2],[-35,-5],[-38,-16],[-42,-23],[-48,-26],[-58,-34],[-63,-42],[-68,-52],[-73,-54],[-75,-46],[-72,-38],[-71,-30],[-70,-20],[-77,-10],[-80,-2]] },
    { c:'#8C7B4A', p:[[-17,15],[0,20],[10,32],[26,32],[35,31],[43,12],[51,11],[42,-2],[40,-15],[33,-28],[20,-35],[12,-18],[9,4],[-8,5],[-16,12]] },
    { c:'#4B7F43', p:[[-10,36],[-2,44],[4,52],[9,58],[20,66],[35,70],[55,72],[80,74],[105,76],[130,72],[150,70],[168,68],[178,64],[168,60],[150,58],[140,54],[135,45],[122,40],[121,32],[112,22],[106,12],[100,3],[97,14],[90,22],[80,8],[73,20],[62,24],[52,30],[45,38],[36,36],[28,41],[18,40],[8,38],[-4,37]] },
    { c:'#7A6A43', p:[[114,-22],[122,-18],[131,-12],[142,-11],[147,-19],[153,-28],[150,-38],[140,-38],[129,-32],[115,-34]] },
    { c:'#E6EEF2', p:[[-45,60],[-25,68],[-20,78],[-30,84],[-52,82],[-58,74],[-55,64]] }
  ];

  var MARIA = [
    { x:.40, y:.28, rx:.085, ry:.05, a:.5 },
    { x:.50, y:.36, rx:.12, ry:.062, a:.55 },
    { x:.60, y:.42, rx:.08, ry:.045, a:.5 },
    { x:.34, y:.45, rx:.06, ry:.04, a:.42 },
    { x:.52, y:.50, rx:.10, ry:.055, a:.5 },
    { x:.63, y:.28, rx:.055, ry:.035, a:.4 }
  ];

  var GAS_BANDS = {
    '木星': [[0,'#8A7A66'],[.07,'#A99578'],[.14,'#C8B18D'],[.22,'#B59A76'],[.30,'#E0CDA8'],[.38,'#C9A97C'],[.46,'#EBD9B6'],[.52,'#D8B98A'],[.58,'#C79E70'],[.66,'#E4D0AC'],[.74,'#B79B78'],[.82,'#CBB08C'],[.90,'#A89274'],[1,'#8A7A66']],
    '土星': [[0,'#C9BB98'],[.1,'#DCCFA9'],[.2,'#E8DBB8'],[.3,'#D9C79C'],[.42,'#F0E4C4'],[.52,'#E3D2AC'],[.62,'#EFE3C2'],[.72,'#DAC8A0'],[.82,'#E6D8B4'],[.92,'#D3C29B'],[1,'#BCAE8B']],
    '天王星': [[0,'#86C9D1'],[.3,'#93D6DB'],[.55,'#88CCD3'],[.8,'#93D6DB'],[1,'#86C9D1']],
    '海王星': [[0,'#325A9E'],[.25,'#3C66B4'],[.5,'#3A63AE'],[.75,'#3D68B8'],[1,'#325A9E']],
    '金星': [[0,'#D8B473'],[.25,'#E8C98C'],[.5,'#F0D9A4'],[.75,'#E6C689'],[1,'#D6B173']]
  };

  var MAT_CACHE = {}, TEX_CACHE = {};

  function cvNew(w, h){
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    return cv;
  }

  function fbmField(w, h, oct, freq){
    var data = new Float32Array(w * h);
    var amp = 1, total = 0, f = freq;
    for(var o = 0; o < oct; o++){
      var gw = Math.max(3, Math.round(f));
      var gh = Math.max(2, Math.round(f / 2));
      var grid = new Float32Array(gw * gh);
      for(var i = 0; i < grid.length; i++) grid[i] = Math.random() * 2 - 1;
      for(var y = 0; y < h; y++){
        var fy = y / h * (gh - 1), y0 = Math.floor(fy), ty = fy - y0, y1 = Math.min(gh - 1, y0 + 1);
        var sy = ty * ty * (3 - 2 * ty);
        for(var x = 0; x < w; x++){
          var fx = x / w * gw, x0 = Math.floor(fx) % gw, tx = fx - Math.floor(fx), x1 = (x0 + 1) % gw;
          var sx = tx * tx * (3 - 2 * tx);
          var a0 = grid[y0 * gw + x0], a1 = grid[y0 * gw + x1];
          var b0 = grid[y1 * gw + x0], b1 = grid[y1 * gw + x1];
          var v = (a0 + (a1 - a0) * sx) * (1 - sy) + (b0 + (b1 - b0) * sx) * sy;
          data[y * w + x] += v * amp;
        }
      }
      total += amp; amp *= .5; f *= 2.15;
    }
    for(var k = 0; k < data.length; k++) data[k] /= total;
    return data;
  }

  function noiseCanvas(w, h, oct, freq, rgb, alpha, edge){
    var field = fbmField(w, h, oct, freq);
    var cv = cvNew(w, h), c = cv.getContext('2d');
    var img = c.createImageData(w, h);
    for(var i = 0; i < field.length; i++){
      var v = field[i] * .5 + .5;
      var a = alpha === undefined ? 1 : alpha;
      if(edge) a *= Math.min(1, Math.max(0, (v - edge) / (1 - edge)));
      img.data[i * 4] = rgb ? rgb[0] : Math.round(v * 255);
      img.data[i * 4 + 1] = rgb ? rgb[1] : Math.round(v * 255);
      img.data[i * 4 + 2] = rgb ? rgb[2] : Math.round(v * 255);
      img.data[i * 4 + 3] = Math.round(a * 255);
    }
    c.putImageData(img, 0, 0);
    return cv;
  }

  function plRow(k, v){
    return '<div class="pl-row"><span>' + k + '</span><b>' + v + '</b></div>';
  }

  function planetOfFocus(i){
    if(i >= 1 && i <= 8) return i - 1;
    if(i >= 10) return SATS[i - 10].planet;
    return -1;
  }

  function satsOf(pi){
    var out = [];
    SATS.forEach(function(s, si){ if(s.planet === pi) out.push({ s:s, si:si }); });
    return out;
  }

  function maxSatOrb(pi){
    var m = 0;
    satsOf(pi).forEach(function(o){ if(o.s.orb > m) m = o.s.orb; });
    return m;
  }

  function satSection(pi){
    var list = satsOf(pi);
    if(!list.length) return '<div class="pl-sec"><span class="pl-sec-t">卫星</span><p class="pl-atmos">这颗行星没有天然卫星。</p></div>';
    return '<div class="pl-sec"><span class="pl-sec-t">主要卫星 ' + list.length + ' 颗（点击查看）</span>' +
      list.map(function(o){
        return '<button class="pl-sat" data-sat="' + (10 + o.si) + '"><b>' + o.s.name +
          '</b><span>' + o.s.dia + ' · ' + o.s.period + '</span></button>';
      }).join('') + '</div>';
  }

  function satCard(s){
    return '<h4>' + s.name + '<em>' + s.en + '</em></h4>' +
      '<div class="pl-sec"><span class="pl-sec-t">基本资料</span>' +
        plRow('所属行星', PLANETS[s.planet].name) + plRow('直径', s.dia) +
        plRow('公转周期', s.period) + plRow('轨道距离', s.dist) + plRow('表面温度', s.temp) + '</div>' +
      '<div class="pl-sec"><span class="pl-sec-t">简介</span><p class="pl-atmos">' + s.info + '</p></div>' +
      '<div class="pl-sec"><span class="pl-sec-t">趣味知识</span><ul class="pl-facts">' +
        s.facts.map(function(f){ return '<li>' + f + '</li>'; }).join('') + '</ul></div>' +
      '<button class="pl-back" data-sat="' + (s.planet + 1) + '">返回' + PLANETS[s.planet].name + '</button>';
  }

  function bodyCard(i){
    if(i === undefined || i === null || i < 0){
      return '<h4>太阳系</h4><p>拖动旋转 · 滚轮或双指缩放 · 点击星球查看资料</p>' +
        '<p class="pl-note">选中行星后才会显示它的卫星，并在资料卡里列出每颗卫星；侧栏可开关轨道、标签、卫星、小行星带与星空。</p>';
    }
    if(i >= 10) return satCard(SATS[i - 10]);
    var b = ALL[i];
    return '<h4>' + b.name + '<em>' + b.en + '</em></h4>' +
      '<div class="pl-sec"><span class="pl-sec-t">物理性质</span>' +
        plRow('类型', b.type) + plRow('直径', b.dia) + plRow('质量', b.mass) +
        plRow('表面重力', b.gravity) + plRow('平均温度', b.temp) + '</div>' +
      '<div class="pl-sec"><span class="pl-sec-t">轨道与自转</span>' +
        plRow('轨道半径', b.orbit) + plRow('公转周期', b.period) +
        plRow('自转周期', b.rotation) + plRow('自转轴倾角', b.tiltText) + plRow('卫星', b.moons) + '</div>' +
      '<div class="pl-sec"><span class="pl-sec-t">大气</span><p class="pl-atmos">' + b.atmos + '</p></div>' +
      '<div class="pl-sec"><span class="pl-sec-t">趣味知识</span><ul class="pl-facts">' +
        b.facts.map(function(f){ return '<li>' + f + '</li>'; }).join('') + '</ul></div>' +
      (i >= 1 && i <= 8 ? satSection(i - 1) : '');
  }

  function chipList(){
    return '<button data-i="-1" class="on">全景</button>' + ALL.map(function(b, i){
      return '<button data-i="' + i + '">' + b.name + '</button>';
    }).join('') + '<button data-i="10">月球</button>';
  }

  function sideList(){
    return ALL.map(function(b, i){ return '<button class="chip" data-i="' + i + '">' + b.name + '</button>'; }).join('') +
      '<button class="chip" data-i="10">月球</button>';
  }

  function planetQuality(){
    var client = /Electron/i.test(navigator.userAgent) || !!window.easinote;
    if(!client) return 'low';
    var q = 'high';
    try{ q = localStorage.getItem('easinote_planet_quality') || 'high'; }catch(e){}
    return (q === 'medium' || q === 'low') ? q : 'high';
  }

  function shade(hex, amt){
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    function f(v){ return Math.max(0, Math.min(255, Math.round(amt > 0 ? v + (255 - v) * amt : v + v * amt))); }
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  }

  function wireToggles(api, view){
    var box = api.side.querySelector('#pl-toggles');
    if(!box) return;
    box.addEventListener('change', function(e){
      var inp = e.target.closest('input');
      if(!inp) return;
      view[inp.dataset.k] = inp.checked;
    });
  }

  function boardPaint(board){
    var cv = board.querySelector('canvas');
    var w = cv.clientWidth, h = cv.clientHeight;
    if(!w || !h) return;
    var d = Math.min(2, window.devicePixelRatio || 1);
    cv.width = w * d; cv.height = h * d;
    var c = cv.getContext('2d');
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, w, h);
    if(board.dataset.kind === 'size') drawSizeBoard(c, w, h);
    else drawLawBoard(c, w, h);
  }

  function openBoard(stage, kind){
    var board = stage.querySelector('.pl-board');
    if(!board){
      board = document.createElement('div');
      board.className = 'pl-board';
      board.innerHTML = '<div class="pl-board-head"><b></b><button type="button">关闭</button></div><canvas></canvas>';
      stage.appendChild(board);
      board.querySelector('button').onclick = function(){
        board.style.display = 'none';
        stage.classList.remove('board-open');
      };
      if(window.ResizeObserver) new ResizeObserver(function(){ boardPaint(board); }).observe(board.querySelector('canvas'));
    }
    board.dataset.kind = kind;
    board.style.display = 'flex';
    stage.classList.add('board-open');
    board.querySelector('b').textContent = kind === 'size'
      ? '行星大小对比（组内按真实直径比例）'
      : '轨道半径与公转周期（双对数坐标）';
    requestAnimationFrame(function(){ boardPaint(board); });
  }

  function drawGroup(c, list, x0, x1, cy, maxR, title){
    var maxDia = Math.max.apply(null, list.map(function(b){ return b.diaNum; }));
    var radii = list.map(function(b){ return maxR * b.diaNum / maxDia; });
    var gap = 14;
    var total = radii.reduce(function(s, r){ return s + r * 2 + gap; }, -gap);
    var avail = x1 - x0;
    var k = total > avail ? avail / total : 1;
    var x = x0 + Math.max(0, (avail - total) / 2);
    c.textAlign = 'left';
    c.font = '700 12px "PingFang SC","Microsoft YaHei",sans-serif';
    c.fillStyle = '#2D8A57';
    c.fillText(title, x0, cy - maxR - 22);
    list.forEach(function(b, i){
      var r = Math.max(1.6, radii[i] * k);
      var cx = x + r;
      var g = c.createRadialGradient(cx - r * .35, cy - r * .35, r * .12, cx, cy, r * 1.05);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(.32, b.color);
      g.addColorStop(1, shade(b.color, -.55));
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = g; c.fill();
      c.textAlign = 'center';
      c.fillStyle = '#1E2C25'; c.font = '600 11.5px "PingFang SC","Microsoft YaHei",sans-serif';
      c.fillText(b.name, cx, cy + r + 17);
      c.fillStyle = '#7C8A94'; c.font = '10.5px "PingFang SC","Microsoft YaHei",sans-serif';
      c.fillText(b.dia.replace(' km', ''), cx, cy + r + 31);
      c.textAlign = 'left';
      x += r * 2 + gap * k;
    });
  }

  function drawSizeBoard(c, w, h){
    c.fillStyle = '#FAFCFD'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1E2C25';
    c.font = '800 14px "PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText('太阳与八颗行星（单位：km）', 22, 28);
    var sunR = Math.min(56, h * .13);
    var sunY = 52 + sunR;
    var sx = 22 + sunR;
    var g = c.createRadialGradient(sx - sunR * .3, sunY - sunR * .3, sunR * .15, sx, sunY, sunR * 1.05);
    g.addColorStop(0, '#FFF1C4'); g.addColorStop(.6, '#F5B93F'); g.addColorStop(1, '#D98B1E');
    c.beginPath(); c.arc(sx, sunY, sunR, 0, Math.PI * 2); c.fillStyle = g; c.fill();
    c.fillStyle = '#1E2C25'; c.font = '700 13px "PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText('太阳', sx + sunR + 20, sunY - 12);
    c.fillStyle = '#5B6B74'; c.font = '12px "PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText('直径 1,392,000 km ≈ 109 个地球 ≈ 9.7 个木星', sx + sunR + 20, sunY + 12);

    var cy = Math.round(h * .62);
    var maxR = Math.min(76, Math.max(30, h * .18));
    drawGroup(c, PLANETS.slice(0, 4), 24, w * .46, cy, maxR, '类地行星');
    drawGroup(c, PLANETS.slice(4), w * .53, w - 24, cy, maxR, '巨行星');
  }

  function drawLawBoard(c, w, h){
    c.fillStyle = '#FAFCFD'; c.fillRect(0, 0, w, h);
    var x0 = 58, x1 = w - 28, y1 = 60, y0 = h - 50;
    function X(au){ return x0 + (Math.log(au) / Math.LN10 + .55) / 2.2 * (x1 - x0); }
    function Y(yr){ return y0 - (Math.log(yr) / Math.LN10 + .75) / 3.1 * (y0 - y1); }

    c.fillStyle = '#1E2C25'; c.font = '800 14px "PingFang SC","Microsoft YaHei",sans-serif';
    c.textAlign = 'left';
    c.fillText('开普勒第三定律：T² = a³', x0, 26);
    c.fillStyle = '#5B6B74'; c.font = '11.5px "PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText('横轴为轨道半径 a（天文单位），纵轴为公转周期 T（年），两轴均取对数', x0, 45);

    c.strokeStyle = '#E4ECF1'; c.lineWidth = 1;
    c.fillStyle = '#8894A0'; c.font = '10.5px "PingFang SC","Microsoft YaHei",sans-serif';
    [.5, 1, 2, 5, 10, 20, 40].forEach(function(v){
      var x = X(v);
      c.beginPath(); c.moveTo(x, y1); c.lineTo(x, y0); c.stroke();
      c.textAlign = 'center'; c.fillText(String(v), x, y0 + 16);
    });
    [.3, 1, 3, 10, 30, 100].forEach(function(v){
      var y = Y(v);
      c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
      c.textAlign = 'right'; c.fillText(String(v), x0 - 8, y + 4);
    });
    c.textAlign = 'left';

    c.save();
    c.beginPath(); c.rect(x0, y1 - 4, x1 - x0, y0 - y1 + 8); c.clip();
    c.beginPath();
    var started = false;
    for(var au = .32; au <= 36; au *= 1.05){
      var px = X(au), py = Y(Math.pow(au, 1.5));
      if(!started){ c.moveTo(px, py); started = true; } else c.lineTo(px, py);
    }
    c.strokeStyle = '#8FB8A0'; c.setLineDash([5, 5]); c.lineWidth = 1.6; c.stroke();
    c.setLineDash([]);
    c.restore();

    c.strokeStyle = '#C9D5DD'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x0, y1 - 6); c.lineTo(x0, y0); c.lineTo(x1, y0); c.stroke();

    PLANETS.forEach(function(b){
      var px = X(b.auNum), py = Y(b.yrNum);
      c.beginPath(); c.arc(px, py, 5.5, 0, Math.PI * 2);
      c.fillStyle = b.color; c.fill();
      c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.6; c.stroke();
      c.fillStyle = '#1E2C25'; c.font = '600 11.5px "PingFang SC","Microsoft YaHei",sans-serif';
      c.fillText(b.name, px + 9, py - 8);
    });

    c.fillStyle = '#5B6B74'; c.font = '11px "PingFang SC","Microsoft YaHei",sans-serif';
    c.textAlign = 'center'; c.fillText('轨道半径 a / AU', (x0 + x1) / 2, h - 14);
    c.save();
    c.translate(16, (y0 + y1) / 2); c.rotate(-Math.PI / 2);
    c.fillText('公转周期 T / 年', 0, 0);
    c.restore();
    c.textAlign = 'left';
  }

  function fallback2D(stage, api){
    var cv = document.createElement('canvas');
    cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
    stage.insertBefore(cv, stage.firstChild);
    var c = cv.getContext('2d');
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = 0, H = 0;
    var rot = { x:.42, y:.6 }, target = { x:.42, y:.6 }, viewRot = { x:.42, y:.6 }, dist = 78, tdist = 78;
    var focus = -1, paused = false, raf = 0;
    var center = { x:0, y:0, z:0 };
    var angles = PLANETS.map(function(){ return Math.random() * Math.PI * 2; });
    var satAng = SATS.map(function(){ return Math.random() * Math.PI * 2; });
    var view = { orbit:true, label:true, moon:true, belt:true, star:true };
    var stars = [], belt = [];
    for(var i = 0; i < 220; i++) stars.push({ x:Math.random(), y:Math.random(), r:Math.random() * 1.4 + .3, a:Math.random() * .6 + .25 });
    for(var bi = 0; bi < 380; bi++){
      belt.push({ a:Math.random() * Math.PI * 2, r:21.2 + Math.random() * 2.4, y:(Math.random() - .5) * .9 });
    }

    function resize(){
      W = stage.clientWidth || 700; H = stage.clientHeight || 520;
      cv.width = W * dpr; cv.height = H * dpr;
    }
    resize();
    if(window.ResizeObserver) new ResizeObserver(resize).observe(stage);

    function project(x, y, z){
      x -= center.x; y -= center.y; z -= center.z;
      var cy = Math.cos(viewRot.y), sy = Math.sin(viewRot.y);
      var x1 = x * cy - z * sy, z1 = x * sy + z * cy;
      var cx = Math.cos(viewRot.x), sx = Math.sin(viewRot.x);
      var y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      var k = Math.min(W, H) / 108 * (78 / dist);
      var f = 620 / (620 + z2);
      return { x:W / 2 + x1 * f * k, y:H / 2 + y1 * f * k, z:z2, f:f * k };
    }

    function planetPos(i){
      return { x:Math.cos(angles[i]) * PLANETS[i].d, y:0, z:Math.sin(angles[i]) * PLANETS[i].d };
    }
    function satPos(si){
      var s = SATS[si], p = planetPos(s.planet);
      return { x:p.x + Math.cos(satAng[si]) * s.orb, y:0, z:p.z + Math.sin(satAng[si]) * s.orb };
    }
    function focusPoint(){
      if(focus >= 10) return satPos(focus - 10);
      if(focus >= 1 && focus <= 8) return planetPos(focus - 1);
      return { x:0, y:0, z:0 };
    }

    function draw(){
      if(!c) return;
      var fp = focusPoint();
      center.x += (fp.x - center.x) * .12;
      center.y += (fp.y - center.y) * .12;
      center.z += (fp.z - center.z) * .12;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      var g = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H) * .7);
      g.addColorStop(0, '#0B1A2A'); g.addColorStop(1, '#03060C');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      if(view.star){
        stars.forEach(function(st){
          c.beginPath(); c.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2);
          c.fillStyle = 'rgba(255,255,255,' + st.a + ')'; c.fill();
        });
      }
      if(view.belt){
        c.fillStyle = 'rgba(186,196,206,.55)';
        belt.forEach(function(a){
          var q = project(Math.cos(a.a) * a.r, a.y, Math.sin(a.a) * a.r);
          c.fillRect(q.x, q.y, 1.8, 1.8);
        });
      }
      if(view.orbit){
        PLANETS.forEach(function(p){
          c.beginPath();
          for(var a = 0; a <= 72; a++){
            var ang = a / 72 * Math.PI * 2;
            var q = project(Math.cos(ang) * p.d, 0, Math.sin(ang) * p.d);
            if(a === 0) c.moveTo(q.x, q.y); else c.lineTo(q.x, q.y);
          }
          c.strokeStyle = 'rgba(111,216,168,.18)'; c.lineWidth = 1; c.stroke();
        });
      }
      var labels = [];
      var sn = project(0, 0, 0);
      var sr = SUN.r * sn.f;
      var sg = c.createRadialGradient(sn.x, sn.y, 2, sn.x, sn.y, sr * 1.9);
      sg.addColorStop(0, 'rgba(255,240,190,1)'); sg.addColorStop(.45, 'rgba(255,205,110,.9)');
      sg.addColorStop(1, 'rgba(255,160,60,0)');
      c.beginPath(); c.arc(sn.x, sn.y, sr * 1.9, 0, Math.PI * 2); c.fillStyle = sg; c.fill();
      c.beginPath(); c.arc(sn.x, sn.y, sr, 0, Math.PI * 2); c.fillStyle = '#FFD27A'; c.fill();
      if(focus === 0){
        c.beginPath(); c.arc(sn.x, sn.y, sr + 6, 0, Math.PI * 2);
        c.strokeStyle = 'rgba(45,195,96,.85)'; c.lineWidth = 2; c.stroke();
      }
      if(view.label) labels.push({ x:sn.x, y:sn.y + sr + 16, t:'太阳', on: focus === 0 });

      var order = PLANETS.map(function(p, i){
        var pos = planetPos(i);
        return { i:i, q:project(pos.x, pos.y, pos.z) };
      }).sort(function(a, b){ return b.q.z - a.q.z; });

      order.forEach(function(o){
        var p = PLANETS[o.i], q = o.q;
        var r = Math.max(2.5, p.r * q.f * 1.05);
        if(p.name === '土星'){
          c.save();
          c.beginPath(); c.ellipse(q.x, q.y, r * 2.1, r * .62, -.32, 0, Math.PI * 2);
          c.strokeStyle = 'rgba(232,217,176,.55)'; c.lineWidth = Math.max(1.4, r * .22); c.stroke();
          c.restore();
        }
        var pg = c.createRadialGradient(q.x - r * .3, q.y - r * .3, r * .12, q.x, q.y, r * 1.2);
        pg.addColorStop(0, '#ffffff');
        pg.addColorStop(.35, p.color);
        pg.addColorStop(1, 'rgba(0,0,0,.85)');
        c.beginPath(); c.arc(q.x, q.y, r, 0, Math.PI * 2); c.fillStyle = pg; c.fill();
        if(view.label) labels.push({ x:q.x, y:q.y + r + 15, t:p.name, on:o.i === focus - 1 });
        if(o.i === focus - 1){
          c.beginPath(); c.arc(q.x, q.y, r + 6, 0, Math.PI * 2);
          c.strokeStyle = 'rgba(45,195,96,.85)'; c.lineWidth = 2; c.stroke();
        }
      });

      var ap = planetOfFocus(focus);
      if(view.moon && ap >= 0){
        satsOf(ap).forEach(function(o){
          var sp = satPos(o.si);
          var sq = project(sp.x, sp.y, sp.z);
          var smr = Math.max(1.8, o.s.r * sq.f * 1.05);
          c.beginPath(); c.arc(sq.x, sq.y, smr, 0, Math.PI * 2); c.fillStyle = '#CFCCC6'; c.fill();
          if(view.label) labels.push({ x:sq.x, y:sq.y + smr + 14, t:o.s.name, on: focus === 10 + o.si });
          if(focus === 10 + o.si){
            c.beginPath(); c.arc(sq.x, sq.y, smr + 6, 0, Math.PI * 2);
            c.strokeStyle = 'rgba(45,195,96,.85)'; c.lineWidth = 2; c.stroke();
          }
        });
      }
      labels.sort(function(a, b){ return (b.on ? 1 : 0) - (a.on ? 1 : 0); });
      var placed = [];
      labels.forEach(function(l){
        var bw = l.t.length * 12 + 10, bh = 16;
        var box = { x:l.x - bw / 2, y:l.y - bh / 2, w:bw, h:bh };
        var hit = placed.some(function(p){
          return !(box.x + box.w < p.x || p.x + p.w < box.x || box.y + box.h < p.y || p.y + p.h < box.y);
        });
        if(hit) return;
        placed.push(box);
        c.fillStyle = l.on ? '#7CE0A8' : 'rgba(255,255,255,.8)';
        c.font = (l.on ? '700 ' : '') + '11px "PingFang SC","Microsoft YaHei",sans-serif';
        c.textAlign = 'center';
        c.fillText(l.t, l.x, l.y);
      });
      c.textAlign = 'left';
    }

    var chips = stage.querySelector('#pl-chips');
    chips.innerHTML = chipList();
    var info = stage.querySelector('#pl-info');
    info.innerHTML = bodyCard(-1);
    var list = api.side.querySelector('#pl-list');
    list.innerHTML = sideList();
    function markActive(){
      chips.querySelectorAll('button').forEach(function(x){ x.classList.toggle('on', +x.dataset.i === focus); });
      list.querySelectorAll('.chip').forEach(function(x){ x.classList.toggle('on', +x.dataset.i === focus); });
    }
    function setFocus(i){
      focus = i;
      if(i < 0) tdist = 78;
      else if(i === 0) tdist = 34;
      else if(i >= 10) tdist = Math.max(8, SATS[i - 10].r * 30);
      else tdist = Math.max(10, PLANETS[i - 1].r * 5, maxSatOrb(i - 1) * 2.2);
      info.innerHTML = bodyCard(i);
      info.scrollTop = 0;
      markActive();
    }
    chips.addEventListener('click', function(e){
      var b = e.target.closest('button'); if(!b) return; setFocus(+b.dataset.i);
    });
    list.addEventListener('click', function(e){
      var b = e.target.closest('button'); if(!b) return; setFocus(+b.dataset.i);
    });
    info.addEventListener('click', function(e){
      var b = e.target.closest('button[data-sat]'); if(!b) return;
      setFocus(+b.dataset.sat);
    });
    api.side.querySelector('#pl-reset').onclick = function(){ setFocus(-1); target = { x:.42, y:.6 }; };
    var pauseBtn = api.side.querySelector('#pl-pause');
    pauseBtn.onclick = function(){
      paused = !paused;
      pauseBtn.textContent = paused ? '继续公转' : '暂停公转';
      pauseBtn.classList.toggle('on', paused);
    };
    wireToggles(api, view);
    var cmpSize = api.side.querySelector('#pl-cmp-size');
    if(cmpSize) cmpSize.onclick = function(){ openBoard(stage, 'size'); };
    var cmpLaw = api.side.querySelector('#pl-cmp-law');
    if(cmpLaw) cmpLaw.onclick = function(){ openBoard(stage, 'law'); };

    var drag = null;
    cv.style.cursor = 'grab';
    cv.addEventListener('pointerdown', function(e){
      cv.setPointerCapture(e.pointerId);
      drag = { x:e.clientX, y:e.clientY, rx:target.x, ry:target.y };
      cv.style.cursor = 'grabbing';
    });
    cv.addEventListener('pointermove', function(e){
      if(!drag) return;
      target.y = drag.ry - (e.clientX - drag.x) * .006;
      target.x = Math.max(-1.3, Math.min(1.3, drag.rx + (e.clientY - drag.y) * .005));
    });
    function pick2D(cx, cy){
      var rect = cv.getBoundingClientRect();
      if(!rect.width || !rect.height) return;
      var x = (cx - rect.left) * (W / rect.width);
      var y = (cy - rect.top) * (H / rect.height);
      var best = -2, bestD = 1e9, bestName = '';
      function test(pos, rad, idx, name){
        var q = project(pos.x, pos.y, pos.z);
        var rr = Math.max(8, rad * q.f * 1.05);
        var d = Math.hypot(x - q.x, y - q.y);
        if(d <= rr + 10 && d < bestD){ bestD = d; best = idx; bestName = name; }
      }
      test({ x:0, y:0, z:0 }, SUN.r, 0, '太阳');
      PLANETS.forEach(function(p, i){ test(planetPos(i), p.r, i + 1, p.name); });
      var ap = planetOfFocus(focus);
      if(view.moon && ap >= 0){
        satsOf(ap).forEach(function(o){ test(satPos(o.si), o.s.r, 10 + o.si, o.s.name); });
      }
      if(best >= 0){
        setFocus(best);
        EN10.toast('已选中 ' + bestName, 'fa-globe');
      }
    }
    function up(e){
      var d0 = drag;
      drag = null;
      cv.style.cursor = 'grab';
      try{ cv.releasePointerCapture(e.pointerId); }catch(err){}
      if(d0 && Math.hypot(e.clientX - d0.x, e.clientY - d0.y) < 14) pick2D(e.clientX, e.clientY);
    }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', function(e){
      e.preventDefault();
      tdist = Math.max(8, Math.min(180, tdist * (e.deltaY > 0 ? 1.1 : 1 / 1.1)));
    }, { passive:false });

    var last = performance.now();
    (function loop(now){
      raf = requestAnimationFrame(loop);
      var dt = Math.min(64, now - last) / 16.67; last = now;
      rot.x += (target.x - rot.x) * .14;
      rot.y += (target.y - rot.y) * .14;
      viewRot.x = rot.x; viewRot.y = rot.y;
      dist += (tdist - dist) * .1;
      if(!paused){
        angles = angles.map(function(a, i){ return a + PLANETS[i].speed * dt * .35; });
        satAng = satAng.map(function(a, i){ return a + SATS[i].sp * dt * .012; });
      }
      draw();
    })(performance.now());

    window.EN10Subjects._planetShot = function(){ draw(); return cv; };
    window.EN10Subjects._planetStop = function(){ if(raf) cancelAnimationFrame(raf); raf = 0; };
  }

  S.planet = function(){
    var renderer, scene, camera, raf = 0, bodies = [], sun, stars;
    var rot = { x:.35, y:.6 }, targetRot = { x:.35, y:.6 }, dist = 100, targetDist = 100;
    var focus = -1, focusAt = 0;
    var viewTarget = null, goalVec = null;
    var paused = false;

    S._open({
      title:'3D 星球',
      sub:'太阳系模型 · 拖动旋转 · 滚轮缩放',
      icon:'planet',
      body:'<div class="planet-stage" id="pl-stage"><div class="planet-chip" id="pl-chips"></div>' +
        '<div class="planet-labels" id="pl-labels"></div>' +
        '<div class="planet-info" id="pl-info">' + bodyCard(-1) + '</div>' +
        '<div class="planet-hud"><span>拖动 = 旋转　滚轮/双指 = 缩放　单击 = 选中天体</span><span>星球大小为示意比例，资料与对比图中的数据为真实值</span></div></div>',
      side:
        '<div class="side-block"><div class="side-title">天体</div><div class="chips" id="pl-list"></div></div>' +
        '<div class="side-block"><div class="side-title">显示</div><div class="pl-toggles" id="pl-toggles">' +
          '<label><input type="checkbox" data-k="orbit" checked><span>轨道</span></label>' +
          '<label><input type="checkbox" data-k="label" checked><span>名称标签</span></label>' +
          '<label><input type="checkbox" data-k="moon" checked><span>卫星</span></label>' +
          '<label><input type="checkbox" data-k="belt" checked><span>小行星带</span></label>' +
          '<label><input type="checkbox" data-k="star" checked><span>星空</span></label>' +
          '<label><input type="checkbox" data-k="grid"><span>经纬网</span></label>' +
          '<label><input type="checkbox" data-k="axis"><span>自转轴</span></label>' +
        '</div></div>' +
        '<div class="side-block"><div class="side-title">视觉风格</div><div class="chips" id="pl-style">' +
          '<button class="chip on" data-s="real">写实</button>' +
          '<button class="chip" data-s="teach">教学</button></div></div>' +
        '<div class="side-block"><div class="side-title">教学对比</div><div class="chips">' +
          '<button class="chip" id="pl-cmp-size">行星大小对比</button>' +
          '<button class="chip" id="pl-cmp-law">距离与公转周期</button></div></div>' +
        '<div class="side-block"><div class="side-title">视角</div><div class="chips">' +
          '<button class="chip" id="pl-reset">复位</button><button class="chip" id="pl-pause">暂停公转</button></div></div>' +
        '<div class="side-block" style="font-size:11.5px;line-height:1.8;color:#8B97A2">提示：选中行星后滚轮可继续拉近观察表面细节；课堂演示时建议全屏投影。</div>',
      hint:'「插入白板」会把当前视角截图贴到板书，方便讲完再回看。',
      insert:{ label:'截图插入', get:function(api){
        var shot = EN10Subjects._planetShot;
        if(!shot){ EN10.toast('3D 场景还没准备好', 'fa-exclamation-triangle'); return false; }
        var cv = shot();
        if(!cv){ EN10.toast('画面还没准备好', 'fa-exclamation-triangle'); return false; }
        api.insertCanvas(cv, 1);
      }},
      onMount:function(api){
        var stage = api.pane.querySelector('#pl-stage');
        if(!window.THREE){
          stage.innerHTML = '<div class="panel-empty" style="color:#fff">3D 引擎未加载</div>';
          return;
        }
        var W = stage.clientWidth || 700, H = stage.clientHeight || 520;
        var stageW = W, stageH = H;
        var QUALITY = planetQuality();
        var HIGH = QUALITY === 'high';
        var MED = QUALITY === 'medium';
        var RES = HIGH ? 1024 : 512;

        try{
          renderer = new THREE.WebGLRenderer({ antialias:true, preserveDrawingBuffer:true, alpha:true });
        }catch(err){
          renderer = null;
        }
        if(!renderer){
          return fallback2D(stage, api);
        }
        renderer.setPixelRatio(Math.min(HIGH ? 2 : 1.5, window.devicePixelRatio || 1));
        renderer.setSize(W, H);
        if(THREE.sRGBEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        EN10Subjects._planetShot = function(){
          try{ drawFrame(); }catch(e){}
          return renderer.domElement;
        };
        stage.insertBefore(renderer.domElement, stage.firstChild);

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(45, W / H, .1, 1100);
        camera.position.set(0, 26, dist);
        viewTarget = new THREE.Vector3(0, 0, 0);
        goalVec = new THREE.Vector3(0, 0, 0);

        if(HIGH || MED){
          try{
            var envScene = new THREE.Scene();
            envScene.add(new THREE.Mesh(
              new THREE.SphereGeometry(90, 24, 16),
              new THREE.MeshBasicMaterial({ color:0x0A1424, side:THREE.BackSide })
            ));
            var pmrem = new THREE.PMREMGenerator(renderer);
            var envRT = pmrem.fromScene(envScene, .05);
            scene.environment = envRT.texture;
            pmrem.dispose();
          }catch(e){}
        }

        var ambient = new THREE.AmbientLight(0xffffff, HIGH ? .2 : .24);
        scene.add(ambient);
        var sunLight = new THREE.PointLight(0xfff1cf, HIGH ? 1.1 : .82, 0, 0);
        scene.add(sunLight);
        var fillLight = new THREE.PointLight(0xbcd4ff, .22, 0, 0);
        scene.add(fillLight);

        var sg = new THREE.BufferGeometry();
        var pos = [], starCol = [], phase = [], starScale = [];
        for(var i = 0; i < 1800; i++){
          var rr = 300 + Math.random() * 500;
          var th = Math.random() * Math.PI * 2;
          var ph = Math.acos(Math.random() * 2 - 1);
          pos.push(rr * Math.sin(ph) * Math.cos(th), rr * Math.cos(ph), rr * Math.sin(ph) * Math.sin(th));
          var tint = Math.random();
          var c0 = new THREE.Color().setHSL(tint > .72 ? .09 : .58, tint > .72 ? .5 : .4, .78);
          starCol.push(c0.r, c0.g, c0.b);
          phase.push(Math.random() * Math.PI * 2);
          starScale.push(.55 + Math.random() * 1.7);
        }
        sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        sg.setAttribute('color', new THREE.Float32BufferAttribute(starCol, 3));
        var starMat = null;
        if(HIGH || MED){
          sg.setAttribute('phase', new THREE.Float32BufferAttribute(phase, 1));
          sg.setAttribute('scale', new THREE.Float32BufferAttribute(starScale, 1));
          starMat = new THREE.ShaderMaterial({
            uniforms:{ uTime:{ value:0 }, uSize:{ value:HIGH ? 2.4 : 2 } },
            vertexShader:[
              'attribute float phase;',
              'attribute float scale;',
              'uniform float uTime;',
              'uniform float uSize;',
              'varying float vA;',
              'varying vec3 vC;',
              'void main(){',
              '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
              '  gl_Position = projectionMatrix * mv;',
              '  vA = 0.5 + 0.5 * sin(uTime * 1.5 + phase);',
              '  vC = color;',
              '  gl_PointSize = uSize * scale;',
              '}'
            ].join('\n'),
            fragmentShader:[
              'varying float vA;',
              'varying vec3 vC;',
              'void main(){',
              '  vec2 d = gl_PointCoord - vec2(0.5);',
              '  float r = length(d);',
              '  if(r > 0.5) discard;',
              '  float a = smoothstep(0.5, 0.0, r) * (0.35 + 0.65 * vA);',
              '  gl_FragColor = vec4(vC, a);',
              '}'
            ].join('\n'),
            transparent:true,
            depthWrite:false,
            blending:THREE.AdditiveBlending,
            vertexColors:true
          });
          stars = new THREE.Points(sg, starMat);
        } else {
          stars = new THREE.Points(sg, new THREE.PointsMaterial({
            size:1.6, sizeAttenuation:true, opacity:.85, transparent:true, vertexColors:true
          }));
        }
        scene.add(stars);

        var milky = null;
        if(HIGH || MED){
          var mwTex = cacheTex('milky|' + QUALITY, function(){
            var cv = cvOf(1024, 512), c = cv.getContext('2d');
            c.fillStyle = '#000000'; c.fillRect(0, 0, 1024, 512);
            var g = c.createLinearGradient(0, 512 * .16, 0, 512 * .84);
            g.addColorStop(0, 'rgba(0,0,0,0)');
            g.addColorStop(.5, 'rgba(118,148,190,.55)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = g; c.fillRect(0, 0, 1024, 512);
            c.globalAlpha = .75;
            c.drawImage(noiseCanvas(256, 128, 5, 6, [188, 200, 232], .55, .32), 0, 0, 1024, 512);
            c.globalAlpha = 1;
            return makeTex(cv, true);
          });
          milky = new THREE.Mesh(
            new THREE.SphereGeometry(900, 32, 24),
            new THREE.MeshBasicMaterial({
              map:mwTex, side:THREE.BackSide, transparent:true, opacity:.17,
              blending:THREE.AdditiveBlending, depthWrite:false, toneMapped:false
            })
          );
          milky.rotation.set(.95, 0, .42);
          scene.add(milky);
        }

        function cvOf(w, h){
          var cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          return cv;
        }
        function makeTex(cv, srgb){
          var t = new THREE.CanvasTexture(cv);
          t.anisotropy = 4;
          if(srgb && THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
          return t;
        }
        function fillBands(c, w, h, colors){
          var n = colors.length;
          for(var i = 0; i < n; i++){
            c.fillStyle = colors[i];
            c.fillRect(0, Math.floor(h * i / n) - 1, w, Math.ceil(h / n) + 2);
          }
          for(var k = 0; k < 70; k++){
            var y = Math.random() * h, hh = 2 + Math.random() * 12;
            c.fillStyle = 'rgba(255,255,255,' + (Math.random() * .07 + .015) + ')';
            c.fillRect(0, y, w, hh);
            c.fillStyle = 'rgba(0,0,0,' + (Math.random() * .05 + .012) + ')';
            c.fillRect(0, y + hh, w, hh * .7);
          }
        }
        function fillBandsGray(c, w, h, amp){
          for(var k = 0; k < 46; k++){
            var y = Math.random() * h, hh = 3 + Math.random() * 14;
            var v = Math.round(128 + (Math.random() * 2 - 1) * amp * 128);
            c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
            c.fillRect(0, y, w, hh);
          }
        }
        function fillCraters(c, w, h, n){
          for(var i = 0; i < n; i++){
            var x = Math.random() * w, y = Math.random() * h, r = 2 + Math.random() * 11;
            c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
            c.fillStyle = 'rgba(0,0,0,.16)'; c.fill();
            c.beginPath(); c.arc(x - r * .22, y - r * .22, r * .78, 0, Math.PI * 2);
            c.fillStyle = 'rgba(255,255,255,.12)'; c.fill();
          }
        }
        function fillCraterHeight(c, w, h, n, base){
          c.fillStyle = 'rgb(' + base + ',' + base + ',' + base + ')';
          c.fillRect(0, 0, w, h);
          for(var i = 0; i < n; i++){
            var x = Math.random() * w, y = Math.random() * h, r = 3 + Math.random() * 13;
            var g = c.createRadialGradient(x, y, r * .1, x, y, r);
            g.addColorStop(0, 'rgba(40,40,40,.85)');
            g.addColorStop(.72, 'rgba(60,60,60,.55)');
            g.addColorStop(.88, 'rgba(230,230,230,.75)');
            g.addColorStop(1, 'rgba(128,128,128,0)');
            c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = g; c.fill();
          }
        }
        function fillPoles(c, w, h, size){
          var g1 = c.createLinearGradient(0, 0, 0, h * size);
          g1.addColorStop(0, 'rgba(255,255,255,.92)');
          g1.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = g1; c.fillRect(0, 0, w, h * size);
          var g2 = c.createLinearGradient(0, h, 0, h - h * size);
          g2.addColorStop(0, 'rgba(255,255,255,.92)');
          g2.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = g2; c.fillRect(0, h - h * size, w, h * size);
        }
        function lonToX(lon, w){ return (lon + 180) / 360 * w; }
        function latToY(lat, h){ return (90 - lat) / 180 * h; }
        function smoothPoly(c, pts, w, h){
          var P = pts.map(function(pt){ return [lonToX(pt[0], w), latToY(pt[1], h)]; });
          var n = P.length;
          var mx = (P[n - 1][0] + P[0][0]) / 2, my = (P[n - 1][1] + P[0][1]) / 2;
          c.moveTo(mx, my);
          for(var i = 0; i < n; i++){
            var cur = P[i], nxt = P[(i + 1) % n];
            c.quadraticCurveTo(cur[0], cur[1], (cur[0] + nxt[0]) / 2, (cur[1] + nxt[1]) / 2);
          }
          c.closePath();
        }
        function landPath(c, w, h){
          c.beginPath();
          CONTINENTS.forEach(function(ct){ smoothPoly(c, ct.p, w, h); });
          c.rect(0, h * .935, w, h * .065);
        }
        function addNoise(c, w, h, alpha, oct, freq, rgb, edge){
          c.save();
          c.globalAlpha = alpha;
          c.drawImage(noiseCanvas(256, 128, oct, freq, rgb, 1, edge), 0, 0, w, h);
          c.restore();
        }
        function normalFromHeight(cv, strength){
          var w = cv.width, h = cv.height;
          var src = cv.getContext('2d').getImageData(0, 0, w, h).data;
          var out = new Uint8Array(w * h * 4);
          function lum(x, y){
            x = (x + w) % w;
            y = y < 0 ? 0 : (y >= h ? h - 1 : y);
            var i = (y * w + x) * 4;
            return (src[i] * .299 + src[i + 1] * .587 + src[i + 2] * .114) / 255;
          }
          for(var y = 0; y < h; y++){
            for(var x = 0; x < w; x++){
              var dx = (lum(x + 1, y) - lum(x - 1, y)) * strength;
              var dy = (lum(x, y + 1) - lum(x, y - 1)) * strength;
              var nx = -dx, ny = -dy, nz = 1;
              var len = Math.sqrt(nx * nx + ny * ny + nz * nz);
              var i2 = (y * w + x) * 4;
              out[i2] = (nx / len * .5 + .5) * 255;
              out[i2 + 1] = (ny / len * .5 + .5) * 255;
              out[i2 + 2] = (nz / len * .5 + .5) * 255;
              out[i2 + 3] = 255;
            }
          }
          var t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.ClampToEdgeWrapping;
          t.needsUpdate = true;
          return t;
        }
        function earthCanvases(w, h){
          var A = cvOf(w, h), G = cvOf(w, h), R = cvOf(w, h), E = cvOf(w, h);
          var a = A.getContext('2d'), g = G.getContext('2d'), r = R.getContext('2d'), e = E.getContext('2d');
          a.fillStyle = '#0B3A6B'; a.fillRect(0, 0, w, h);
          addNoise(a, w, h, .55, 5, 4, [14, 58, 104]);
          g.fillStyle = '#262626'; g.fillRect(0, 0, w, h);
          r.fillStyle = '#848484'; r.fillRect(0, 0, w, h);
          e.fillStyle = '#000000'; e.fillRect(0, 0, w, h);

          var L = cvOf(w, h), lc = L.getContext('2d');
          CONTINENTS.forEach(function(ct){
            lc.beginPath();
            smoothPoly(lc, ct.p, w, h);
            lc.fillStyle = ct.c;
            lc.fill();
          });
          lc.fillStyle = 'rgba(228,238,244,.95)';
          lc.fillRect(0, h * .93, w, h * .07);
          lc.save();
          lc.globalCompositeOperation = 'source-atop';
          lc.fillStyle = 'rgba(198,170,104,.8)';
          lc.fillRect(lonToX(-16, w), latToY(33, h), lonToX(36, w) - lonToX(-16, w), latToY(14, h) - latToY(33, h));
          lc.fillStyle = 'rgba(206,178,116,.7)';
          lc.fillRect(lonToX(34, w), latToY(30, h), lonToX(60, w) - lonToX(34, w), latToY(12, h) - latToY(30, h));
          lc.fillStyle = 'rgba(196,156,100,.75)';
          lc.fillRect(lonToX(118, w), latToY(-20, h), lonToX(146, w) - lonToX(118, w), latToY(-32, h) - latToY(-20, h));
          lc.fillStyle = 'rgba(190,170,124,.6)';
          lc.fillRect(lonToX(74, w), latToY(48, h), lonToX(110, w) - lonToX(74, w), latToY(34, h) - latToY(48, h));
          lc.fillStyle = 'rgba(196,166,110,.5)';
          lc.fillRect(lonToX(-118, w), latToY(38, h), lonToX(-100, w) - lonToX(-118, w), latToY(27, h) - latToY(38, h));
          addNoise(lc, w, h, .5, 5, 8, [64, 92, 48]);
          lc.restore();
          a.drawImage(L, 0, 0);

          var mask = cvOf(w, h), mc = mask.getContext('2d');
          mc.drawImage(L, 0, 0);
          mc.globalCompositeOperation = 'source-in';
          mc.fillStyle = '#D6D6D6';
          mc.fillRect(0, 0, w, h);
          g.drawImage(mask, 0, 0);
          r.drawImage(mask, 0, 0);

          fillPoles(a, w, h, .085);
          fillPoles(g, w, h, .085);
          fillPoles(r, w, h, .085);

          e.save();
          landPath(e, w, h);
          e.clip();
          var hubs = [[.27,.38],[.49,.34],[.58,.40],[.70,.36],[.79,.42],[.52,.60],[.64,.64],[.30,.60],[.83,.30]];
          hubs.forEach(function(cl){
            for(var k = 0; k < 22; k++){
              var x = w * (cl[0] + (Math.random() - .5) * .06);
              var y = h * (cl[1] + (Math.random() - .5) * .05);
              e.beginPath();
              e.arc(x, y, (w / 1024) * (1.2 + Math.random() * 2.4), 0, Math.PI * 2);
              e.fillStyle = 'rgba(255,' + (200 + Math.floor(Math.random() * 40)) + ',150,' + (.22 + Math.random() * .4) + ')';
              e.fill();
            }
          });
          e.restore();
          return { A:A, G:G, R:R, E:E };
        }
        function moonCanvases(w, h){
          var A = cvOf(w, h), G = cvOf(w, h), R = cvOf(w, h);
          var a = A.getContext('2d'), g = G.getContext('2d'), r = R.getContext('2d');
          a.fillStyle = '#C3C0B9'; a.fillRect(0, 0, w, h);
          addNoise(a, w, h, .5, 5, 6, [148, 144, 136]);
          MARIA.forEach(function(m){
            var x = m.x * w, y = m.y * h, rx = m.rx * w, ry = m.ry * h;
            var grad = a.createRadialGradient(x, y, Math.min(rx, ry) * .15, x, y, Math.max(rx, ry));
            grad.addColorStop(0, 'rgba(92,90,86,' + m.a + ')');
            grad.addColorStop(.7, 'rgba(102,100,96,' + (m.a * .85) + ')');
            grad.addColorStop(1, 'rgba(120,118,112,0)');
            a.beginPath(); a.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); a.fillStyle = grad; a.fill();
          });
          fillCraters(a, w, h, 130);
          fillCraterHeight(g, w, h, 140, 128);
          r.fillStyle = '#DCDCDC'; r.fillRect(0, 0, w, h);
          return { A:A, G:G, R:R };
        }
        function marsCanvases(w, h){
          var A = cvOf(w, h), G = cvOf(w, h), R = cvOf(w, h);
          var a = A.getContext('2d'), g = G.getContext('2d'), r = R.getContext('2d');
          a.fillStyle = '#B1552C'; a.fillRect(0, 0, w, h);
          addNoise(a, w, h, .55, 5, 7, [178, 94, 54]);
          g.fillStyle = '#8A8A8A'; g.fillRect(0, 0, w, h);
          r.fillStyle = '#D2D2D2'; r.fillRect(0, 0, w, h);
          [[.63,.40,.18,.14],[.30,.52,.14,.12],[.78,.62,.10,.08],[.48,.30,.09,.07],[.20,.30,.08,.06]].forEach(function(d){
            var x = d[0] * w, y = d[1] * h, rx = d[2] * w, ry = d[3] * h;
            var grad = a.createRadialGradient(x, y, 1, x, y, Math.max(rx, ry));
            grad.addColorStop(0, 'rgba(120,58,34,.9)');
            grad.addColorStop(.75, 'rgba(128,64,38,.6)');
            grad.addColorStop(1, 'rgba(150,80,46,0)');
            a.beginPath(); a.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); a.fillStyle = grad; a.fill();
            g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(120,120,120,.45)'; g.fill();
          });
          fillCraters(a, w, h, 90);
          fillCraterHeight(g, w, h, 90, 128);
          fillPoles(a, w, h, .07);
          fillPoles(g, w, h, .07);
          return { A:A, G:G, R:R };
        }
        function mercuryCanvases(w, h){
          var A = cvOf(w, h), G = cvOf(w, h), R = cvOf(w, h);
          var a = A.getContext('2d'), g = G.getContext('2d'), r = R.getContext('2d');
          a.fillStyle = '#9C9287'; a.fillRect(0, 0, w, h);
          addNoise(a, w, h, .5, 5, 7, [150, 142, 132]);
          fillCraters(a, w, h, 140);
          fillCraterHeight(g, w, h, 150, 128);
          r.fillStyle = '#DCDCDC'; r.fillRect(0, 0, w, h);
          return { A:A, G:G, R:R };
        }
        function gasCanvases(name, w, h){
          var A = cvOf(w, h), G = cvOf(w, h), R = cvOf(w, h);
          var a = A.getContext('2d'), g = G.getContext('2d'), r = R.getContext('2d');
          var bands = GAS_BANDS[name] || [[0, '#888888'], [1, '#999999']];
          var grad = a.createLinearGradient(0, 0, 0, h);
          bands.forEach(function(b){ grad.addColorStop(b[0], b[1]); });
          a.fillStyle = grad; a.fillRect(0, 0, w, h);
          if(name === '金星'){
            a.save();
            a.globalAlpha = .55;
            for(var v = 0; v < 40; v++){
              a.beginPath();
              a.ellipse(Math.random() * w, Math.random() * h, 40 + Math.random() * 120, 6 + Math.random() * 16,
                Math.random() * .3 - .15, 0, Math.PI * 2);
              a.fillStyle = 'rgba(255,244,214,.5)';
              a.fill();
            }
            a.restore();
          }
          addNoise(a, w, h, name === '木星' ? .32 : .22, 5, 7, [255, 255, 255]);
          fillBandsGray(g, w, h, name === '木星' ? .45 : .25);
          fillBandsGray(r, w, h, name === '木星' ? .3 : .18);
          if(name === '木星'){
            var cx = w * .62, cy = h * .64, rx = w * .075, ry = h * .048;
            a.save();
            a.translate(cx, cy);
            a.scale(1, ry / rx);
            var rg = a.createRadialGradient(0, 0, rx * .1, 0, 0, rx);
            rg.addColorStop(0, 'rgba(208,96,62,.98)');
            rg.addColorStop(.65, 'rgba(188,76,50,.92)');
            rg.addColorStop(1, 'rgba(208,132,96,0)');
            a.beginPath(); a.arc(0, 0, rx, 0, Math.PI * 2); a.fillStyle = rg; a.fill();
            a.strokeStyle = 'rgba(150,60,40,.45)';
            a.lineWidth = rx * .05;
            for(var s = 1; s <= 3; s++){
              a.beginPath(); a.arc(0, 0, rx * s / 4, 0, Math.PI * 2); a.stroke();
            }
            a.restore();
          }
          if(name === '海王星'){
            var gx = w * .34, gy = h * .62, grx = w * .05, gry = h * .03;
            var ng = a.createRadialGradient(gx, gy, 1, gx, gy, grx);
            ng.addColorStop(0, 'rgba(20,40,110,.85)');
            ng.addColorStop(1, 'rgba(30,54,130,0)');
            a.beginPath(); a.ellipse(gx, gy, grx, gry, 0, 0, Math.PI * 2); a.fillStyle = ng; a.fill();
          }
          return { A:A, G:G, R:R };
        }
        function mapsFor(p, res){
          var w = res, h = res >> 1;
          var pack;
          if(p.name === '地球') pack = earthCanvases(w, h);
          else if(p.name === '月球') pack = moonCanvases(w, h);
          else if(p.name === '火星') pack = marsCanvases(w, h);
          else if(p.name === '水星') pack = mercuryCanvases(w, h);
          else pack = gasCanvases(p.name, w, h);
          var nStrength = 2.2;
          if(p.name === '地球') nStrength = 3.2;
          else if(p.name === '水星' || p.name === '月球') nStrength = 3;
          else if(p.name === '火星') nStrength = 2.6;
          else if(p.name === '金星') nStrength = 1.1;
          else if(p.name === '木星' || p.name === '土星') nStrength = 1;
          else if(p.name === '天王星' || p.name === '海王星') nStrength = .8;
          var out = { map:makeTex(pack.A, true), normal:null, rough:null, emissive:null };
          if(HIGH || MED){
            out.normal = normalFromHeight(pack.G, nStrength);
            out.rough = makeTex(pack.R, false);
          }
          if(pack.E && HIGH) out.emissive = makeTex(pack.E, true);
          return out;
        }
        function cacheTex(key, make){
          if(TEX_CACHE[key]) return TEX_CACHE[key];
          TEX_CACHE[key] = make();
          return TEX_CACHE[key];
        }
        function cachedMaps(p){
          var key = 'm|' + QUALITY + '|' + p.name;
          if(!MAT_CACHE[key]) MAT_CACHE[key] = mapsFor(p, RES);
          return MAT_CACHE[key];
        }
        function moonMaps(res){
          var w = res, h = res >> 1;
          var pack = moonCanvases(w, h);
          var out = { map:makeTex(pack.A, true), normal:null, rough:null };
          if(HIGH || MED){
            out.normal = normalFromHeight(pack.G, 2.6);
            out.rough = makeTex(pack.R, false);
          }
          return out;
        }
        function cloudTexture(res){
          var w = res, h = res >> 1;
          var cv = cvOf(w, h), c = cv.getContext('2d');
          c.drawImage(noiseCanvas(256, 128, 5, 5, [255, 255, 255], 1, .52), 0, 0, w, h);
          c.globalAlpha = .55;
          c.drawImage(noiseCanvas(256, 128, 4, 11, [255, 255, 255], 1, .6), 0, 0, w, h);
          c.globalAlpha = 1;
          return makeTex(cv, true);
        }
        function sunTexture(res){
          var cv = cvOf(res, res >> 1), c = cv.getContext('2d');
          var w = cv.width, h = cv.height;
          c.fillStyle = '#FFC963'; c.fillRect(0, 0, w, h);
          for(var i = 0; i < 1600; i++){
            var x = Math.random() * w, y = Math.random() * h, r = 2 + Math.random() * 8;
            c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
            c.fillStyle = Math.random() > .5 ? 'rgba(255,244,186,.5)' : 'rgba(226,142,34,.38)';
            c.fill();
          }
          return makeTex(cv, true);
        }
        function coronaTexture(){
          var cv = cvOf(256, 256), c = cv.getContext('2d');
          var g = c.createRadialGradient(128, 128, 6, 128, 128, 128);
          g.addColorStop(0, 'rgba(255,246,214,1)');
          g.addColorStop(.14, 'rgba(255,214,128,.72)');
          g.addColorStop(.32, 'rgba(255,164,56,.3)');
          g.addColorStop(.62, 'rgba(255,132,32,.09)');
          g.addColorStop(1, 'rgba(255,120,20,0)');
          c.fillStyle = g; c.fillRect(0, 0, 256, 256);
          return makeTex(cv, true);
        }
        function ringTexture(){
          var cv = cvOf(1024, 8), c = cv.getContext('2d');
          for(var x = 0; x < 1024; x++){
            var t = x / 1023;
            var alpha = 0, r = 232, gg = 220, b = 186;
            if(t < .08) alpha = .05 + t * .5;
            else if(t < .3) alpha = .22 + Math.random() * .1;
            else if(t < .62) alpha = .55 + Math.random() * .16;
            else if(t < .67) alpha = .05;
            else if(t < .9) alpha = .38 + Math.random() * .14;
            else if(t < .96) alpha = .16;
            else alpha = .04;
            if(Math.random() < .02) alpha *= .35;
            c.fillStyle = 'rgba(' + r + ',' + gg + ',' + b + ',' + alpha.toFixed(3) + ')';
            c.fillRect(x, 0, 1, 8);
          }
          var tex = makeTex(cv, true);
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          return tex;
        }
        var moonMap = cacheTex('moon|' + QUALITY, function(){ return moonMaps(RES); });
        var sunTex = cacheTex('sun|' + QUALITY, function(){ return sunTexture(HIGH ? 1024 : 512); });

        sun = new THREE.Mesh(
          new THREE.SphereGeometry(3.2, HIGH ? 96 : 48, HIGH ? 96 : 48),
          new THREE.MeshBasicMaterial({ map:sunTex, toneMapped:false })
        );
        scene.add(sun);
        scene.add(new THREE.Mesh(
          new THREE.SphereGeometry(3.9, 48, 32),
          new THREE.MeshBasicMaterial({
            color:0xFFC257, transparent:true, opacity:.16, blending:THREE.AdditiveBlending, depthWrite:false, toneMapped:false
          })
        ));
        scene.add(new THREE.Mesh(
          new THREE.SphereGeometry(5.2, 48, 32),
          new THREE.MeshBasicMaterial({
            color:0xFF9A2E, transparent:true, opacity:.08, blending:THREE.AdditiveBlending, depthWrite:false, toneMapped:false
          })
        ));
        var corona = new THREE.Sprite(new THREE.SpriteMaterial({
          map:coronaTexture(), color:0xFFFFFF, transparent:true, opacity:.5,
          blending:THREE.AdditiveBlending, depthWrite:false, toneMapped:false
        }));
        corona.scale.set(21, 21, 1);
        scene.add(corona);

        var atmoMats = [], emissiveShader = null;
        function atmoShell(radius, color, strength, power){
          var mat = new THREE.ShaderMaterial({
            uniforms:{
              glowColor:{ value:new THREE.Vector3(
                ((color >> 16) & 255) / 255,
                ((color >> 8) & 255) / 255,
                (color & 255) / 255
              ) },
              dawnColor:{ value:new THREE.Vector3(.92, .48, .22) },
              uSunView:{ value:new THREE.Vector3() },
              glowPower:{ value:power || 2.6 },
              glowStrength:{ value:strength || .8 }
            },
            vertexShader:[
              'varying vec3 vN;',
              'varying vec3 vV;',
              'varying vec3 vViewPos;',
              'void main(){',
              '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
              '  vN = normalize(normalMatrix * normal);',
              '  vV = normalize(-mv.xyz);',
              '  vViewPos = mv.xyz;',
              '  gl_Position = projectionMatrix * mv;',
              '}'
            ].join('\n'),
            fragmentShader:[
              'uniform vec3 glowColor;',
              'uniform vec3 dawnColor;',
              'uniform vec3 uSunView;',
              'uniform float glowPower;',
              'uniform float glowStrength;',
              'varying vec3 vN;',
              'varying vec3 vV;',
              'varying vec3 vViewPos;',
              'void main(){',
              '  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), glowPower);',
              '  vec3 toSun = normalize(uSunView - vViewPos);',
              '  float lit = -dot(normalize(vN), toSun);',
              '  vec3 col = mix(dawnColor, glowColor, smoothstep(0.02, 0.62, lit));',
              '  gl_FragColor = vec4(col, f * glowStrength);',
              '}'
            ].join('\n'),
            transparent:true,
            blending:THREE.AdditiveBlending,
            side:THREE.BackSide,
            depthWrite:false
          });
          atmoMats.push(mat);
          return new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
        }

        function ringMaterial(tex, planetRadius){
          return new THREE.ShaderMaterial({
            uniforms:{
              map:{ value:tex },
              uPlanetR:{ value:planetRadius }
            },
            vertexShader:[
              'varying vec2 vUv;',
              'varying vec3 vWorld;',
              'varying vec3 vCenter;',
              'varying vec3 vNrm;',
              'void main(){',
              '  vUv = uv;',
              '  vec4 wp = modelMatrix * vec4(position, 1.0);',
              '  vWorld = wp.xyz;',
              '  vCenter = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;',
              '  vNrm = normalize(mat3(modelMatrix) * normal);',
              '  gl_Position = projectionMatrix * viewMatrix * wp;',
              '}'
            ].join('\n'),
            fragmentShader:[
              'uniform sampler2D map;',
              'uniform float uPlanetR;',
              'varying vec2 vUv;',
              'varying vec3 vWorld;',
              'varying vec3 vCenter;',
              'varying vec3 vNrm;',
              'void main(){',
              '  vec4 t = texture2D(map, vUv);',
              '  if(t.a < 0.015) discard;',
              '  vec3 toSun = normalize(-vWorld);',
              '  vec3 rel = vWorld - vCenter;',
              '  float along = dot(rel, toSun);',
              '  float perp = length(rel - toSun * along);',
              '  float shadow = 1.0;',
              '  if(along < 0.0 && perp < uPlanetR){',
              '    shadow = mix(0.12, 1.0, smoothstep(uPlanetR * 0.82, uPlanetR, perp));',
              '  }',
              '  float face = 0.62 + 0.38 * abs(dot(normalize(vNrm), toSun));',
              '  gl_FragColor = vec4(t.rgb * face * shadow, t.a);',
              '}'
            ].join('\n'),
            transparent:true,
            side:THREE.DoubleSide,
            depthWrite:false
          });
        }

        function applySheen(mat, color, amount){
          if(!(HIGH || MED)) return;
          if(mat.sheen && mat.sheen.isColor){
            mat.sheen.copy(new THREE.Color(color)).multiplyScalar(amount);
            return;
          }
          if(mat.sheenColor && mat.sheenColor.isColor){
            mat.sheen = amount;
            mat.sheenColor = new THREE.Color(color);
          }
        }

        function makeGrid(r){
          var pts = [], seg = 36, R = r * 1.003;
          for(var k = 1; k < 12; k++){
            var lon = k / 12 * Math.PI * 2;
            for(var i = 0; i < seg; i++){
              var a0 = i / seg * Math.PI, a1 = (i + 1) / seg * Math.PI;
              pts.push(
                new THREE.Vector3(Math.sin(a0) * Math.cos(lon) * R, Math.cos(a0) * R, Math.sin(a0) * Math.sin(lon) * R),
                new THREE.Vector3(Math.sin(a1) * Math.cos(lon) * R, Math.cos(a1) * R, Math.sin(a1) * Math.sin(lon) * R)
              );
            }
          }
          for(var j = 1; j < 6; j++){
            var lat = j / 6 * Math.PI;
            var y = Math.cos(lat) * R, rr = Math.sin(lat) * R;
            for(var i2 = 0; i2 < seg; i2++){
              var b0 = i2 / seg * Math.PI * 2, b1 = (i2 + 1) / seg * Math.PI * 2;
              pts.push(
                new THREE.Vector3(Math.cos(b0) * rr, y, Math.sin(b0) * rr),
                new THREE.Vector3(Math.cos(b1) * rr, y, Math.sin(b1) * rr)
              );
            }
          }
          var g = new THREE.BufferGeometry().setFromPoints(pts);
          return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color:0x8FD3B8, transparent:true, opacity:.26 }));
        }

        function makeAxis(r){
          var grp = new THREE.Object3D();
          var mat = new THREE.MeshBasicMaterial({ color:0xFFD27A, transparent:true, opacity:.85 });
          grp.add(new THREE.Mesh(new THREE.CylinderGeometry(r * .012, r * .012, r * 3.2, 8), mat));
          var capMat = new THREE.MeshBasicMaterial({ color:0xFFE7A8 });
          var capTop = new THREE.Mesh(new THREE.SphereGeometry(r * .05, 10, 8), capMat);
          capTop.position.y = r * 1.6;
          var capBot = capTop.clone();
          capBot.position.y = -r * 1.6;
          grp.add(capTop);
          grp.add(capBot);
          return grp;
        }

        function makePlanetMaterial(p, maps){
          var opt = {
            map: maps.map,
            roughness: 1,
            metalness: .02,
            envMapIntensity: HIGH ? .8 : .4
          };
          if(maps.normal){
            opt.normalMap = maps.normal;
            opt.normalScale = new THREE.Vector2(p.name === '地球' ? 1.15 : 1, p.name === '地球' ? 1.15 : 1);
          }
          if(maps.rough) opt.roughnessMap = maps.rough;
          if(maps.emissive){
            opt.emissiveMap = maps.emissive;
            opt.emissive = new THREE.Color(0xFFCF8A);
            opt.emissiveIntensity = .28;
          }
          var mat = new THREE.MeshPhysicalMaterial(opt);
          if(p.name === '地球'){
            mat.clearcoat = HIGH ? .16 : .1;
            mat.clearcoatRoughness = .52;
            mat.metalness = .05;
            mat.envMapIntensity = HIGH ? .5 : .3;
            if(maps.emissive){
              mat.onBeforeCompile = function(shader){
                shader.uniforms.uSunView = { value:new THREE.Vector3() };
                shader.fragmentShader = shader.fragmentShader
                  .replace('#include <common>', '#include <common>\nuniform vec3 uSunView;')
                  .replace('#include <emissivemap_fragment>',
                    '#include <emissivemap_fragment>\n' +
                    'float sunDot = dot(normalize(normal), normalize(uSunView + vViewPosition));\n' +
                    'totalEmissiveRadiance *= smoothstep(0.16, -0.06, sunDot);');
                emissiveShader = shader;
              };
            }
          } else if(p.name === '金星'){
            applySheen(mat, 0xFFE9C2, .75);
            mat.roughness = .85;
          } else if(p.name === '火星'){
            mat.roughness = .95;
            mat.metalness = .01;
          } else if(p.name === '木星'){
            applySheen(mat, 0xFFE3BE, .5);
            mat.roughness = .92;
          } else if(p.name === '土星'){
            applySheen(mat, 0xFFF0D2, .55);
            mat.roughness = .9;
          } else if(p.name === '天王星' || p.name === '海王星'){
            applySheen(mat, 0xC8E9FF, .4);
            mat.clearcoat = HIGH ? .35 : .2;
            mat.clearcoatRoughness = .3;
            mat.roughness = .82;
          } else {
            mat.roughness = .96;
            mat.metalness = .01;
          }
          return mat;
        }

        var atmoCfg = {
          '地球':{ color:0x5AA9FF, scale:1.06, strength:1.15, power:2.6 },
          '金星':{ color:0xFFCF8A, scale:1.06, strength:.8, power:2.4 },
          '火星':{ color:0xFF9A6A, scale:1.04, strength:.32, power:3 },
          '木星':{ color:0xFFD9A8, scale:1.035, strength:.45, power:2.6 },
          '土星':{ color:0xFFE7BE, scale:1.035, strength:.4, power:2.6 },
          '天王星':{ color:0x9FE8F0, scale:1.05, strength:.5, power:2.6 },
          '海王星':{ color:0x6F9BFF, scale:1.05, strength:.55, power:2.6 }
        };
        var ringTex = (HIGH || MED) ? cacheTex('ring|' + QUALITY, ringTexture) : null;

        var SPIN = { '水星':.12, '金星':-.05, '地球':.42, '火星':.4, '木星':1.4, '土星':1.3, '天王星':-.8, '海王星':.9 };
        var SAT_TILT = { '地球':.32, '火星':.26, '木星':.42, '土星':.38, '天王星':.55, '海王星':.48 };
        var orbitLines = [], beltPts = null;
        var satRef = SATS.map(function(){ return null; });

        PLANETS.forEach(function(p, i){
          var holder = new THREE.Object3D();
          holder.position.set(p.d, 0, 0);
          scene.add(holder);
          var tiltGroup = new THREE.Object3D();
          tiltGroup.rotation.z = p.tilt * Math.PI / 180;
          holder.add(tiltGroup);
          var maps = cachedMaps(p);
          var mesh = new THREE.Mesh(
            new THREE.SphereGeometry(p.r, HIGH ? 96 : 48, HIGH ? 96 : 48),
            makePlanetMaterial(p, maps)
          );
          mesh.userData.idx = i;
          tiltGroup.add(mesh);

          var grid = null, axis = null;
          if(HIGH || MED){
            grid = makeGrid(p.r);
            grid.visible = false;
            mesh.add(grid);
            axis = makeAxis(p.r);
            axis.visible = false;
            tiltGroup.add(axis);
          }

          var clouds = null, clouds2 = null;
          if(p.name === '地球'){
            clouds = new THREE.Mesh(
              new THREE.SphereGeometry(p.r * 1.02, HIGH ? 64 : 40, HIGH ? 64 : 40),
              new THREE.MeshStandardMaterial({
                map:cacheTex('cloud0|' + QUALITY, function(){ return cloudTexture(RES); }), transparent:true, opacity:HIGH ? .44 : .38,
                depthWrite:false, roughness:1, metalness:0, envMapIntensity:.25
              })
            );
            tiltGroup.add(clouds);
            if(HIGH){
              clouds2 = new THREE.Mesh(
                new THREE.SphereGeometry(p.r * 1.042, 48, 48),
                new THREE.MeshStandardMaterial({
                  map:cacheTex('cloud1|' + QUALITY, function(){ return cloudTexture(RES); }), transparent:true, opacity:.16,
                  depthWrite:false, roughness:1, metalness:0, envMapIntensity:.2
                })
              );
              tiltGroup.add(clouds2);
            }
          }
          if(p.name === '土星'){
            if(ringTex){
              var ringGeo = new THREE.RingGeometry(p.r * 1.24, p.r * 2.32, 160, 1);
              var rpA = ringGeo.attributes.position, ruA = ringGeo.attributes.uv;
              for(var vi = 0; vi < rpA.count; vi++){
                var vx = rpA.getX(vi), vy = rpA.getY(vi);
                var vr = Math.sqrt(vx * vx + vy * vy);
                ruA.setXY(vi, (vr - p.r * 1.24) / (p.r * 2.32 - p.r * 1.24), .5);
              }
              ruA.needsUpdate = true;
              var satRing = new THREE.Mesh(ringGeo, ringMaterial(ringTex, p.r));
              satRing.rotation.x = -Math.PI / 2;
              tiltGroup.add(satRing);
            } else {
              [[1.28, 1.5, .3], [1.56, 1.94, .62], [2.02, 2.28, .28]].forEach(function(rgc){
                var ring = new THREE.Mesh(
                  new THREE.RingGeometry(p.r * rgc[0], p.r * rgc[1], 96),
                  new THREE.MeshBasicMaterial({ color:0xE8D9B0, transparent:true, opacity:rgc[2], side:THREE.DoubleSide, depthWrite:false })
                );
                ring.rotation.x = -Math.PI / 2;
                tiltGroup.add(ring);
              });
            }
          }
          if(p.name === '天王星'){
            var ring2 = new THREE.Mesh(
              new THREE.RingGeometry(p.r * 1.55, p.r * 1.7, 72),
              new THREE.MeshBasicMaterial({ color:0xBEDFE2, transparent:true, opacity:.16, side:THREE.DoubleSide, depthWrite:false })
            );
            ring2.rotation.x = -Math.PI / 2;
            tiltGroup.add(ring2);
          }
          var ac = atmoCfg[p.name];
          if(ac && (HIGH || MED)) tiltGroup.add(atmoShell(p.r * ac.scale, ac.color, ac.strength, ac.power));

          var pts = [];
          for(var a = 0; a <= 128; a++){
            var ang = a / 128 * Math.PI * 2;
            pts.push(new THREE.Vector3(Math.cos(ang) * p.d, 0, Math.sin(ang) * p.d));
          }
          var orbitLine = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineBasicMaterial({ color:0x6FD8A8, transparent:true, opacity:.16 })
          );
          scene.add(orbitLine);
          orbitLines.push(orbitLine);

          var sats = [];
          var satGroup = new THREE.Object3D();
          satGroup.rotation.x = SAT_TILT[p.name] || .3;
          holder.add(satGroup);
          satsOf(i).forEach(function(o){
            var mp = new THREE.Object3D();
            mp.rotation.y = Math.random() * Math.PI * 2;
            mp.visible = false;
            satGroup.add(mp);
            var mmOpt = {
              map:moonMap.map, roughness:1, metalness:0,
              envMapIntensity:HIGH ? .5 : .25, emissive:0x1A1815
            };
            if(moonMap.normal) mmOpt.normalMap = moonMap.normal;
            if(moonMap.rough) mmOpt.roughnessMap = moonMap.rough;
            var mm = new THREE.Mesh(new THREE.SphereGeometry(o.s.r, 24, 16), new THREE.MeshPhysicalMaterial(mmOpt));
            mm.position.x = o.s.orb;
            mp.add(mm);
            sats.push({ si:o.si, pivot:mp, sp:o.s.sp });
            satRef[o.si] = mm;
          });

          bodies.push({
            holder:holder, mesh:mesh, clouds:clouds, clouds2:clouds2, p:p, sats:sats, grid:grid, axis:axis,
            angle:Math.random() * Math.PI * 2, spin:SPIN[p.name] || .3
          });
        });

        var beltArr = [];
        for(var bi = 0; bi < 1500; bi++){
          var bang = Math.random() * Math.PI * 2;
          var br = 21.2 + Math.random() * 2.4;
          beltArr.push(Math.cos(bang) * br, (Math.random() - .5) * 1.1, Math.sin(bang) * br);
        }
        var beltGeo = new THREE.BufferGeometry();
        beltGeo.setAttribute('position', new THREE.Float32BufferAttribute(beltArr, 3));
        beltPts = new THREE.Points(beltGeo, new THREE.PointsMaterial({
          color:0x9FB0BE, size:1.4, sizeAttenuation:false, opacity:.38, transparent:true
        }));
        scene.add(beltPts);

        function makePost(){
          var size = new THREE.Vector2();
          renderer.getDrawingBufferSize(size);
          var w = Math.max(4, size.x), h = Math.max(4, size.y);
          var rtOpt = { minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, format:THREE.RGBAFormat, stencilBuffer:false };
          var sceneRT;
          if(THREE.WebGLMultisampleRenderTarget && renderer.capabilities.isWebGL2){
            sceneRT = new THREE.WebGLMultisampleRenderTarget(w, h, rtOpt);
            sceneRT.samples = 4;
          } else {
            sceneRT = new THREE.WebGLRenderTarget(w, h, rtOpt);
          }
          if(THREE.sRGBEncoding !== undefined) sceneRT.texture.encoding = THREE.sRGBEncoding;
          var bw = Math.max(4, Math.floor(w / 2)), bh = Math.max(4, Math.floor(h / 2));
          var rtA = new THREE.WebGLRenderTarget(bw, bh, rtOpt);
          var rtB = new THREE.WebGLRenderTarget(bw, bh, rtOpt);
          var quadScene = new THREE.Scene();
          var quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
          var quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial());
          quadScene.add(quad);
          var vs = ['varying vec2 vUv;', 'void main(){', '  vUv = uv;', '  gl_Position = vec4(position.xy, 0.0, 1.0);', '}'].join('\n');
          var matBright = new THREE.ShaderMaterial({
            uniforms:{ tDiffuse:{ value:null }, threshold:{ value:.95 } },
            vertexShader:vs,
            fragmentShader:[
              'uniform sampler2D tDiffuse;',
              'uniform float threshold;',
              'varying vec2 vUv;',
              'void main(){',
              '  vec3 c = texture2D(tDiffuse, vUv).rgb;',
              '  float l = dot(c, vec3(0.299, 0.587, 0.114));',
              '  float w = smoothstep(threshold, threshold + 0.35, l);',
              '  gl_FragColor = vec4(c * w, 1.0);',
              '}'
            ].join('\n'),
            depthTest:false,
            depthWrite:false
          });
          var matBlur = new THREE.ShaderMaterial({
            uniforms:{ tDiffuse:{ value:null }, uDir:{ value:new THREE.Vector2(1 / bw, 0) } },
            vertexShader:vs,
            fragmentShader:[
              'uniform sampler2D tDiffuse;',
              'uniform vec2 uDir;',
              'varying vec2 vUv;',
              'void main(){',
              '  vec3 sum = vec3(0.0);',
              '  float wsum = 0.0;',
              '  for(int i = -4; i <= 4; i++){',
              '    float w = exp(-float(i * i) / 8.0);',
              '    sum += texture2D(tDiffuse, vUv + uDir * float(i)).rgb * w;',
              '    wsum += w;',
              '  }',
              '  gl_FragColor = vec4(sum / wsum, 1.0);',
              '}'
            ].join('\n'),
            depthTest:false,
            depthWrite:false
          });
          var matComp = new THREE.ShaderMaterial({
            uniforms:{ tScene:{ value:null }, tBloom:{ value:null }, strength:{ value:.45 } },
            vertexShader:vs,
            fragmentShader:[
              'uniform sampler2D tScene;',
              'uniform sampler2D tBloom;',
              'uniform float strength;',
              'varying vec2 vUv;',
              'void main(){',
              '  vec3 s = texture2D(tScene, vUv).rgb;',
              '  vec3 b = texture2D(tBloom, vUv).rgb;',
              '  gl_FragColor = vec4(s + b * strength, 1.0);',
              '}'
            ].join('\n'),
            depthTest:false,
            depthWrite:false
          });
          function blit(mat, target){
            quad.material = mat;
            renderer.setRenderTarget(target);
            renderer.render(quadScene, quadCam);
          }
          return {
            render:function(){
              renderer.setRenderTarget(sceneRT);
              renderer.render(scene, camera);
              matBright.uniforms.tDiffuse.value = sceneRT.texture;
              blit(matBright, rtA);
              matBlur.uniforms.tDiffuse.value = rtA.texture;
              matBlur.uniforms.uDir.value.set(1 / bw, 0);
              blit(matBlur, rtB);
              matBlur.uniforms.tDiffuse.value = rtB.texture;
              matBlur.uniforms.uDir.value.set(0, 1 / bh);
              blit(matBlur, rtA);
              matComp.uniforms.tScene.value = sceneRT.texture;
              matComp.uniforms.tBloom.value = rtA.texture;
              quad.material = matComp;
              renderer.setRenderTarget(null);
              renderer.render(quadScene, quadCam);
            },
            setSize:function(){
              var s2 = new THREE.Vector2();
              renderer.getDrawingBufferSize(s2);
              w = Math.max(4, s2.x); h = Math.max(4, s2.y);
              sceneRT.setSize(w, h);
              bw = Math.max(4, Math.floor(w / 2)); bh = Math.max(4, Math.floor(h / 2));
              rtA.setSize(bw, bh);
              rtB.setSize(bw, bh);
            },
            setStrength:function(v){
              matComp.uniforms.strength.value = v;
            }
          };
        }

        var post = null;
        if(HIGH){
          scene.background = new THREE.Color(0x05090F);
          try{ post = makePost(); }catch(e){ post = null; }
        }
        function drawFrame(){
          if(post) post.render();
          else renderer.render(scene, camera);
        }

        var view = { orbit:true, label:true, moon:true, belt:true, star:true, grid:false, axis:false };
        wireToggles(api, view);

        var labelBox = stage.querySelector('#pl-labels');
        var labelEls = ALL.map(function(b){
          var el = document.createElement('span');
          el.className = 'pl-label';
          el.textContent = b.name;
          labelBox.appendChild(el);
          return el;
        });
        var satLabelEls = SATS.map(function(s){
          var el = document.createElement('span');
          el.className = 'pl-label sub';
          el.textContent = s.name;
          labelBox.appendChild(el);
          return el;
        });
        var labelVec = new THREE.Vector3(), labelWorld = new THREE.Vector3();
        function updateLabels(){
          labelBox.style.display = view.label ? '' : 'none';
          if(!view.label){
            satLabelEls.forEach(function(el){ el.style.opacity = 0; });
            return;
          }
          var w = stageW, h = stageH;
          var k = (h / 2) / Math.tan(camera.fov * Math.PI / 360);
          var items = [], used = {};
          function add(el, rad, on, si){
            labelVec.copy(labelWorld).project(camera);
            var px = Math.min(150, rad * k / Math.max(1, camera.position.distanceTo(labelWorld)));
            items.push({
              el:el, on:on, si:si,
              x:(labelVec.x * .5 + .5) * w,
              y:(-labelVec.y * .5 + .5) * h + px + 12,
              vis: labelVec.z <= 1 && labelVec.z >= -1
            });
          }
          for(var i = 0; i < ALL.length; i++){
            if(i === 0) labelWorld.set(0, 0, 0);
            else bodies[i - 1].mesh.getWorldPosition(labelWorld);
            add(labelEls[i], i === 0 ? 3.2 : PLANETS[i - 1].r, i === focus, -1);
          }
          var ap = planetOfFocus(focus);
          if(ap >= 0){
            satsOf(ap).forEach(function(o){
              if(!satRef[o.si]) return;
              satRef[o.si].getWorldPosition(labelWorld);
              used[o.si] = 1;
              add(satLabelEls[o.si], o.s.r, focus === 10 + o.si, o.si);
            });
          }
          SATS.forEach(function(s, si){
            if(!used[si]) satLabelEls[si].style.opacity = 0;
          });
          items.sort(function(a, b){ return (b.on ? 1 : 0) - (a.on ? 1 : 0); });
          var placed = [];
          items.forEach(function(it){
            var el = it.el;
            if(!it.vis){ el.style.opacity = 0; return; }
            var bw = el.labelW || (el.labelW = el.offsetWidth || 46), bh = el.labelH || (el.labelH = el.offsetHeight || 18);
            var box = { x:it.x - bw / 2, y:it.y - bh / 2, w:bw, h:bh };
            var hit = placed.some(function(p){
              return !(box.x + box.w < p.x || p.x + p.w < box.x || box.y + box.h < p.y || p.y + p.h < box.y);
            });
            if(hit){ el.style.opacity = 0; return; }
            placed.push(box);
            el.style.opacity = 1;
            el.style.transform = 'translate(-50%,-50%) translate(' + it.x.toFixed(1) + 'px,' + it.y.toFixed(1) + 'px)';
            el.classList.toggle('on', it.on);
          });
        }

        var chips = stage.querySelector('#pl-chips');
        chips.innerHTML = chipList();
        var info = stage.querySelector('#pl-info');
        var list = api.side.querySelector('#pl-list');
        list.innerHTML = sideList();
        function markActive(){
          chips.querySelectorAll('button').forEach(function(x){ x.classList.toggle('on', +x.dataset.i === focus); });
          list.querySelectorAll('.chip').forEach(function(x){ x.classList.toggle('on', +x.dataset.i === focus); });
        }
        function minDist(){
          if(focus >= 10) return Math.max(1.3, SATS[focus - 10].r * 6);
          if(focus >= 1 && focus <= 8) return Math.max(7, PLANETS[focus - 1].r * 2.6);
          if(focus === 0) return 7;
          return 6;
        }
        function setFocus(i){
          focus = i;
          focusAt = performance.now();
          if(i < 0) targetDist = 100;
          else if(i === 0) targetDist = 22;
          else if(i >= 10) targetDist = Math.max(4, SATS[i - 10].r * 12);
          else targetDist = Math.max(8, PLANETS[i - 1].r * 5 + 2, maxSatOrb(i - 1) * 2.5);
          targetDist = Math.max(minDist(), targetDist);
          if(i >= 1 && i <= 8){
            var a = bodies[i - 1].angle;
            targetRot.y = Math.atan2(-Math.cos(a), -Math.sin(a)) + Math.PI / 4;
            targetRot.x = .38;
          } else if(i >= 10){
            targetRot.x = .3;
          }
          info.innerHTML = bodyCard(i);
          info.scrollTop = 0;
          markActive();
        }
        chips.addEventListener('click', function(e){
          var b = e.target.closest('button');
          if(!b) return;
          setFocus(+b.dataset.i);
        });
        list.addEventListener('click', function(e){
          var b = e.target.closest('button');
          if(!b) return;
          setFocus(+b.dataset.i);
        });
        info.addEventListener('click', function(e){
          var b = e.target.closest('button[data-sat]');
          if(!b) return;
          setFocus(+b.dataset.sat);
        });

        function applyStyle(real){
          renderer.toneMappingExposure = real ? 1.12 : 1.22;
          ambient.intensity = real ? (HIGH ? .2 : .24) : .3;
          fillLight.intensity = real ? .22 : .38;
          sunLight.intensity = real ? (HIGH ? 1.1 : .82) : 1.15;
          if(post) post.setStrength(real ? .45 : .28);
        }
        var styleBox = api.side.querySelector('#pl-style');
        if(styleBox){
          styleBox.addEventListener('click', function(e){
            var b = e.target.closest('button');
            if(!b) return;
            styleBox.querySelectorAll('button').forEach(function(x){ x.classList.toggle('on', x === b); });
            applyStyle(b.dataset.s === 'real');
          });
        }
        api.side.querySelector('#pl-reset').onclick = function(){ setFocus(-1); targetRot = { x:.35, y:.6 }; };
        var pauseBtn = api.side.querySelector('#pl-pause');
        pauseBtn.onclick = function(){
          paused = !paused;
          pauseBtn.textContent = paused ? '继续公转' : '暂停公转';
          pauseBtn.classList.toggle('on', paused);
        };
        var cmpSize = api.side.querySelector('#pl-cmp-size');
        if(cmpSize) cmpSize.onclick = function(){ openBoard(stage, 'size'); };
        var cmpLaw = api.side.querySelector('#pl-cmp-law');
        if(cmpLaw) cmpLaw.onclick = function(){ openBoard(stage, 'law'); };

        var drag = null, pinchStart = 0, pinchDist = 0;
        var ptrs = new Map();
        var dom = renderer.domElement;
        dom.style.touchAction = 'none';
        dom.style.cursor = 'grab';
        dom.addEventListener('pointerdown', function(e){
          if(e.button !== undefined && e.button !== 0) return;
          e.preventDefault();
          try{ dom.setPointerCapture(e.pointerId); }catch(err){}
          dom.style.cursor = 'grabbing';
          ptrs.set(e.pointerId, { x:e.clientX, y:e.clientY });
          if(ptrs.size === 1){
            drag = { x:e.clientX, y:e.clientY, rx:targetRot.x, ry:targetRot.y };
          } else if(ptrs.size === 2){
            var arr = Array.from(ptrs.values());
            pinchDist = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
            pinchStart = targetDist;
            drag = null;
          }
        });
        dom.addEventListener('pointermove', function(e){
          if(!ptrs.has(e.pointerId)) return;
          ptrs.set(e.pointerId, { x:e.clientX, y:e.clientY });
          if(ptrs.size === 1 && drag){
            targetRot.y = drag.ry - (e.clientX - drag.x) * .005;
            targetRot.x = Math.max(-1.3, Math.min(1.3, drag.rx + (e.clientY - drag.y) * .0045));
          } else if(ptrs.size === 2){
            var arr = Array.from(ptrs.values());
            var d = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
            if(pinchDist) targetDist = Math.max(minDist(), Math.min(170, pinchStart * (pinchDist / d)));
          }
        });
        var pickVec = new THREE.Vector3();
        function projectSphere(worldPos, radius){
          var r = dom.getBoundingClientRect();
          var v = worldPos.clone().project(camera);
          var sx = r.left + (v.x * .5 + .5) * r.width;
          var sy = r.top + (-v.y * .5 + .5) * r.height;
          var distToCam = camera.position.distanceTo(worldPos);
          var pxPerUnit = r.height / (2 * Math.tan(camera.fov * Math.PI / 360) * Math.max(1, distToCam));
          return { x: sx, y: sy, z: v.z, r: Math.max(6, radius * pxPerUnit) };
        }
        function pickAt(cx, cy){
          var best = -2, bestD = 1e9, bestName = '';
          function test(pos, radius, idx, name, pad){
            var s = projectSphere(pos, radius);
            if(s.z > 1) return;
            var d = Math.hypot(cx - s.x, cy - s.y);
            if(d <= Math.max(pad || 14, s.r + 8) && d < bestD){ bestD = d; best = idx; bestName = name; }
          }
          test(new THREE.Vector3(0, 0, 0), 3.2, 0, '太阳');
          for(var i = 0; i < bodies.length; i++){
            bodies[i].mesh.getWorldPosition(pickVec);
            test(pickVec.clone(), bodies[i].p.r, i + 1, PLANETS[i].name);
          }
          var ap = planetOfFocus(focus);
          if(view.moon && ap >= 0){
            satsOf(ap).forEach(function(o){
              if(!satRef[o.si]) return;
              satRef[o.si].getWorldPosition(pickVec);
              test(pickVec.clone(), o.s.r, 10 + o.si, o.s.name, 22);
            });
          }
          if(best >= 0){
            setFocus(best);
            EN10.toast('已选中 ' + bestName, 'fa-globe');
          }
        }

        function up(e){
          var single = ptrs.size === 1;
          var moved = drag ? Math.hypot(e.clientX - drag.x, e.clientY - drag.y) : 99;
          ptrs.delete(e.pointerId);
          if(single && moved < 14) pickAt(e.clientX, e.clientY);
          if(ptrs.size === 0){ drag = null; pinchDist = 0; dom.style.cursor = 'grab'; }
          else if(ptrs.size === 1){
            var only = Array.from(ptrs.values())[0];
            drag = { x:only.x, y:only.y, rx:targetRot.x, ry:targetRot.y };
            pinchDist = 0;
          }
          try{ dom.releasePointerCapture(e.pointerId); }catch(err){}
        }
        dom.addEventListener('pointerup', up);
        dom.addEventListener('pointercancel', up);
        dom.addEventListener('wheel', function(e){
          e.preventDefault();
          var f = e.deltaY > 0 ? 1.08 : 1 / 1.08;
          targetDist = Math.max(minDist(), Math.min(190, targetDist * f));
        }, { passive:false });
        dom.addEventListener('dblclick', function(){
          targetRot = { x:.35, y:.6 };
          targetDist = focus < 0 ? 100 : targetDist;
        });

        function resize(){
          var w = stage.clientWidth || W, h = stage.clientHeight || H;
          stageW = w; stageH = h;
          renderer.setSize(w, h);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          if(post) try{ post.setSize(); }catch(e){}
        }
        var ro = null;
        if(window.ResizeObserver){ ro = new ResizeObserver(resize); ro.observe(stage); }
        else window.addEventListener('resize', resize);

        var t0 = performance.now();
        var clock = 0;
        var sunViewVec = new THREE.Vector3();
        function loop(now){
          raf = requestAnimationFrame(loop);
          var dt = Math.min(64, now - t0) / 16.67; t0 = now;
          clock += dt * .016;
          rot.x += (targetRot.x - rot.x) * .12;
          rot.y += (targetRot.y - rot.y) * .12;
          dist += (targetDist - dist) * .1;
          var showParent = planetOfFocus(focus);
          bodies.forEach(function(b, bi){
            if(!paused){
              b.angle += b.p.speed * dt * .35;
              b.holder.position.set(Math.cos(b.angle) * b.p.d, 0, Math.sin(b.angle) * b.p.d);
              b.mesh.rotation.y += b.spin * .04 * dt;
              if(b.clouds) b.clouds.rotation.y += b.spin * .05 * dt;
              if(b.clouds2) b.clouds2.rotation.y -= b.spin * .032 * dt;
              b.sats.forEach(function(s){ s.pivot.rotation.y += s.sp * .012 * dt; });
            }
            b.sats.forEach(function(s){ s.pivot.visible = view.moon && showParent === bi; });
            if(b.grid) b.grid.visible = view.grid;
            if(b.axis) b.axis.visible = view.axis;
          });
          var ce = Math.cos(rot.x), se = Math.sin(rot.x);
          if(focus === 0) goalVec.set(0, 0, 0);
          else if(focus >= 10){
            if(satRef[focus - 10]) satRef[focus - 10].getWorldPosition(goalVec);
            else goalVec.set(0, 0, 0);
          }
          else if(focus >= 1 && focus <= 8) bodies[focus - 1].mesh.getWorldPosition(goalVec);
          else goalVec.set(0, 0, 0);
          var followK = (now - focusAt < 700) ? .16 : 1;
          if(followK >= 1) viewTarget.copy(goalVec);
          else viewTarget.lerp(goalVec, followK);
          var wantNear = Math.max(.08, Math.min(2.5, dist * .03));
          if(Math.abs(camera.near - wantNear) > wantNear * .06){
            camera.near = wantNear;
            camera.updateProjectionMatrix();
          }
          camera.position.set(
            viewTarget.x + Math.sin(rot.y) * ce * dist,
            viewTarget.y + se * dist,
            viewTarget.z + Math.cos(rot.y) * ce * dist
          );
          camera.lookAt(viewTarget);
          camera.updateMatrixWorld();
          camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
          sunViewVec.set(0, 0, 0).applyMatrix4(camera.matrixWorldInverse);
          if(emissiveShader) emissiveShader.uniforms.uSunView.value.copy(sunViewVec);
          atmoMats.forEach(function(m){ m.uniforms.uSunView.value.copy(sunViewVec); });
          fillLight.position.copy(camera.position);

          orbitLines.forEach(function(l){ l.visible = view.orbit; });
          beltPts.visible = view.belt;
          stars.visible = view.star;
          if(milky) milky.visible = view.star;

          if(!paused){
            sun.rotation.y += .002 * dt;
            stars.rotation.y += .0004 * dt;
            if(milky) milky.rotation.y += .00015 * dt;
            if(sunTex) sunTex.offset.x = (sunTex.offset.x + .00035 * dt) % 1;
            if(corona) corona.scale.setScalar(21 + Math.sin(clock * 1.4) * .35);
          }
          if(starMat) starMat.uniforms.uTime.value = clock;
          updateLabels();
          drawFrame();
        }
        raf = requestAnimationFrame(loop);

        api.root.addEventListener('transitionend', resize);
        setTimeout(resize, 60);
        setTimeout(resize, 320);

        var closeBtn = api.root.querySelector('#sj-close');
        if(closeBtn) closeBtn.addEventListener('click', stop, true);
        if(api.onCloseHook) api.onCloseHook = null;
        function stop(){
          if(raf) cancelAnimationFrame(raf);
          raf = 0;
          if(ro) try{ ro.disconnect(); }catch(e){}
          try{ renderer.dispose(); }catch(e){}
        }
        window.EN10Subjects._planetStop = stop;
      }
    });
  };
})();
