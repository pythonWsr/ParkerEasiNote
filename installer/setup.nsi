; 快捷白板 安装程序
; 可选安装路径 · 检测到旧版先卸载 · 不碰 %APPDATA% 里的板书存档
Unicode true
!include "MUI2.nsh"
!include "FileFunc.nsh"

!define APP_NAME "快捷白板"
!define APP_KEY "ParkerEasiNote10"
!define APP_EXE "快捷白板.exe"

Name "${APP_NAME}"
OutFile "${OUT_FILE}"
InstallDir "$LOCALAPPDATA\Programs\${APP_KEY}"
InstallDirRegKey HKCU "Software\${APP_KEY}" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 64

!define MUI_ICON "${ICON_FILE}"
!define MUI_UNICON "${ICON_FILE}"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "欢迎安装${APP_NAME}"
!define MUI_WELCOMEPAGE_TEXT "一个 80MB 的课堂白板：全屏板书、桌面批注、板书存档。$\r$\n$\r$\n点「下一步」继续。"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES

!define MUI_FINISHPAGE_RUN "$INSTDIR\${APP_EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "立即启动${APP_NAME}"
!define MUI_FINISHPAGE_LINK "使用说明"
!define MUI_FINISHPAGE_LINK_LOCATION "$INSTDIR\使用说明.txt"
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "SimpChinese"

VIProductVersion "${APP_VERSION}.0"
VIAddVersionKey /LANG=2052 "ProductName" "${APP_NAME}"
VIAddVersionKey /LANG=2052 "FileDescription" "${APP_NAME} 安装程序"
VIAddVersionKey /LANG=2052 "FileVersion" "${APP_VERSION}"
VIAddVersionKey /LANG=2052 "ProductVersion" "${APP_VERSION}"
VIAddVersionKey /LANG=2052 "LegalCopyright" "ParkerStudio"

Section "主程序" SecMain
  SectionIn RO

  ; ---- 检测旧版：先让旧卸载器跑完，再覆盖安装 ----
  ReadRegStr $0 HKCU "Software\${APP_KEY}" "InstallDir"
  StrCmp $0 "" noOld
    IfFileExists "$0\Uninstall.exe" 0 noOld
      DetailPrint "检测到旧版本，正在卸载…"
      ExecWait '"$0\Uninstall.exe" /S _?=$0'
      Delete "$0\Uninstall.exe"
  noOld:

  SetOutPath "$INSTDIR"
  File /r "${BUILD_DIR}\*.*"

  WriteUninstaller "$INSTDIR\Uninstall.exe"

  ; ---- 注册表（卸载信息）----
  WriteRegStr HKCU "Software\${APP_KEY}" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "Software\${APP_KEY}" "Version" "${APP_VERSION}"
  !define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_KEY}"
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "${APP_NAME}"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\${APP_EXE}"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${APP_VERSION}"
  WriteRegStr HKCU "${UNKEY}" "Publisher" "ParkerStudio"
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $1 $2 $3
  IntFmt $1 "0x%08X" $1
  WriteRegDWORD HKCU "${UNKEY}" "EstimatedSize" "$1"

  ; ---- 快捷方式 ----
  CreateShortcut "$DESKTOP\${APP_NAME}.lnk" "$INSTDIR\${APP_EXE}" "" "$INSTDIR\${APP_EXE}" 0
  CreateDirectory "$SMPROGRAMS\${APP_NAME}"
  CreateShortcut "$SMPROGRAMS\${APP_NAME}\${APP_NAME}.lnk" "$INSTDIR\${APP_EXE}" "" "$INSTDIR\${APP_EXE}" 0
  CreateShortcut "$SMPROGRAMS\${APP_NAME}\卸载${APP_NAME}.lnk" "$INSTDIR\Uninstall.exe"
SectionEnd

Section "Uninstall"
  ; 结束正在运行的实例，否则文件删不掉
  ExecWait 'taskkill /F /IM "${APP_EXE}"'

  Delete "$DESKTOP\${APP_NAME}.lnk"
  Delete "$SMPROGRAMS\${APP_NAME}\${APP_NAME}.lnk"
  Delete "$SMPROGRAMS\${APP_NAME}\卸载${APP_NAME}.lnk"
  RMDir "$SMPROGRAMS\${APP_NAME}"

  RMDir /r "$INSTDIR"

  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP_KEY}"
  DeleteRegKey HKCU "Software\${APP_KEY}"

  ; 注意：这里刻意不删 %APPDATA%\${APP_KEY}
  ; 板书存档、设置、桌面批注位置都在那里，卸载不应该把老师的课弄丢
SectionEnd
