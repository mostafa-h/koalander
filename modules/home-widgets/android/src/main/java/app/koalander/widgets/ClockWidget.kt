package app.koalander.widgets

import android.app.AlarmManager
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.os.Build
import android.text.format.DateFormat
import android.view.View
import android.widget.RemoteViews
import java.util.Calendar
import kotlin.concurrent.thread
import kotlin.math.min

/**
 * The time as a picture, drawn again every minute. Android's own TextClock would need nothing to run, but
 * a launcher shows it without our fonts, which are what places the digits (see scripts/make-fonts.py).
 */
class ClockWidget : SizedWidget() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      // Away from the main thread, where the app may be in the middle of an animation.
      MINUTE -> {
        val result: PendingResult? = goAsync()
        thread { try { refresh(context) } finally { result?.finish() } }
      }
      Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED -> refresh(context)
      else -> super.onReceive(context, intent)
    }
  }

  // One at a time, so that an older look can never be drawn over a newer one.
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = synchronized(LOCK) {
    // Does not wake a sleeping phone: the time is then corrected as soon as it wakes.
    if (keepsTime(context)) alarms(context).setExact(AlarmManager.RTC, (System.currentTimeMillis() / MINUTE_MS + 1) * MINUTE_MS, alarm(context, MINUTE))
    super.onUpdate(context, manager, ids)
  }

  override fun onDisabled(context: Context) = alarms(context).cancel(alarm(context, MINUTE))

  /** Only Android 12 lets people take this permission away. */
  private fun keepsTime(context: Context) = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms(context).canScheduleExactAlarms()

  override fun draw(context: Context, config: WidgetConfig, id: Int, widthDp: Int, heightDp: Int): RemoteViews {
    val views = RemoteViews(context.packageName, R.layout.widget_clock)
    config.clockBackdrop.applyTo(views, context, widthDp, heightDp)
    // The digits fill what the padding leaves. A height that cannot be true for this width is not believed.
    val density = context.resources.displayMetrics.density
    val rim = if (config.clockBackdrop.surface == "clear") 4f else 12f
    fun padding(side: Int) = ((rim + (side - 2 * rim).coerceAtLeast(0f) * (1 - config.clockSize) / 2) * density).toInt()
    val across = padding(widthDp)
    val down = padding(min(heightDp, widthDp * 3 / 2))
    views.setViewPadding(R.id.face, across, down, across, down)
    if (keepsTime(context)) {
      val now = Calendar.getInstance()
      views.setImageViewBitmap(R.id.clock, face(context, config, now, widthDp - 2 * across / density, heightDp - 2 * down / density))
      views.setContentDescription(R.id.clock, DateFormat.getTimeFormat(context).format(now.time))
    } else {
      views.setViewVisibility(R.id.clock, View.GONE)
      views.setViewVisibility(R.id.plain, View.VISIBLE)
      views.setTextColor(R.id.plain, config.clockColor)
    }
    views.openAppOnTap(context, "clock")
    return views
  }

  /** The layers match src/components/clock/TimeFace.tsx: texts that our fonts turn into digits, dots and hands. */
  private fun face(context: Context, config: WidgetConfig, now: Calendar, widthDp: Float, heightDp: Float): Bitmap {
    val hour = now.get(Calendar.HOUR_OF_DAY)
    val hour12 = (hour + 11) % 12 + 1
    fun digits(hour: Int) = (hour * 100 + now.get(Calendar.MINUTE)).toString().padStart(4, '0')
    val time = digits(if (DateFormat.is24HourFormat(context)) hour else hour12)
    val ink = config.clockColor
    val accent = config.dotColor
    val quiet = Color.argb(90, Color.red(ink), Color.green(ink), Color.blue(ink))
    val font = context.resources.getFont(
      when (config.clockFace) {
        "arizonia" -> R.font.clock_arizonia
        "imperial" -> R.font.clock_imperial
        "bitcount" -> R.font.clock_bitcount
        "koalander" -> R.font.clock_koalander
        "latin" -> R.font.clock_latin
        "persian" -> R.font.clock_persian
        else -> R.font.clock_aladin
      }
    )
    return words(context, config, now, widthDp, heightDp).paint(ink, accent) { canvas ->
      fun layer(font: Typeface, text: String, color: Int) =
        canvas.drawText(text, 0f, EM, Paint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply { typeface = font; textSize = EM; this.color = color })
      val marks by lazy { context.resources.getFont(R.font.clock_marks) }
      fun mark(letter: String, color: Int, digits: String = time) = layer(marks, letter + digits, color)
      fun row(letter: String, colon: Int?) {
        if (colon != null) layer(font, "${letter}xxxx", colon)
        layer(font, letter + time, ink)
      }
      when (config.clockStyle) {
        "line" -> row("L", accent)
        "ring" -> { mark("F", quiet); mark("R", accent); row("Q", ink) }
        "orbit" -> { mark("O", quiet); mark("D", accent); mark(if (config.clock.isPersian) "P" else "N", Sketch.readableOn(accent)); row("U", null) }
        "hands" -> { mark("C", quiet); mark("H", ink, digits(hour12)); mark("M", accent) }
        "week" -> row("W", accent)
        else -> row("", accent)
      }
    }
  }

  /** The date, placed around the digits. The measures match src/components/clock/TimeFace.tsx. */
  private fun words(context: Context, config: WidgetConfig, today: Calendar, widthDp: Float, heightDp: Float): Sketch {
    val fonts = Fonts(context, config.clock.isPersian, null)
    val weekday = config.clock.weekdays[today.get(Calendar.DAY_OF_WEEK) - 1]
    val date = config.clockDateOf(today)
    val short = "${config.clock.number(date.day)} ${config.clock.months[date.month - 1]}"
    val width = when (config.clockStyle) { "line" -> 2200f; "week" -> 1900f; "stacked" -> 740f; else -> 1000f }
    val sketch = Sketch(context.resources.displayMetrics.density, widthDp.coerceAtLeast(20f), heightDp.coerceAtLeast(20f), width, 1000f, config.clock.isPersian, MOST_PIXELS)
    fun lines(first: Float, second: Float, size: Float, room: Float) {
      sketch.ink.text(weekday, width / 2, first, size, fonts.strong, align = Sketch.Align.CENTER, room = room, fits = true)
      sketch.ink.text(short, width / 2, second, size, fonts.plain, align = Sketch.Align.CENTER, room = room, fits = true)
    }
    when (config.clockStyle) {
      "ring" -> lines(625f, 715f, 74f, 620f)
      "orbit" -> lines(650f, 722f, 62f, 440f)
      "hands" -> lines(690f, 762f, 58f, 480f)
      "week" -> for (i in 0 until 7) {
        val day = (today.clone() as Calendar).apply { add(Calendar.DAY_OF_MONTH, i - (today.get(Calendar.DAY_OF_WEEK) - 1 - config.clockWeekStart + 7) % 7) }
        val x = 140f + i * 270f
        val order = Plan.key(day).compareTo(Plan.key(today))
        sketch.ink.text(config.clock.narrowWeekdays[(config.clockWeekStart + i) % 7], x, 620f, 78f, fonts.plain, Sketch.MUTED, Sketch.Align.CENTER)
        (if (order == 0) sketch.accent else sketch.ink).disc(x, 820f, 112f, if (order > 0) Sketch.FAINT else 255)
        (if (order == 0) sketch.top else sketch.ink).text(config.clock.number(config.clockDateOf(day).day), x, 820f, 104f, fonts.strong, align = Sketch.Align.CENTER, cut = order < 0)
      }
      "line" -> sketch.ink.text("$weekday $short", width / 2, 850f, 160f, fonts.plain, align = Sketch.Align.CENTER, room = 1900f, fits = true)
    }
    return sketch
  }

  private companion object {
    const val MOST_PIXELS = 700 * 700
    const val MINUTE = "app.koalander.widgets.MINUTE"
    const val MINUTE_MS = 60 * 1000L
    /** The clock fonts are this high, all of it above the baseline. */
    const val EM = 1000f
    val LOCK = Any()
  }
}
