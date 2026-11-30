Unicode true
!define AppName "Longtail Workspace"
Name "${AppName}"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Personal Work Hub"
RequestExecutionLevel user
Icon "..\public\snapp-pay.ico"
UninstallIcon "..\public\snapp-pay.ico"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${AppName}"
VIAddVersionKey "FileDescription" "${AppName} Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "${AppName}"

Page instfiles
UninstPage uninstConfirm
UninstPage instfiles

Section
  SetOutPath "$INSTDIR"
  File "${LAUNCHER}"
  File "..\public\snapp-pay.ico"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  Delete "$DESKTOP\Personal Work Hub.lnk"
  Delete "$SMPROGRAMS\Personal Work Hub\Personal Work Hub.lnk"
  Delete "$SMPROGRAMS\Personal Work Hub\Server Settings.lnk"
  RMDir "$SMPROGRAMS\Personal Work Hub"
  CreateDirectory "$SMPROGRAMS\${AppName}"
  CreateShortcut "$DESKTOP\${AppName}.lnk" "$INSTDIR\Launcher.exe" "" "$INSTDIR\snapp-pay.ico"
  CreateShortcut "$SMPROGRAMS\${AppName}\${AppName}.lnk" "$INSTDIR\Launcher.exe" "" "$INSTDIR\snapp-pay.ico"
  CreateShortcut "$SMPROGRAMS\${AppName}\Server Settings.lnk" "$INSTDIR\Launcher.exe" "--configure" "$INSTDIR\snapp-pay.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PersonalWorkHub" "DisplayName" "${AppName}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PersonalWorkHub" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PersonalWorkHub" "DisplayIcon" "$INSTDIR\snapp-pay.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PersonalWorkHub" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\${AppName}.lnk"
  Delete "$SMPROGRAMS\${AppName}\${AppName}.lnk"
  Delete "$SMPROGRAMS\${AppName}\Server Settings.lnk"
  RMDir "$SMPROGRAMS\${AppName}"
  Delete "$INSTDIR\Launcher.exe"
  Delete "$INSTDIR\snapp-pay.ico"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PersonalWorkHub"
SectionEnd
