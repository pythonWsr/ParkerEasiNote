'use strict';
var PPT_THEME_COLORS = {};
var PPT_DEFAULT_THEME = {
    dk1: '#000000', lt1: '#FFFFFF', dk2: '#44546A', lt2: '#E7E6E6',
    accent1: '#4472C4', accent2: '#ED7D31', accent3: '#A5A5A5',
    accent4: '#FFC000', accent5: '#5B9BD5', accent6: '#70AD47',
    hlink: '#0563C1', folHlink: '#954F72'
};
function getThemeColor(val) {
    var map = { tx1: 'dk1', bg1: 'lt1', tx2: 'dk2', bg2: 'lt2' };
    var key = map[val] || val;
    return PPT_THEME_COLORS[key] || PPT_DEFAULT_THEME[key] || null;
}
function hexToRgb(hex) {
    if (!hex || hex.length < 4)
        return { r: 0, g: 0, b: 0 };
    hex = hex.replace('#', '');
    if (hex.length === 3)
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    return { r: parseInt(hex.substr(0, 2), 16) || 0, g: parseInt(hex.substr(2, 2), 16) || 0, b: parseInt(hex.substr(4, 2), 16) || 0 };
}
function rgbToHsl(c) {
    var r = c.r / 255, g = c.g / 255, b = c.b / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
        var d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r)
            h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g)
            h = (b - r) / d + 2;
        else
            h = (r - g) / d + 4;
        h /= 6;
    }
    return { h: h, s: s, l: l };
}
function hslToRgb(hsl) {
    var h = hsl.h, s = hsl.s, l = hsl.l;
    if (s === 0)
        return { r: Math.round(l * 255), g: Math.round(l * 255), b: Math.round(l * 255) };
    function hue2rgb(p, q, t) {
        if (t < 0)
            t += 1;
        if (t > 1)
            t -= 1;
        if (t < 1 / 6)
            return p + (q - p) * 6 * t;
        if (t < 1 / 2)
            return q;
        if (t < 2 / 3)
            return p + (q - p) * (2 / 3 - t) * 6;
        return p;
    }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    return { r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255), g: Math.round(hue2rgb(p, q, h) * 255), b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255) };
}
function toHex2(n) { var s = n.toString(16); return s.length === 1 ? '0' + s : s; }
function rgbToHex(c) { return '#' + toHex2(c.r) + toHex2(c.g) + toHex2(c.b); }
function applyColorMods(hex, mods) {
    if (!mods || !mods.length)
        return hex;
    var rgb = hexToRgb(hex), hsl = rgbToHsl(rgb), alpha = 1;
    for (var i = 0; i < mods.length; i++) {
        var ln = getLocalName(mods[i]), val = parseInt(getAttr(mods[i], 'val'), 10);
        if (isNaN(val))
            continue;
        var frac = val / 100000;
        if (ln === 'lumMod')
            hsl.l = hsl.l * frac;
        else if (ln === 'lumOff')
            hsl.l = hsl.l + frac;
        else if (ln === 'tint')
            hsl.l = hsl.l + (1 - hsl.l) * frac;
        else if (ln === 'shade')
            hsl.l = hsl.l * (1 - frac);
        else if (ln === 'alpha')
            alpha = frac;
    }
    if (hsl.l > 1)
        hsl.l = 1;
    if (hsl.l < 0)
        hsl.l = 0;
    if (hsl.s > 1)
        hsl.s = 1;
    if (hsl.s < 0)
        hsl.s = 0;
    var res = hslToRgb(hsl);
    return alpha < 1 ? 'rgba(' + res.r + ',' + res.g + ',' + res.b + ',' + alpha + ')' : rgbToHex(res);
}
function colorFromColorElement(el) {
    if (!el)
        return null;
    var ln = getLocalName(el), base = null;
    if (ln === 'srgbClr') {
        var v = getAttr(el, 'val');
        if (v && v.length >= 6)
            base = '#' + v;
    }
    else if (ln === 'schemeClr')
        base = getThemeColor(getAttr(el, 'val'));
    else if (ln === 'sysClr') {
        var lc = getAttr(el, 'lastClr');
        base = lc ? '#' + lc : '#000000';
    }
    if (!base)
        return null;
    return applyColorMods(base, directChildren(el));
}
function colorFromSolidFill(solidFill) {
    if (!solidFill)
        return null;
    var kids = directChildren(solidFill);
    for (var i = 0; i < kids.length; i++) {
        var ln = getLocalName(kids[i]);
        if (['srgbClr', 'schemeClr', 'sysClr', 'prstClr'].indexOf(ln) > -1)
            return colorFromColorElement(kids[i]);
    }
    return null;
}
function colorFromStyleRef(style, refName) {
    if (!style)
        return undefined;
    var ref = firstDirect(style, refName);
    if (!ref)
        return undefined;
    var kids = directChildren(ref);
    for (var i = 0; i < kids.length; i++) {
        var c = colorFromColorElement(kids[i]);
        if (c)
            return c;
    }
    var idx = parseInt(getAttr(ref, 'idx'), 10);
    if (isNaN(idx))
        idx = -1;
    if (refName === 'fillRef' || refName === 'lnRef') {
        if (idx === 0)
            return null;
        if (idx >= 1 && idx <= 6)
            return getThemeColor('accent' + idx);
        return null;
    }
    if (refName === 'fontRef')
        return getThemeColor('tx1') || '#000000';
    return undefined;
}
function gradientCss(gf) {
    if (!gf)
        return null;
    var gsLst = firstDirect(gf, 'gsLst');
    if (!gsLst)
        return null;
    var gsList = directChildren(gsLst, 'gs');
    if (!gsList.length)
        return null;
    var stops = [];
    for (var i = 0; i < gsList.length; i++) {
        var pos = parseInt(getAttr(gsList[i], 'pos'), 10);
        if (isNaN(pos))
            pos = 0;
        var col = null, kids = directChildren(gsList[i]);
        for (var k = 0; k < kids.length; k++) {
            col = colorFromColorElement(kids[k]);
            if (col)
                break;
        }
        if (!col)
            col = '#cccccc';
        stops.push(col + ' ' + (pos / 1000).toFixed(1) + '%');
    }
    if (stops.length === 1)
        stops.push(stops[0]);
    var lin = firstDirect(gf, 'lin');
    var ang = lin ? (parseInt(getAttr(lin, 'ang'), 10) || 0) / 60000 : 90;
    /* DrawingML 角度自 3 点钟方向顺时针；CSS 自 12 点钟方向顺时针 */
    var deg = (ang + 90) % 360;
    return 'linear-gradient(' + deg.toFixed(1) + 'deg, ' + stops.join(', ') + ')';
}
function resolveFill(spPr, style) {
    if (spPr) {
        if (firstDirect(spPr, 'noFill'))
            return { color: null };
        var sf = firstDirect(spPr, 'solidFill');
        if (sf) {
            var c = colorFromSolidFill(sf);
            if (c)
                return { color: c };
        }
        var gf = firstDirect(spPr, 'gradFill');
        if (gf) {
            var gcss = gradientCss(gf);
            if (gcss)
                return { color: null, gradient: gcss };
            var gs = firstByLocalName(gf, 'gs');
            if (gs) {
                var gsf = firstDirect(gs, 'solidFill');
                if (gsf) {
                    var gc = colorFromSolidFill(gsf);
                    if (gc)
                        return { color: gc };
                }
            }
        }
        if (firstDirect(spPr, 'blipFill') || firstDirect(spPr, 'pattFill'))
            return { color: null };
    }
    var sc = colorFromStyleRef(style, 'fillRef');
    if (sc === null)
        return { color: null };
    if (sc !== undefined)
        return { color: sc };
    return { color: null };
}
function resolveLine(spPr, style) {
    var result = { color: null, width: 0, dash: 'solid' };
    if (spPr) {
        var ln = firstDirect(spPr, 'ln');
        if (ln) {
            if (firstDirect(ln, 'noFill'))
                return result;
            var w = parseInt(getAttr(ln, 'w'), 10);
            if (w > 0)
                result.width = emuToPx(w);
            var sf = firstDirect(ln, 'solidFill');
            if (sf) {
                var c = colorFromSolidFill(sf);
                if (c)
                    result.color = c;
            }
            var pd = firstDirect(ln, 'prstDash');
            if (pd) {
                var pv = getAttr(pd, 'val') || 'solid';
                if (pv === 'dot' || pv === 'sysDot')
                    result.dash = 'dotted';
                else if (pv === 'dash' || pv === 'lgDash' || pv === 'dashDot' || pv === 'lgDashDot' || pv === 'sysDash')
                    result.dash = 'dashed';
                else
                    result.dash = 'solid';
            }
            if (!result.color) {
                var lc2 = colorFromStyleRef(style, 'lnRef');
                if (lc2 && lc2 !== null) {
                    result.color = lc2;
                    if (result.width <= 0)
                        result.width = 1;
                }
            }
            return result;
        }
    }
    var lc = colorFromStyleRef(style, 'lnRef');
    if (lc && lc !== null) {
        result.color = lc;
        if (result.width <= 0)
            result.width = 1;
    }
    return result;
}
