'use strict';
function tick() {
    var d = new Date();
    var h = String(d.getHours()).padStart(2, '0');
    var m = String(d.getMinutes()).padStart(2, '0');
    var s = String(d.getSeconds()).padStart(2, '0');
    D.clock.textContent = h + ':' + m + ':' + s;
    if (D.bigTime.classList.contains('open')) {
        D.bigVal.textContent = h + ':' + m + ':' + s;
        D.bigDate.textContent = d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 星期' + '日一二三四五六'[d.getDay()];
    }
}
D.clock.onclick = function () { D.bigTime.classList.add('open'); };
D.bigTime.onclick = function () { D.bigTime.classList.remove('open'); };
