# Captura el lienzo de cada informe de Power BI para la vista previa de la web.
# Abre cada .pbix en Power BI Desktop, ajusta la página a la ventana, captura solo la página
# del informe (sin cinta ni paneles) y la guarda como data\previews\<id>-p1.jpg.
# Luego ejecute:  powershell -File tools\build_previews.ps1 -Only .pbix
# Requiere Power BI Desktop. No modifica los .pbix (se cierran sin guardar).
param([string]$Only = '')
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing, UIAutomationClient, UIAutomationTypes
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class PbiWin {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint f);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
}
"@
[PbiWin]::SetProcessDPIAware() | Out-Null
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'data\previews'
$md5 = [Security.Cryptography.MD5]::Create()
function IdOf([string]$p) { 'p' + (($md5.ComputeHash([Text.Encoding]::UTF8.GetBytes($p)) | Select-Object -First 6 | ForEach-Object { $_.ToString('x2') }) -join '') }
$jpgCodec = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }

function Invoke-Button($rootEl, [scriptblock]$pred) {
  $c = New-Object Windows.Automation.PropertyCondition([Windows.Automation.AutomationElement]::ControlTypeProperty, [Windows.Automation.ControlType]::Button)
  $b = $rootEl.FindAll([Windows.Automation.TreeScope]::Descendants, $c) | Where-Object { & $pred $_ } | Select-Object -First 1
  if ($b) { try { $b.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke(); return $true } catch { } }
  $false
}
function Lum($c) { 0.299 * $c.R + 0.587 * $c.G + 0.114 * $c.B }

$files = Get-ChildItem -Path $root -Recurse -Filter *.pbix | Where-Object { $_.FullName -like "*$Only*" }
foreach ($f in $files) {
  $rel = $f.FullName.Substring($root.Length + 1).Replace('\', '/')
  $id = IdOf $rel
  Write-Host "[pbix] $rel"
  $before = @(Get-Process PBIDesktop, msmdsrv -ErrorAction SilentlyContinue | ForEach-Object Id)
  Start-Process -FilePath $f.FullName
  $p = $null; $t0 = Get-Date
  while (((Get-Date) - $t0).TotalSeconds -lt 300) {
    $p = Get-Process PBIDesktop -ErrorAction SilentlyContinue | Where-Object { $before -notcontains $_.Id -and $_.MainWindowTitle -like "*$($f.BaseName)*" } | Select-Object -First 1
    if ($p) { break }; Start-Sleep 2
  }
  if (-not $p) { Write-Warning "Power BI no abrió $rel"; continue }
  try {
    Start-Sleep 20                                    # dejar que carguen el modelo y los objetos visuales
    $p.Refresh(); $h = $p.MainWindowHandle            # la ventana principal reemplaza a la de inicio
    [PbiWin]::ShowWindow($h, 3) | Out-Null           # maximizar
    Start-Sleep 10
    $ui = [Windows.Automation.AutomationElement]::FromHandle($h)
    Invoke-Button $ui { param($e) $e.Current.AutomationId -eq 'fitToPageButton' } | Out-Null
    Start-Sleep 12
    $r = New-Object PbiWin+RECT; [PbiWin]::GetWindowRect($h, [ref]$r) | Out-Null
    $bmp = New-Object Drawing.Bitmap ($r.R - $r.L), ($r.B - $r.T)
    $g = [Drawing.Graphics]::FromImage($bmp); $hdc = $g.GetHdc(); [PbiWin]::PrintWindow($h, $hdc, 2) | Out-Null; $g.ReleaseHdc($hdc); $g.Dispose()

    # Localizar el área del lienzo: izquierda = borde del riel de vistas (#e1dfdd), derecha = borde
    # de los paneles (#b3b3b3), arriba = fin de la cinta (#fafafa), abajo = barra de pestañas (#f3f2f1).
    # Con "Ajustar a la página" la página 16:9 ocupa todo el alto o todo el ancho y queda centrada.
    $W = $bmp.Width; $H = $bmp.Height; $ym = [int]($H * 0.55)
    $is = { param($c, [int]$hex) $c.R -eq (($hex -shr 16) -band 255) -and $c.G -eq (($hex -shr 8) -band 255) -and $c.B -eq ($hex -band 255) }
    $railX = 0; for ($x = 20; $x -lt 200; $x++) { if (& $is $bmp.GetPixel($x, $ym) 0xe1dfdd) { $railX = $x; break } }
    $paneX = $W - 1; for ($x = [int]($W * 0.5); $x -lt $W; $x++) { if (& $is $bmp.GetPixel($x, $ym) 0xb3b3b3) { $paneX = $x; break } }
    $cx = $railX + 3
    $ctop = 0; for ($y = 120; $y -lt $H / 2; $y++) { if (-not (& $is $bmp.GetPixel($cx, $y) 0xfafafa) -and (& $is $bmp.GetPixel($cx, $y - 1) 0xfafafa)) { $ctop = $y } }
    $cbot = 0; for ($y = [int]($H * 0.6); $y -lt $H; $y++) { if (& $is $bmp.GetPixel($cx, $y) 0xf3f2f1) { $cbot = $y; break } }
    $cl = $railX + 1; $cw = $paneX - $cl; $ch = $cbot - $ctop
    if ($cw / $ch -gt 16 / 9) { $ph = $ch; $pw = [int][Math]::Round($ch * 16 / 9); $left = $cl + [int](($cw - $pw) / 2); $top = $ctop }
    else { $pw = $cw; $ph = [int][Math]::Round($cw * 9 / 16); $left = $cl; $top = $ctop + [int](($ch - $ph) / 2) }
    $right = $left + $pw - 1; $bottom = $top + $ph
    Write-Host "  página: x=$left..$right y=$top..$bottom ($pw x $ph)"
    $crop = $bmp.Clone((New-Object Drawing.Rectangle $left, $top, $pw, $ph), $bmp.PixelFormat); $bmp.Dispose()
    $ep = New-Object Drawing.Imaging.EncoderParameters 1; $ep.Param[0] = New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality), ([long]85)
    $crop.Save((Join-Path $out "$id-p1.jpg"), $jpgCodec, $ep); $crop.Dispose()
  } finally {
    $p.CloseMainWindow() | Out-Null
    if (-not $p.WaitForExit(30000)) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue }
    Start-Sleep 3
    Get-Process PBIDesktop, msmdsrv -ErrorAction SilentlyContinue | Where-Object { $before -notcontains $_.Id } | Stop-Process -Force -ErrorAction SilentlyContinue
  }
}
Write-Host 'Listo.'
