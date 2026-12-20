Add-Type -AssemblyName System.Drawing

$iconDirectory = Join-Path $PSScriptRoot '..\public\icons'
New-Item -ItemType Directory -Path $iconDirectory -Force | Out-Null

foreach ($size in @(192, 512)) {
  $bitmap = [System.Drawing.Bitmap]::new($size, $size)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $scale = $size / 512.0
  $graphics.ScaleTransform([float]$scale, [float]$scale)

  $background = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
    [System.Drawing.PointF]::new(0, 0), [System.Drawing.PointF]::new(512, 512),
    [System.Drawing.Color]::FromArgb(16, 37, 62), [System.Drawing.Color]::FromArgb(4, 13, 30))
  $graphics.FillRectangle($background, 0, 0, 512, 512)

  $ring = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(228, 195, 139), 8)
  $innerRing = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(117, 221, 227), 2)
  $graphics.DrawEllipse($ring, 54, 54, 404, 404)
  $graphics.DrawEllipse($innerRing, 71, 71, 370, 370)

  $gold = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(249, 229, 190))
  $cyan = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(169, 246, 239))
  $font = [System.Drawing.Font]::new('Georgia', 228, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
  $format = [System.Drawing.StringFormat]::new()
  $format.Alignment = [System.Drawing.StringAlignment]::Center
  $format.LineAlignment = [System.Drawing.StringAlignment]::Center
  $graphics.DrawString('N', $font, $gold, [System.Drawing.RectangleF]::new(85, 76, 342, 350), $format)

  $star = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $points = [System.Drawing.PointF[]]@(
    [System.Drawing.PointF]::new(388, 73), [System.Drawing.PointF]::new(402, 111),
    [System.Drawing.PointF]::new(440, 125), [System.Drawing.PointF]::new(402, 139),
    [System.Drawing.PointF]::new(388, 177), [System.Drawing.PointF]::new(374, 139),
    [System.Drawing.PointF]::new(336, 125), [System.Drawing.PointF]::new(374, 111))
  $star.AddPolygon($points)
  $graphics.FillPath($cyan, $star)

  $path = Join-Path $iconDirectory "nova-$size.png"
  $bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $star.Dispose(); $format.Dispose(); $font.Dispose(); $gold.Dispose(); $cyan.Dispose()
  $innerRing.Dispose(); $ring.Dispose(); $background.Dispose(); $graphics.Dispose(); $bitmap.Dispose()
}
