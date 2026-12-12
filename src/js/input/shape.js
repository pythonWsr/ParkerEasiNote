'use strict';
function shapePicker(anchor) {
    if (S.selection.object)
        commitSelection();
    if (S.tool !== 'shape') {
        S.tool = 'shape';
        setActiveToolUI();
    }
    openToolPanel('shape', anchor || D.toolbar);
}
document.addEventListener('keydown', function (e) {
    if ((e.key === 'Delete' || e.key === 'Backspace') && S.selection.object) {
        var tag = (e.target && e.target.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea')
            return;
        e.preventDefault();
        deleteSelection();
    }
});
var bibBtn = $('tool-bib');
if (bibBtn)
    bibBtn.onclick = function (e) {
        e.stopPropagation();
        if (window.EN10Board)
            EN10Board.open();
        else
            toast('板中板模块未加载', 'fa-exclamation-triangle');
    };
$('tool-select').onclick = function (e) {
    e.stopPropagation();
    /* 二级菜单：套索 / 全选本页 */
    openSubmenu(this, '<button class="sub-btn" data-sel="lasso"><i class="fas fa-draw-polygon"></i>套索选择</button>' +
        '<button class="sub-btn" data-sel="all"><i class="fas fa-object-group"></i>全选本页</button>');
    D.submenu.querySelectorAll('[data-sel]').forEach(function (b) {
        b.onclick = function (ev) {
            ev.stopPropagation();
            closeSubmenu();
            if (b.getAttribute('data-sel') === 'all') {
                selectAll();
                return;
            }
            clearSelectionAndSwitch('select');
            if (S.mode === 'ppt')
                toast('选择模式：点击幻灯片里的音频、视频即可播放或暂停', 'fa-arrow-pointer');
            else
                toast('套索选择：拖动圈选；选中后拖动移动，双指捏合缩放（也可拉四角）', 'fa-arrow-pointer');
        };
    });
};
/* 元素包围盒：笔迹按采样点 + 线宽，图片按矩形，图形按起止点 */
let shapeDrawing = null;
function startShapeDraw(type) {
    if (S.touches && S.touches.size)
        abortTouches();
    S.tool = 'shape';
    S.solidKind = isSolidKind(type) ? type : null;
    S.shapeType = S.solidKind ? 'solid' : type;
    setActiveToolUI();
    /* 面板钉在画布上时不用再提示——面板一直看得见，反复弹气泡反而挡住它 */
    if (!tpKind)
        toast('在画布上拖动绘制图形', 'fa-shapes');
    D.canvas.style.cursor = 'crosshair';
}
function shapeDown(e) {
    if (S.tool !== 'shape')
        return;
    const p = coords(e);
    if (S.solidKind) {
        shapeDrawing = {
            type: 'solid', kind: S.solidKind, x: p.x, y: p.y, w: 0, h: 0,
            rotX: -18, rotY: 32, style: S.solidStyle || 'wire', dims: S.solidDims !== false,
            vlabels: true, lockRatio: true, color: S.penColor, thickness: S.penThickness, _ox: p.x, _oy: p.y
        };
        getElements().push(shapeDrawing);
        return;
    }
    shapeDrawing = { type: 'shape', shapeType: S.shapeType, startX: p.x, startY: p.y, endX: p.x, endY: p.y, color: S.penColor, thickness: S.penThickness };
    getElements().push(shapeDrawing);
}
function shapeMove(e) {
    if (S.tool !== 'shape' || !shapeDrawing)
        return;
    const p = coords(e);
    if (shapeDrawing.type === 'solid') {
        shapeDrawing.x = Math.min(shapeDrawing._ox, p.x);
        shapeDrawing.y = Math.min(shapeDrawing._oy, p.y);
        shapeDrawing.w = Math.abs(p.x - shapeDrawing._ox);
        shapeDrawing.h = Math.abs(p.y - shapeDrawing._oy);
        redraw();
        return;
    }
    /* 正方形 / 圆形：按长边取等宽高，拖出来不会变成扁的 */
    if (S.shapeType === 'square' || S.shapeType === 'circle') {
        var dx = p.x - shapeDrawing.startX, dy = p.y - shapeDrawing.startY;
        var d = Math.max(Math.abs(dx), Math.abs(dy));
        shapeDrawing.endX = shapeDrawing.startX + (dx < 0 ? -d : d);
        shapeDrawing.endY = shapeDrawing.startY + (dy < 0 ? -d : d);
    }
    else {
        shapeDrawing.endX = p.x;
        shapeDrawing.endY = p.y;
    }
    redraw();
}
function shapeUp() {
    if (S.tool !== 'shape' || !shapeDrawing)
        return;
    if (shapeDrawing.type === 'solid') {
        if (shapeDrawing.w < 24 || shapeDrawing.h < 24) {
            shapeDrawing.w = 160;
            shapeDrawing.h = 150;
            shapeDrawing.x = shapeDrawing._ox - 80;
            shapeDrawing.y = shapeDrawing._oy - 75;
        }
        delete shapeDrawing._ox;
        delete shapeDrawing._oy;
    }
    shapeDrawing = null;
    pushHistory();
    S.tool = 'pen';
    setActiveToolUI();
    redraw();
}
