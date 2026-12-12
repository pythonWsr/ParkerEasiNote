'use strict';
function buildDocStage() {
    if (S.doc && S.doc.kind === 'web') {
        buildWebStage();
        return;
    }
    var vp = document.createElement('div');
    vp.className = 'doc-viewport';
    var data = S.doc.pages[S.docIdx];
    var pageW = (data && data.w) || S.doc.w;
    var pageH = (data && data.h) || S.doc.h;
    S.doc.w = pageW;
    S.doc.h = pageH;
    var stage = document.createElement('div');
    stage.className = 'doc-stage';
    stage.style.width = pageW + 'px';
    stage.style.height = pageH + 'px';
    var page = document.createElement('div');
    page.className = 'doc-page' + (S.doc.kind === 'pdf' ? ' pdf-page' : '');
    if (S.doc.kind === 'pdf') {
        if (data && data.src) {
            var img = document.createElement('img');
            img.className = 'doc-img';
            img.src = data.src;
            page.appendChild(img);
        }
    }
    else {
        page.innerHTML = data ? data.html : '';
    }
    stage.appendChild(page);
    vp.appendChild(stage);
    D.bg.appendChild(vp);
    scaleStage();
}
function buildWebStage() {
    var wv = document.createElement('div');
    wv.className = 'doc-viewport web-viewport';
    var stage = document.createElement('div');
    stage.className = 'doc-stage web-stage';
    stage.style.width = S.doc.w + 'px';
    stage.style.height = S.doc.h + 'px';
    var frame = document.createElement('iframe');
    frame.className = 'web-frame';
    frame.setAttribute('sandbox', 'allow-scripts allow-forms');
    frame.setAttribute('title', (S.doc.web && S.doc.web.name) || '本地网页');
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.src = S.doc.web.url;
    stage.appendChild(frame);
    wv.appendChild(stage);
    D.bg.appendChild(wv);
    document.body.classList.add('web-mode');
    scaleStage();
}
