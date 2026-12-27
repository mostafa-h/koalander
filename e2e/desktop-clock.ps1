# Tries out the clock and the date on a real Windows desktop and prints what happened as JSON. Used by desktop-clock.js.
param([string]$Name, [switch]$OnlyList)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class Win {
  public delegate bool Visit(IntPtr window, IntPtr data);
  [StructLayout(LayoutKind.Sequential)] public struct Rect { public int Left, Top, Right, Bottom; }
  [StructLayout(LayoutKind.Sequential)] public struct Point { public int X, Y; }
  [DllImport("user32.dll")] static extern bool EnumWindows(Visit visit, IntPtr data);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr window, StringBuilder text, int size);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr window, StringBuilder text, int size);
  [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Point point);
  [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr window, uint kind);
  [DllImport("user32.dll")] public static extern IntPtr GetWindow(IntPtr window, uint kind);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr window, out Rect rect);
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr window, int x, int y, int width, int height, bool repaint);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr window);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr window);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr window, int how);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr window);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint flags, uint x, uint y, uint data, UIntPtr extra);
  [DllImport("user32.dll")] public static extern void keybd_event(byte key, byte scan, uint flags, UIntPtr extra);
  public static string Describe(IntPtr window) {
    var title = new StringBuilder(200); var kind = new StringBuilder(200);
    GetWindowText(window, title, 200); GetClassName(window, kind, 200);
    return title.Length > 0 ? title.ToString() : kind.ToString();
  }
  public static IntPtr Find(string title) {
    IntPtr found = IntPtr.Zero;
    EnumWindows((window, data) => { if (IsWindowVisible(window) && Describe(window) == title) { found = window; return false; } return true; }, IntPtr.Zero);
    return found;
  }
  /// The windows from front to back.
  public static string Order() {
    var all = new StringBuilder();
    EnumWindows((window, data) => { if (IsWindowVisible(window)) all.Append(Describe(window)).Append(IsIconic(window) ? " (minimized)" : "").Append(" | "); return true; }, IntPtr.Zero);
    return all.ToString();
  }
  public static IntPtr WindowAt(int x, int y) { return GetAncestor(WindowFromPoint(new Point { X = x, Y = y }), 2); }
  public static string At(int x, int y) { return Describe(WindowAt(x, y)); }
}
'@

# The names of the windows that can be seen.
if ($OnlyList) { [Win]::Order(); exit }

$clock = [Win]::Find('Koalander clock')
$date = [Win]::Find('Koalander date')
$calendar = [Win]::Find('Koalander')
if ($clock -eq [IntPtr]::Zero) { throw 'There is no clock window' }
if ($date -eq [IntPtr]::Zero) { throw 'There is no date window' }
if ($calendar -eq [IntPtr]::Zero) { throw 'There is no calendar window' }
$results = [ordered]@{ owner = [Win]::Describe([Win]::GetWindow($clock, 4)) }

function Get-Place($window = $clock) { $rect = New-Object Win+Rect; [void][Win]::GetWindowRect($window, [ref]$rect); $rect }
function Get-Middle($window = $clock) { $rect = Get-Place $window; @([int](($rect.Left + $rect.Right) / 2), [int](($rect.Top + $rect.Bottom) / 2)) }
function Get-Places { @(foreach ($window in $clock, $date) { $rect = Get-Place $window; "$($rect.Left) $($rect.Top) $($rect.Right - $rect.Left) $($rect.Bottom - $rect.Top)" }) }
$results['start'] = Get-Places
# What a person would see where the clock is.
function Watch([string]$step) {
  Start-Sleep -Milliseconds 1500
  $middle = Get-Middle
  $other = Get-Middle $date
  $script:results[$step] = [ordered]@{ seen = [Win]::At($middle[0], $middle[1]); dateSeen = [Win]::At($other[0], $other[1]); minimized = [Win]::IsIconic($clock); visible = [Win]::IsWindowVisible($clock); calendarMinimized = [Win]::IsIconic($calendar); front = [Win]::Describe([Win]::GetForegroundWindow()); order = [Win]::Order() }
  $area = [Windows.Forms.Screen]::PrimaryScreen.Bounds
  $picture = New-Object Drawing.Bitmap $area.Width, $area.Height
  [Drawing.Graphics]::FromImage($picture).CopyFromScreen($area.Location, [Drawing.Point]::Empty, $area.Size)
  $picture.Save("$PWD/test-results/clock-$Name-$step.png")
}
function Press-ShowDesktop {
  foreach ($key in @(@(0x5B, 0), @(0x44, 0), @(0x44, 2), @(0x5B, 2))) { [Win]::keybd_event($key[0], 0, $key[1], [UIntPtr]::Zero); Start-Sleep -Milliseconds 60 }
}

[void][Win]::ShowWindow($calendar, 6)
# GitHub's machine has a window of its own in the way.
for ($i = 0; $i -lt 5; $i++) {
  Start-Sleep -Milliseconds 500
  $middle = Get-Middle
  $other = [Win]::WindowAt($middle[0], $middle[1])
  if ($other -eq $clock -or [Win]::Describe($other) -eq 'Program Manager') { break }
  [void][Win]::ShowWindow($other, 6)
}
Watch 'desktop'

$before = Get-Place
$middle = Get-Middle
[void][Win]::SetCursorPos($middle[0], $middle[1])
Start-Sleep -Milliseconds 200
[Win]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero)
# The second start drags it back, or it would end up below a window that GitHub's machine has in the middle.
$way = if ($Name -eq 'second') { -1 } else { 1 }
for ($i = 1; $i -le 15; $i++) { Start-Sleep -Milliseconds 40; [void][Win]::SetCursorPos($middle[0] - 10 * $way * $i, $middle[1] + 6 * $way * $i) }
[Win]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero)
Watch 'dragged'
$after = Get-Place
$results['moved'] = @(($after.Left - $before.Left), ($after.Top - $before.Top))

[void][Win]::ShowWindow($calendar, 3)
[void][Win]::SetForegroundWindow($calendar)
Watch 'covered'
Press-ShowDesktop
Watch 'show-desktop'
Press-ShowDesktop
Watch 'back'
# As a person would from the taskbar.
if ([Win]::IsIconic($calendar)) { [void][Win]::ShowWindow($calendar, 9) }
[void][Win]::SetForegroundWindow($calendar)
Watch 'opened-again'
(New-Object -ComObject Shell.Application).ToggleDesktop()
Watch 'show-desktop-button'
# An empty spot of the desktop, away from the icons.
$area = [Windows.Forms.Screen]::PrimaryScreen.WorkingArea
[void][Win]::SetCursorPos($area.Right - 10, $area.Bottom - 10)
[Win]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero)
[Win]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero)
Watch 'desktop-clicked'
# Another place and size, to be found again at the next start.
$rect = Get-Place $date
[void][Win]::MoveWindow($date, $rect.Left - 20, $rect.Top + 10, $rect.Right - $rect.Left - 20, $rect.Bottom - $rect.Top - 30, $true)
Start-Sleep -Milliseconds 2000
$results['end'] = Get-Places
$results | ConvertTo-Json -Depth 4 -Compress
