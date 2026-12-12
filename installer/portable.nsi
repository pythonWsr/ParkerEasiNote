; ============================================================
;  快捷白板 · 免安装单文件版
;  第一次双击：解压到 %LOCALAPPDATA%\ParkerEasiNote10\app 并启动
;  之后双击：秒开（直接在 .onInit 里拉起已解压的程序，不闪窗口）
; ============================================================
Unicode true
SetCompressor /SOLID lzma
SetCompressorDictSize 64

!ifndef BUILD_DIR
  !define BUILD_DIR "dist/win-unpacked"
!endif
!ifndef OUT_FILE
  !define OUT_FILE "dist/快捷白板.exe"
!endif
!ifndef ICON_FILE
  !define ICON_FILE "assets/icon.ico"
!endif
!define APP_VER "10.8.1"

Name "快捷白板"
OutFile "${OUT_FILE}"
Icon "${ICON_FILE}"
RequestExecutionLevel user
ShowInstDetails nevershow
AutoCloseWindow true
XPStyle on
BrandingText "ParkerStudio · 快捷白板"

VIProductVersion "10.8.1.0"
VIAddVersionKey /LANG=2052 "ProductName" "快捷白板"
VIAddVersionKey /LANG=2052 "FileDescription" "快捷白板 · 免安装版"
VIAddVersionKey /LANG=2052 "CompanyName" "ParkerStudio"
VIAddVersionKey /LANG=2052 "LegalCopyright" "© ParkerStudio 保留所有权利"
VIAddVersionKey /LANG=2052 "FileVersion" "10.8.1"
VIAddVersionKey /LANG=2052 "ProductVersion" "10.8.1"

Var AppRoot
Var AppExe
Var VerFile
Var Tries
Var Busy
Var Ready

Function .onInit
  StrCpy $AppRoot "$LOCALAPPDATA\ParkerEasiNote10"
  StrCpy $AppExe "$AppRoot\app\快捷白板.exe"
  StrCpy $VerFile "$AppRoot\app.ver"
  StrCpy $Busy "0"
  StrCpy $Ready "0"

  Call CheckBusy
  StrCmp $Busy "1" 0 notBusy
    Call WaitOther
    Quit

  notBusy:
  Call CheckInstalled
  StrCmp $Ready "1" 0 done
    Exec '"$AppExe"'
    Quit

  done:
FunctionEnd

Function CheckBusy
  System::Call 'kernel32::CreateMutex(i 0, i 0, t "ParkerEasiNote10_Portable_Mutex") p .r1 ?e'
  System::Call 'kernel32::GetLastError() i .r2'
  StrCmp $r2 "183" 0 done
  StrCpy $Busy "1"
  done:
FunctionEnd

Function CheckInstalled
  ClearErrors
  FileOpen $0 "$VerFile" r
  IfErrors notOk
  FileRead $0 $1
  FileClose $0
  StrCmp $1 "${APP_VER}" 0 notOk
  StrCpy $Ready "1"
  Goto done
  notOk:
  StrCpy $Ready "0"
  done:
FunctionEnd

Function WaitOther
  StrCpy $Tries 0
  loop:
    IfFileExists "$VerFile" 0 more
      Sleep 400
      Exec '"$AppExe"'
      Quit
    more:
    Sleep 250
    IntOp $Tries $Tries + 1
    IntCmp $Tries 160 loop loop
FunctionEnd

Page instfiles

Section "Main"
  DetailPrint "正在准备快捷白板…"
  RMDir /r "$AppRoot\app"
  CreateDirectory "$AppRoot\app"
  SetOutPath "$AppRoot\app"
  File /r "${BUILD_DIR}\*.*"
  FileOpen $0 "$VerFile" w
  FileWrite $0 "${APP_VER}"
  FileClose $0

  DetailPrint "正在启动…"
  Exec '"$AppExe"'
SectionEnd
