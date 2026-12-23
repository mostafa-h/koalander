package app.koalander.widgets

import android.app.AlarmManager
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.view.View
import android.widget.RemoteViews
import java.util.Calendar
import java.util.Locale
import kotlin.math.min

/**
 * Android's own TextClock keeps the time, so nothing has to run each minute. The layout fits it to the space it gets.
 * Other styles add more of them, one over the other: fonts turn the time into dots and hands (see scripts/make-fonts.py).
 */
class ClockWidget : SizedWidget() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      NEW_DAY, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED -> refresh(context)
      else -> super.onReceive(context, intent)
    }
  }

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    super.onUpdate(context, manager, ids)
    // For the date that most styles show.
    if (WidgetConfig.load(context).clockStyle != "stacked") alarms(context).setWindow(AlarmManager.RTC, nextMidnight(), WINDOW_MS, alarm(context, NEW_DAY))
  }

  override fun onDisabled(context: Context) = alarms(context).cancel(alarm(context, NEW_DAY))

  override fun draw(context: Context, config: WidgetConfig, id: Int, widthDp: Int, heightDp: Int): RemoteViews {
    // A widget cannot be handed a font, so each has a layout of its own.
    val layout = when (config.clockFace) {
      "arizonia" -> R.layout.widget_clock_arizonia
      "imperial" -> R.layout.widget_clock_imperial
      "bitcount" -> R.layout.widget_clock_bitcount
      "koalander" -> R.layout.widget_clock_koalander
      "latin" -> R.layout.widget_clock_latin
      "persian" -> R.layout.widget_clock_persian
      else -> R.layout.widget_clock_aladin
    }
    val views = RemoteViews(context.packageName, layout)
    config.clockBackdrop.applyTo(views, context, widthDp, heightDp)
    // The digits fill what the padding leaves. A height that cannot be true for this width is not believed.
    val density = context.resources.displayMetrics.density
    val rim = if (config.clockBackdrop.surface == "clear") 4f else 12f
    fun padding(side: Int) = ((rim + (side - 2 * rim).coerceAtLeast(0f) * (1 - config.clockSize) / 2) * density).toInt()
    val across = padding(widthDp)
    val down = padding(min(heightDp, widthDp * 3 / 2))
    views.setViewPadding(R.id.face, across, down, across, down)
    // Digits of the Arabic script do not join a letter in front of them, which the other styles need.
    if (config.clockStyle == "stacked" || "%d".format(Locale.getDefault(), 0) == "\u0660") {
      views.setTextColor(R.id.time, config.clockColor)
      views.setTextColor(R.id.dots, config.dotColor)
    } else {
      style(context, views, config, widthDp - 2 * across / density, heightDp - 2 * down / density)
    }
    views.openAppOnTap(context)
    return views
  }

  private fun style(context: Context, views: RemoteViews, config: WidgetConfig, widthDp: Float, heightDp: Float) {
    val ink = config.clockColor
    // Still there to say the time aloud.
    views.setTextColor(R.id.time, Color.TRANSPARENT)
    views.setViewVisibility(R.id.dots, View.GONE)

    /** Shows the glyphs for the time that follow a letter. */
    fun clock(view: Int, letter: String, color: Int, is12: Boolean = false) {
      views.setViewVisibility(view, View.VISIBLE)
      views.setCharSequence(view, "setFormat12Hour", "'$letter'hhmm")
      views.setCharSequence(view, "setFormat24Hour", if (is12) "'$letter'hhmm" else "'$letter'HHmm")
      views.setTextColor(view, color)
    }
    fun row(letter: String, colon: Int?) {
      clock(R.id.row, letter, ink)
      if (colon == null) return
      views.setViewVisibility(R.id.dots, View.VISIBLE)
      views.setTextViewText(R.id.dots, "${letter}xxxx")
      views.setTextColor(R.id.dots, colon)
    }
    val quiet = Color.argb(90, Color.red(ink), Color.green(ink), Color.blue(ink))
    when (config.clockStyle) {
      "ring" -> { clock(R.id.mark_quiet, "F", quiet); clock(R.id.mark_accent, "R", config.dotColor); row("Q", ink) }
      "orbit" -> {
        clock(R.id.mark_quiet, "O", quiet)
        clock(R.id.mark_accent, "D", config.dotColor)
        clock(R.id.mark_top, if (config.isPersian) "P" else "N", Sketch.readableOn(config.dotColor))
        row("U", null)
      }
      "hands" -> { clock(R.id.mark_quiet, "C", quiet); clock(R.id.mark_ink, "H", ink, is12 = true); clock(R.id.mark_accent, "M", config.dotColor) }
      "week" -> row("W", config.dotColor)
      else -> row("L", config.dotColor)
    }
    val words = words(context, config, widthDp, heightDp)
    views.setViewVisibility(R.id.words, View.VISIBLE)
    views.setViewVisibility(R.id.words_accent, View.VISIBLE)
    words.applyTo(views, R.id.words, R.id.words_accent, R.id.words_top, ink, config.dotColor)
  }

  /** The date, placed around the digits. The measures match src/components/clock/TimeFace.tsx. */
  private fun words(context: Context, config: WidgetConfig, widthDp: Float, heightDp: Float): Sketch {
    val fonts = Fonts(context, config.isPersian, null)
    val today = Calendar.getInstance()
    val weekday = config.weekdays[today.get(Calendar.DAY_OF_WEEK) - 1]
    val date = config.dateOf(today)
    val short = "${config.number(date.day)} ${config.months[date.month - 1]}"
    val width = when (config.clockStyle) { "line" -> 2200f; "week" -> 1900f; else -> 1000f }
    val sketch = Sketch(context.resources.displayMetrics.density, widthDp.coerceAtLeast(20f), heightDp.coerceAtLeast(20f), width, 1000f, config.isPersian, MOST_PIXELS)
    fun lines(first: Float, second: Float, size: Float, room: Float) {
      sketch.ink.text(weekday, width / 2, first, size, fonts.strong, align = Sketch.Align.CENTER, room = room, fits = true)
      sketch.ink.text(short, width / 2, second, size, fonts.plain, align = Sketch.Align.CENTER, room = room, fits = true)
    }
    when (config.clockStyle) {
      "ring" -> lines(625f, 715f, 74f, 620f)
      "orbit" -> lines(650f, 722f, 62f, 440f)
      "hands" -> lines(690f, 762f, 58f, 480f)
      "week" -> for (i in 0 until 7) {
        val day = (today.clone() as Calendar).apply { add(Calendar.DAY_OF_MONTH, i - (today.get(Calendar.DAY_OF_WEEK) - 1 - config.weekStart + 7) % 7) }
        val x = 140f + i * 270f
        val order = Plan.key(day).compareTo(Plan.key(today))
        sketch.ink.text(config.narrowWeekdays[(config.weekStart + i) % 7], x, 620f, 78f, fonts.plain, Sketch.MUTED, Sketch.Align.CENTER)
        (if (order == 0) sketch.accent else sketch.ink).disc(x, 820f, 112f, if (order > 0) Sketch.FAINT else 255)
        (if (order == 0) sketch.top else sketch.ink).text(config.number(config.dateOf(day).day), x, 820f, 104f, fonts.strong, align = Sketch.Align.CENTER, cut = order < 0)
      }
      else -> sketch.ink.text("$weekday $short", width / 2, 850f, 160f, fonts.plain, align = Sketch.Align.CENTER, room = 1900f, fits = true)
    }
    return sketch
  }

  private companion object {
    const val MOST_PIXELS = 700 * 700
  }
}
