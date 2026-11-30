Unicode true
!include "MUI2.nsh"
!define AppName "Longtail Workspace"
Name "${AppName}"
OutFile "Longtail-Workspace-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\Longtail Workspace"
RequestExecutionLevel user
Icon "public\snapp-pay.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\Longtail.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_LANGUAGE "English"

Section
  SetOutPath "$INSTDIR"
  File "Longtail.exe"
  File "node.exe"
  File "package.json"
  File "hub.html"
  File "index.html"
  SetOutPath "$INSTDIR\desktop"
  File "desktop\server.mjs"
  SetOutPath "$INSTDIR\lib"
  File /r "lib\*.*"
  SetOutPath "$INSTDIR\app"
  File /r "app\*.*"
  SetOutPath "$INSTDIR\public"
  File /r "public\*.*"
  SetOutPath "$INSTDIR"
  Delete "$DESKTOP\Personal Work Hub.lnk"
  Delete "$SMPROGRAMS\Personal Work Hub\Personal Work Hub.lnk"
  Delete "$SMPROGRAMS\Personal Work Hub\Server Settings.lnk"
  RMDir "$SMPROGRAMS\Personal Work Hub"
  CreateDirectory "$SMPROGRAMS\${AppName}"
  CreateShortcut "$DESKTOP\${AppName}.lnk" "$INSTDIR\Longtail.exe" "" "$INSTDIR\public\snapp-pay.ico"
  CreateShortcut "$SMPROGRAMS\${AppName}\${AppName}.lnk" "$INSTDIR\Longtail.exe" "" "$INSTDIR\public\snapp-pay.ico"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\LongtailWorkspace" "DisplayName" "${AppName}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\LongtailWorkspace" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\${AppName}.lnk"
  Delete "$SMPROGRAMS\${AppName}\${AppName}.lnk"
  RMDir "$SMPROGRAMS\${AppName}"
  RMDir /r "$INSTDIR\desktop"
  RMDir /r "$INSTDIR\lib"
  RMDir /r "$INSTDIR\app"
  RMDir /r "$INSTDIR\public"
  Delete "$INSTDIR\Longtail.exe"
  Delete "$INSTDIR\node.exe"
  Delete "$INSTDIR\package.json"
  Delete "$INSTDIR\hub.html"
  Delete "$INSTDIR\index.html"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\LongtailWorkspace"
SectionEnd
