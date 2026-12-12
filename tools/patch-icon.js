/* 用纯 JS 把图标与版本信息写进 exe（Linux 上无需 wine） */
const fs = require('fs');
const path = require('path');
const { NtExecutable, NtExecutableResource, Resource, Data } = require('resedit');

const target = process.argv[2] || 'dist/win-unpacked/快捷白板.exe';
const icoPath = process.argv[3] || 'assets/icon.ico';

const exe = NtExecutable.from(fs.readFileSync(target), { ignoreCert: true });
const res = NtExecutableResource.from(exe);

/* 图标：替换 id=1 的图标组（Electron 默认图标就在这） */
const ico = Data.IconFile.from(fs.readFileSync(icoPath));
const groups = res.entries.filter((e) => e.type === 14);
const gid = groups.length ? groups[0].id : 1;
Resource.IconGroupEntry.replaceIconsForResource(res.entries, gid, 1033, ico.icons.map((i) => i.data));
groups.forEach((e) => { e.lang = 1033; });

/* 版本信息 */
let vi = Resource.VersionInfo.fromEntries(res.entries);
if (Array.isArray(vi)) vi = vi[0];
vi.setFileVersion(10, 8, 1, 0);
vi.setProductVersion(10, 8, 1, 0);
vi.setStringValues({ lang: 1033, codepage: 1200 }, {
  CompanyName: 'ParkerStudio',
  FileDescription: '快捷白板',
  FileVersion: '10.8.1',
  InternalName: 'ParkerEasiNote10',
  LegalCopyright: '© ParkerStudio 保留所有权利',
  OriginalFilename: '快捷白板.exe',
  ProductName: '快捷白板',
  ProductVersion: '10.8.1'
});
vi.outputToResourceEntries(res.entries);

res.outputResource(exe);
fs.writeFileSync(target, Buffer.from(exe.generate()));
console.log('[patch] ok', target, fs.statSync(target).size);
