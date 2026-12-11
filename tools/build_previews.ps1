# Genera las vistas previas de los archivos descargables del sitio.
#   Word  -> primera página como imagen (Word exporta a PDF y Windows la rasteriza)
#   Excel / CSV -> primeras filas y columnas de cada hoja (con formato, negrita y relleno)
#   Power BI -> página del lienzo y tablas del modelo (desde el propio .pbix)
#   Texto (.py, .txt) -> primeras líneas
# Uso (desde la raíz del repo):  powershell -ExecutionPolicy Bypass -File tools\build_previews.ps1
# Requiere Microsoft Word y Excel instalados. Salida: data\previews\
param([string]$Only = '')
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$out = Join-Path $root 'data\previews'
New-Item -ItemType Directory -Force $out | Out-Null
Add-Type -AssemblyName System.Drawing, System.IO.Compression.FileSystem, System.Runtime.WindowsRuntime

$MAXR = 30; $MAXC = 12; $MAXS = 6

# ---------- Archivos a previsualizar ----------
$cat = [IO.File]::ReadAllText((Join-Path $root 'data\catalog.js'), [Text.Encoding]::UTF8)
$paths = [Collections.Generic.List[string]]::new()
[regex]::Matches($cat.Substring($cat.IndexOf('"files"')), '"path":\s*"([^"]+)"') | ForEach-Object { $paths.Add([regex]::Unescape($_.Groups[1].Value)) }
$g = 'Guía de modelado de datos y DAX/'
foreach ($f in 'Guía de modelado de datos y DAX.docx', 'generar_datos.py', 'valores_control.txt', 'dim_calendario.csv', 'dim_departamento.csv', 'dim_rubro.csv', 'fact_finanzas_publicas.csv', 'fact_mercado_laboral.csv', 'fact_ipc.csv') { $paths.Add($g + $f) }
$paths = $paths | Select-Object -Unique
if ($Only) { $paths = $paths | Where-Object { $_ -like "*$Only*" } }

$idxFile = Join-Path $out 'index.js'
$index = @{}
if (Test-Path $idxFile) {
  $old = [IO.File]::ReadAllText($idxFile, [Text.Encoding]::UTF8)
  $json = $old.Substring($old.IndexOf('=') + 1).Trim().TrimEnd(';')
  ($json | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $index[$_.Name] = $_.Value }
}
$md5 = [Security.Cryptography.MD5]::Create()
function IdOf([string]$p) { 'p' + (($md5.ComputeHash([Text.Encoding]::UTF8.GetBytes($p)) | Select-Object -First 6 | ForEach-Object { $_.ToString('x2') }) -join '') }
function Save-Js([string]$id, $obj) {
  $j = ConvertTo-Json -InputObject $obj -Depth 10 -Compress
  [IO.File]::WriteAllText((Join-Path $out "$id.js"), "window.FCE_PREV=window.FCE_PREV||{};window.FCE_PREV['$id']=$j;", (New-Object Text.UTF8Encoding $false))
}

# ---------- PDF -> imagen (WinRT) ----------
$null = [Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType = WindowsRuntime]
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$asTaskA = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' })[0]
function Await($op, [Type]$t) { $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); $task.Wait(); $task.Result }
$jpgCodec = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
function Pdf-ToJpg([string]$pdfPath, [string]$jpgPath, [int]$pageIndex = 0) {
  $tmpDir = Split-Path $pdfPath
  $file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($pdfPath)) ([Windows.Storage.StorageFile])
  $pdf = Await ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($file)) ([Windows.Data.Pdf.PdfDocument])
  if ($pageIndex -ge $pdf.PageCount) { return $null }
  $page = $pdf.GetPage($pageIndex)
  $folder = Await ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($tmpDir)) ([Windows.Storage.StorageFolder])
  $png = Await ($folder.CreateFileAsync('page.png', [Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
  $st = Await ($png.OpenAsync([Windows.Storage.FileAccessMode]::ReadWrite)) ([Windows.Storage.Streams.IRandomAccessStream])
  $o = New-Object Windows.Data.Pdf.PdfPageRenderOptions; $o.DestinationWidth = 1000
  $asTaskA.Invoke($null, @($page.RenderToStreamAsync($st, $o))).Wait(); $st.Dispose(); $page.Dispose()
  $img = [Drawing.Image]::FromFile($png.Path)
  $ep = New-Object Drawing.Imaging.EncoderParameters 1; $ep.Param[0] = New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality), ([long]80)
  $img.Save($jpgPath, $jpgCodec, $ep); $wh = @($img.Width, $img.Height); $img.Dispose(); $wh
}

# ---------- Utilidades de hoja ----------
function Col-Name([int]$n) { $s = ''; while ($n -gt 0) { $m = ($n - 1) % 26; $s = [char](65 + $m) + $s; $n = [int][Math]::Floor(($n - 1) / 26) }; $s }
function Hex([int]$ole) { '#{0:x2}{1:x2}{2:x2}' -f ($ole -band 255), (($ole -shr 8) -band 255), (($ole -shr 16) -band 255) }

$word = $null; $excel = $null
$tmp = Join-Path ([IO.Path]::GetTempPath()) ('fceprev_' + [guid]::NewGuid().ToString('n'))
New-Item -ItemType Directory $tmp | Out-Null
$wordHelper = Join-Path $tmp 'word_pdf.ps1'
[IO.File]::WriteAllText($wordHelper, @"
param(`$src, `$pdf)
`$before = @(Get-Process WINWORD -ErrorAction SilentlyContinue | % Id)
`$w = New-Object -ComObject Word.Application; `$mine = @(Get-Process WINWORD | ? { `$before -notcontains `$_.Id } | % Id); `$w.Visible = `$false; `$w.DisplayAlerts = 0
try { `$d = `$w.Documents.Open(`$src, `$false, `$true, `$false); `$d.ExportAsFixedFormat(`$pdf, 17, `$false, 0, 3, 1, 2); `$d.Close(0) }
finally { `$w.Quit(0); [void][Runtime.InteropServices.Marshal]::ReleaseComObject(`$w); Start-Sleep 2; if (`$mine) { Stop-Process -Id `$mine -Force -ErrorAction SilentlyContinue } }
"@, (New-Object Text.UTF8Encoding $true))
try {
  foreach ($p in $paths) {
    $full = Join-Path $root $p
    if (-not (Test-Path -LiteralPath $full)) { Write-Warning "No existe: $p"; continue }
    $id = IdOf $p; $ext = [IO.Path]::GetExtension($p).ToLower()
    Write-Host "[$ext] $p"
    try {
      switch -Regex ($ext) {
        '^\.docx?$' {

          # Nº de páginas desde docProps/app.xml (ComputeStatistics repagina todo el documento y puede colgarse)
          $pages = $null
          try {
            $z = [IO.Compression.ZipFile]::OpenRead($full)
            $ap = $z.GetEntry('docProps/app.xml')
            if ($ap) { $sr = New-Object IO.StreamReader($ap.Open()); $x = $sr.ReadToEnd(); $sr.Dispose(); if ($x -match '<Pages>(\d+)</Pages>') { $pages = [int]$Matches[1] } }
            $z.Dispose()
          } catch {}
          $pdfPath = Join-Path $tmp 'page.pdf'
          # Se exportan las dos primeras páginas. Word se ejecuta en un proceso aparte con límite de tiempo (en este proceso, con WinRT cargado, la exportación se cuelga)
          if (Test-Path $pdfPath) { Remove-Item $pdfPath -Force }
          $wp = Start-Process powershell -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$wordHelper`"", "`"$full`"", "`"$pdfPath`"" -PassThru -WindowStyle Hidden
          if (-not $wp.WaitForExit(180000)) { Stop-Process -Id $wp.Id -Force; throw 'Word no respondió en 3 minutos' }
          if (-not (Test-Path $pdfPath)) { throw 'Word no generó el PDF' }
          $wh = Pdf-ToJpg $pdfPath (Join-Path $out "$id.jpg") 0
          $imgs = @("$id.jpg")
          $jpg2 = Join-Path $out "$id-2.jpg"
          if (Test-Path $jpg2) { Remove-Item $jpg2 -Force }
          if (Pdf-ToJpg $pdfPath $jpg2 1) { $imgs += "$id-2.jpg" }
          $index[$p] = @{ id = $id; type = 'doc'; img = "$id.jpg"; imgs = $imgs; w = $wh[0]; h = $wh[1]; pages = $pages }
        }
        '^\.xlsx?$' {
          if (-not $excel) { $excel = New-Object -ComObject Excel.Application; $excel.Visible = $false; $excel.DisplayAlerts = $false; $excel.ScreenUpdating = $false }
          $wb = $excel.Workbooks.Open($full, 0, $true)
          $sheets = @(); $names = @()
          foreach ($ws in $wb.Worksheets) {
            if ($ws.Visible -ne -1) { continue }
            $names += $ws.Name
            if ($sheets.Count -ge $MAXS) { continue }
            $ur = $ws.UsedRange
            $lastR = $ur.Row + $ur.Rows.Count - 1; $lastC = $ur.Column + $ur.Columns.Count - 1
            $NR = [Math]::Min($lastR, $MAXR); $NC = [Math]::Min($lastC, $MAXC)
            $rng = $ws.Range($ws.Cells.Item(1, 1), $ws.Cells.Item($NR, $NC))
            $v2 = $rng.Value2
            $rows = @()
            for ($ri = 1; $ri -le $NR; $ri++) {
              $row = @()
              for ($ci = 1; $ci -le $NC; $ci++) {
                $cell = $ws.Cells.Item($ri, $ci)
                $t = [string]$cell.Text
                if ($t -match '^#+$') { $t = [string]$cell.Value2 }
                $o = @{ t = $t }
                $raw = if ($NR -eq 1 -and $NC -eq 1) { $v2 } else { $v2[$ri, $ci] }
                if ($raw -is [double]) { $o.n = 1 }
                if ($t -ne '') { if ($cell.Font.Bold -eq $true) { $o.b = 1 } }
                $int = $cell.Interior
                if ($int.Pattern -ne -4142 -and $int.Color -ne 16777215) { $o.f = Hex ([int]$int.Color) }
                $fc = [int]$cell.Font.Color; if ($t -ne '' -and $fc -ne 0) { $o.c = Hex $fc }
                if ($cell.MergeCells -and $cell.MergeArea.Cells.Item(1, 1).Address() -eq $cell.Address()) { $o.ms = [Math]::Min($cell.MergeArea.Columns.Count, $NC - $ci + 1) }
                elseif ($cell.MergeCells) { $o.mh = 1 }
                $row += , $o
              }
              $rows += , $row
            }
            $widths = @(); for ($ci = 1; $ci -le $NC; $ci++) { $widths += [Math]::Round([double]$ws.Columns.Item($ci).Width, 1) }
            $cols = @(); for ($ci = 1; $ci -le $NC; $ci++) { $cols += Col-Name $ci }
            $sheets += , @{ name = $ws.Name; rows = $rows; cols = $cols; widths = $widths; totalRows = $lastR; totalCols = $lastC }
          }
          $wb.Close($false)
          Save-Js $id @{ sheets = $sheets; names = $names }
          $index[$p] = @{ id = $id; type = 'sheet'; sheets = $names.Count }
        }
        '^\.csv$' {
          $lines = [IO.File]::ReadAllLines($full, [Text.Encoding]::UTF8)
          $head = $lines[0]; $sep = if (($head.Split(';').Count) -gt ($head.Split(',').Count)) { ';' } else { ',' }
          $rows = @(); $maxC = 0
          foreach ($ln in ($lines | Select-Object -First $MAXR)) {
            $cells = [regex]::Split($ln, [regex]::Escape($sep) + '(?=(?:[^"]*"[^"]*")*[^"]*$)') | ForEach-Object { $_.Trim('"') }
            $maxC = [Math]::Max($maxC, $cells.Count)
            $row = @(); $i = 0
            foreach ($t in ($cells | Select-Object -First $MAXC)) { $o = @{ t = $t }; if ($rows.Count -eq 0) { $o.b = 1; $o.f = '#e7eef9' } elseif ($t -match '^-?[\d.,]+$') { $o.n = 1 }; $row += , $o; $i++ }
            $rows += , $row
          }
          $NC = [Math]::Min($maxC, $MAXC); $cols = @(); for ($ci = 1; $ci -le $NC; $ci++) { $cols += Col-Name $ci }
          $name = [IO.Path]::GetFileNameWithoutExtension($p)
          Save-Js $id @{ sheets = @(@{ name = $name; rows = $rows; cols = $cols; widths = @(); totalRows = $lines.Count; totalCols = $maxC }); names = @($name) }
          $index[$p] = @{ id = $id; type = 'sheet'; sheets = 1 }
        }
        '^\.pbix$' {
          $z = [IO.Compression.ZipFile]::OpenRead($full)
          function Read-Entry($e) { $b = New-Object byte[] $e.Length; $s = $e.Open(); $n = 0; while ($n -lt $b.Length) { $n += $s.Read($b, $n, $b.Length - $n) }; $s.Close(); $t = [Text.Encoding]::UTF8.GetString($b); if ($t.Contains([char]0)) { $t = [Text.Encoding]::Unicode.GetString($b) }; $t.TrimStart([char]0xFEFF) }
          $pagesOut = @()
          foreach ($e in ($z.Entries | Where-Object { $_.FullName -match '^Report/definition/pages/[^/]+/page\.json$' })) {
            $pg = Read-Entry $e | ConvertFrom-Json
            $dir = $e.FullName -replace 'page\.json$', ''
            $vis = @($z.Entries | Where-Object { $_.FullName -like "$($dir)visuals/*/visual.json" }) | ForEach-Object {
              $v = Read-Entry $_ | ConvertFrom-Json
              @{ x = $v.position.x; y = $v.position.y; w = $v.position.width; h = $v.position.height; type = $v.visual.visualType }
            }
            $pagesOut += , @{ name = $pg.displayName; w = $pg.width; h = $pg.height; visuals = @($vis) }
          }
          $legacy = $z.GetEntry('Report/Layout')
          if ($legacy) {
            (Read-Entry $legacy | ConvertFrom-Json).sections | ForEach-Object {
              $vis = $_.visualContainers | ForEach-Object { $cfg = $_.config | ConvertFrom-Json; @{ x = $_.x; y = $_.y; w = $_.width; h = $_.height; type = $cfg.singleVisual.visualType } }
              $pagesOut += , @{ name = $_.displayName; w = $_.width; h = $_.height; visuals = @($vis) }
            }
          }
          $tables = @()
          $dl = $z.GetEntry('DiagramLayout')
          if ($dl) { (Read-Entry $dl | ConvertFrom-Json).diagrams[0].nodes | ForEach-Object { $tables += , @{ name = $_.nodeIndex; x = $_.location.x; y = $_.location.y; w = $_.size.width; h = $_.size.height } } }
          $z.Dispose()
          # Captura real del lienzo generada con tools\capture_pbix.ps1 (data\previews\<id>-p<n>.jpg)
          for ($n = 0; $n -lt $pagesOut.Count; $n++) {
            $cap = Join-Path $out "$id-p$($n + 1).jpg"
            if (Test-Path $cap) { $pagesOut[$n].img = "$id-p$($n + 1).jpg"; $pagesOut[$n].v = (Get-Item $cap).LastWriteTime.ToString('yyyyMMddHHmm') }
          }
          Save-Js $id @{ pages = $pagesOut; tables = $tables }
          $index[$p] = @{ id = $id; type = 'pbix'; pages = $pagesOut.Count }
        }
        '^\.(py|txt|md|json)$' {
          $lines = [IO.File]::ReadAllLines($full, [Text.Encoding]::UTF8)
          Save-Js $id @{ text = (($lines | Select-Object -First 160) -join "`n"); total = $lines.Count }
          $index[$p] = @{ id = $id; type = 'text'; lang = $ext.TrimStart('.') }
        }
        default { Write-Warning "Sin vista previa: $p" }
      }
    } catch { Write-Warning "Error en ${p} (línea $($_.InvocationInfo.ScriptLineNumber)): $($_.Exception.Message)" }
  }
} finally {
  if ($word) { $word.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($word) }
  if ($excel) { $excel.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($excel) }
  Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
}
$j = ConvertTo-Json -InputObject $index -Depth 5 -Compress
[IO.File]::WriteAllText($idxFile, "window.FCE_PREVIEWS=$j;", (New-Object Text.UTF8Encoding $false))
Write-Host "Listo: $($index.Count) vistas previas en data\previews"
