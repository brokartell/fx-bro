# Stellt den Update-Fehler „Die alten Anwendungsdateien konnten nicht deinstalliert werden …: 2“ nach:
# FX Bro wird installiert, eine Programmdatei ist gesperrt (wie bei einem Virenscanner, der sie gerade prüft),
# dann läuft das Update wie bei der automatischen Aktualisierung (--updated /S).
# Der Installer (build/installer.nsh) muss trotzdem ohne Fehlermeldung durchlaufen.
# Übernommen aus Pixel Bro, wo dieser Fehler gefunden und behoben wurde.
$ErrorActionPreference = 'Stop'
$newSetup = (Resolve-Path 'dist/FX-Bro-Setup.exe').Path

function Get-InstallDir {
  foreach ($root in 'HKCU:', 'HKLM:') {
    $key = Get-ChildItem "$root\Software\Microsoft\Windows\CurrentVersion\Uninstall" -ErrorAction SilentlyContinue |
      Where-Object { (Get-ItemProperty $_.PSPath -ErrorAction SilentlyContinue).DisplayName -like 'FX Bro*' } |
      Select-Object -First 1
    if ($key) {
      $p = Get-ItemProperty $key.PSPath
      if ($p.InstallLocation) { return $p.InstallLocation.Trim('"') }
      if ($p.UninstallString) { return Split-Path ($p.UninstallString -replace '^"([^"]+)".*$', '$1') }
    }
  }
  return $null
}

function Stop-FxBro {
  Get-Process | Where-Object { $_.ProcessName -like 'FX Bro*' -or $_.ProcessName -like 'old-uninstaller*' -or $_.ProcessName -like 'Un_*' } |
    Stop-Process -Force -ErrorAction SilentlyContinue
}

function Test-LockedUpdate($setup, $label, $timeoutSec) {
  Write-Host "--- $label ---"
  Write-Host '1) Installation (still, nur für mich)'
  $p = Start-Process $setup -ArgumentList '/S', '/currentuser' -PassThru -Wait
  $dir = Get-InstallDir
  # Manchmal laufen noch Reste (abgebrochener Installer, Deinstaller-Kopie) –
  # dann stürzt der nächste stille Installer sofort ab. Aufräumen und bis zu 3× erneut versuchen.
  for ($try = 2; $try -le 4 -and (!$dir -or !(Test-Path (Join-Path $dir 'FX Bro.exe'))); $try++) {
    Write-Host "   Kein Ergebnis (Code $($p.ExitCode)) – räume auf und versuche es erneut ($try. Versuch)"
    Get-Process | Where-Object { $_.ProcessName -match 'FX Bro|Un_|nsis|Setup' } |
      ForEach-Object { Write-Host "     läuft noch: $($_.ProcessName) ($($_.Id))"; Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue }
    Get-ChildItem $env:TEMP -Filter '~nsu*' -Directory -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
    Get-ChildItem $env:TEMP -Filter 'ns*.tmp' -Directory -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 10
    $p = Start-Process $setup -ArgumentList '/S', '/currentuser' -PassThru -Wait
    $dir = Get-InstallDir
  }
  Write-Host "   Exit-Code: $($p.ExitCode) · Ordner: $dir"
  if (!$dir -or !(Test-Path (Join-Path $dir 'FX Bro.exe'))) { throw "FX Bro wurde nicht installiert" }

  $locked = Join-Path $dir 'resources\app.asar'
  Write-Host "2) Datei sperren (wie ein Virenscanner): $locked"
  $job = Start-Job -ScriptBlock {
    param($f, $sec)
    # Lesen erlaubt, Verschieben/Löschen nicht – genau das lässt den alten Deinstaller abbrechen
    $h = [System.IO.File]::Open($f, 'Open', 'Read', 'Read')
    Start-Sleep -Seconds $sec
    $h.Close()
  } -ArgumentList $locked, 25
  Start-Sleep -Seconds 3

  Write-Host '3) Update wie bei der automatischen Aktualisierung (--updated /S)'
  $u = Start-Process $setup -ArgumentList '--updated', '/S' -PassThru
  $finished = $u.WaitForExit($timeoutSec * 1000)
  if (!$finished) {
    Stop-Process -Id $u.Id -Force -ErrorAction SilentlyContinue
    Get-Process | Where-Object { $_.ProcessName -match 'Setup|Un_' } | Stop-Process -Force -ErrorAction SilentlyContinue
    Stop-FxBro
  }
  Receive-Job $job -Wait -AutoRemoveJob -ErrorAction SilentlyContinue | Out-Null
  $result = if ($finished) { "beendet mit Code $($u.ExitCode)" } else { "HÄNGT (Fehlermeldung wartet auf OK)" }
  Write-Host "   Ergebnis: $result"
  return @{ Finished = $finished; ExitCode = $(if ($finished) { $u.ExitCode } else { -1 }); Dir = $dir }
}

function Remove-FxBro($dir) {
  Stop-FxBro
  $un = Get-ChildItem $dir -Filter 'Uninstall*.exe' -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($un) { Start-Process $un.FullName -ArgumentList '/S', '/currentuser' -Wait -ErrorAction SilentlyContinue }
  # Der NSIS-Deinstaller kopiert sich selbst und läuft im Hintergrund weiter – warten, bis er wirklich fertig ist
  for ($i = 0; $i -lt 60; $i++) {
    $busy = Get-Process | Where-Object { $_.ProcessName -like 'Un_*' -or $_.ProcessName -like 'Uninstall*' -or $_.ProcessName -like 'FX Bro*' }
    if (!$busy -and !(Get-InstallDir)) { break }
    Start-Sleep -Seconds 1
  }
  Stop-FxBro
  Remove-Item $dir -Recurse -Force -ErrorAction SilentlyContinue
  Start-Sleep -Seconds 2
}

# Update mit dem neu gebauten Installer
$b = Test-LockedUpdate $newSetup 'Neuer Installer' 180
if (!$b.Finished) { throw 'FEHLER: Update mit neuem Installer hängt – Meldung kommt noch' }
if ($b.ExitCode -ne 0) { throw "FEHLER: Update mit neuem Installer beendet mit Code $($b.ExitCode)" }
if (!(Test-Path (Join-Path $b.Dir 'FX Bro.exe')) -or !(Test-Path (Join-Path $b.Dir 'resources\app.asar'))) {
  throw 'FEHLER: Programmdateien fehlen nach dem Update'
}
Write-Host 'OK: Update trotz gesperrter Datei ohne Fehlermeldung durchgelaufen'
