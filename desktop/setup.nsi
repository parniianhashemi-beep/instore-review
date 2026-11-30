Unicode true
Name "Personal Work Hub"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Personal Work Hub"
RequestExecutionLevel user
Icon "..\public\snapp-pay.ico"
UninstallIcon "..\public\snapp-pay.ico"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "Personal Work Hub"
VIAddVersionKey "FileDescription" "Personal Work Hub Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Personal Work Hub"

Page instfiles
UninstPage uninstConfirm
UninstPage instfiles

Section
  SetOutPath "$INSTDIR"
  File "${LAUNCHER}"
  File "..\public\snapp-pay.ico"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\Personal Work Hub"
  CreateShortcut "$DESKTOP\Personal Work Hub.lnk" "$INSTDIR\Launcher.exe" "" "$INSTDIR\snapp-pay.ico"
  CreateShortcut "$SMPROGRAMS\Personal Work Hub\Personal Work Hub.lnk" "$INSTDIR\Launcher.exe" "" "$INSTDIR\snapp-pay.ico"
  CreateShortcut "$SMPROGRAMS\Personal Work Hub\Server Settings.lnk" "$INSTDIR\Launcher.exe" "--configure" "$INSTDIR\snapp-pay.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PersonalWorkHub" "DisplayName" "Personal Work Hub"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PersonalWorkHub" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PersonalWorkHub" "DisplayIcon" "$INSTDIR\snapp-pay.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PersonalWorkHub" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\Personal Work Hub.lnk"
  Delete "$SMPROGRAMS\Personal Work Hub\Personal Work Hub.lnk"
  Delete "$SMPROGRAMS\Personal Work Hub\Server Settings.lnk"
  RMDir "$SMPROGRAMS\Personal Work Hub"
  Delete "$INSTDIR\Launcher.exe"
  Delete "$INSTDIR\snapp-pay.ico"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PersonalWorkHub"
SectionEnd
