package app.koalander.widgets

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.view.View
import android.widget.RemoteViews
import java.util.Calendar

class DayWidget : SizedWidget() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      TURN -> turn(context, intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0), intent.getIntExtra(DAYS, 0))
      NEW_DAY, RETURN, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED -> {
        Turns.clear(context)
        refresh(context)
      }
      PLAN_OVER -> refresh(context)
      else -> super.onReceive(context, intent)
    }
  }

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    super.onUpdate(context, manager, ids)
    val config = WidgetConfig.load(context)
    // Does not wake a sleeping phone: the date is then corrected as soon as it wakes.
    alarms(context).setWindow(AlarmManager.RTC, nextMidnight(), WINDOW_MS, alarm(context, NEW_DAY))
    config.nextEnd()?.let { alarms(context).setWindow(AlarmManager.RTC, it, WINDOW_MS, alarm(context, PLAN_OVER)) } ?: alarms(context).cancel(alarm(context, PLAN_OVER))
  }

  override fun onDisabled(context: Context) {
    alarms(context).cancel(alarm(context, NEW_DAY))
    alarms(context).cancel(alarm(context, RETURN))
    alarms(context).cancel(alarm(context, PLAN_OVER))
    Turns.clear(context)
  }

  private fun turn(context: Context, id: Int, days: Int) {
    Turns.add(context, id, days)
    onUpdate(context, AppWidgetManager.getInstance(context), intArrayOf(id))
    // A widget left on another day would soon be mistaken for today.
    if (Turns.of(context, id) != 0) alarms(context).set(AlarmManager.RTC, System.currentTimeMillis() + Turns.LASTS_MS, alarm(context, RETURN))
  }

  override fun draw(context: Context, config: WidgetConfig, id: Int, widthDp: Int, heightDp: Int): RemoteViews {
    if (config.day.style != "dial" && config.day.pages) return pages(context, config, id, widthDp, heightDp)
    if (config.day.style != "dial") return card(context, config, day(0), widthDp, heightDp).apply { openAppOnTap(context, "day") }
    val offset = Turns.of(context, id)
    val views = card(context, config, day(offset), widthDp, heightDp, if (config.day.toEdge) EDGE_DP else 0, offset != 0)
    views.openAppOnTap(context, "day")

    views.setViewVisibility(R.id.zones, View.VISIBLE)
    // In a narrow widget the dial is lower than the widget, and the zones move together with its dates.
    val spare = (heightDp - minOf(heightDp.toFloat(), widthDp * DayDial.HEIGHT / DayDial.WIDTH)) / 2 * context.resources.displayMetrics.density
    views.setViewPadding(R.id.zones, 0, spare.toInt(), 0, spare.toInt())
    // The names beside the dial lead back to today as well: they say so while it is turned.
    for ((zone, days) in ZONES) {
      if (days == 0 && offset == 0) continue
      views.turnOnTap(context, config, id, zone, days, offset)
    }
    return views
  }

  /** One card at a time: its sides lead to the day before and after, and its middle opens the app or, on another day, leads back. */
  private fun pages(context: Context, config: WidgetConfig, id: Int, widthDp: Int, heightDp: Int): RemoteViews {
    val offset = Turns.of(context, id)
    val views = card(context, config, day(offset), widthDp, heightDp)
    views.openAppOnTap(context, "day")
    views.setViewVisibility(R.id.pager, View.VISIBLE)
    val left = if (config.isPersian) 1 else -1
    views.turnOnTap(context, config, id, R.id.left, left, offset)
    views.turnOnTap(context, config, id, R.id.right, -left, offset)
    if (offset == 0) return views
    views.turnOnTap(context, config, id, R.id.middle, 0, offset)
    // Room for the way back, which also tells that this is not today.
    val density = context.resources.displayMetrics.density
    val rim = (DayFaces.PADDING_DP * density).toInt()
    for (picture in listOf(R.id.dial, R.id.ring, R.id.top)) views.setViewPadding(picture, rim, rim, rim, (BACK_DP * density).toInt())
    views.setViewVisibility(R.id.back, View.VISIBLE)
    views.setTextViewText(R.id.back, "↺ ${config.today}")
    config.day.text?.let { views.setTextColor(R.id.back, it) }
    return views
  }

  private fun RemoteViews.turnOnTap(context: Context, config: WidgetConfig, id: Int, zone: Int, days: Int, offset: Int) {
    setContentDescription(zone, if (days == 0) config.today else config.describe(day(offset + days)))
    val intent = Intent(context, DayWidget::class.java).setAction(TURN).setData(Uri.parse("koalander-widget:$id/$zone"))
      .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id).putExtra(DAYS, days)
    setOnClickPendingIntent(zone, PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
  }

  companion object {
    /** The reach of the edge layouts: the difference of their two margins, doubled. */
    private const val EDGE_DP = 40
    /** The space below the card for the way back to today. */
    private const val BACK_DP = 30f
    /** Keeps the pictures well within what Android accepts from a widget. */
    private const val MOST_PIXELS = 900 * 900
    private const val PLAN_OVER = "app.koalander.widgets.PLAN_OVER"
    private const val TURN = "app.koalander.widgets.TURN"
    private const val RETURN = "app.koalander.widgets.RETURN"
    private const val DAYS = "days"
    private val ZONES = listOf(R.id.before2 to -2, R.id.before1 to -1, R.id.center to 0, R.id.after1 to 1, R.id.after2 to 2, R.id.aside to 0)

    private fun day(offset: Int) = Calendar.getInstance().apply { add(Calendar.DAY_OF_MONTH, offset) }

    /** One day in the chosen style. */
    fun card(context: Context, config: WidgetConfig, day: Calendar, widthDp: Int, heightDp: Int, edgeDp: Int = 0, isTurned: Boolean = false): RemoteViews {
      val style = config.day
      if (style.style != "dial") {
        val sketch = DayFaces(context, config, day, widthDp, heightDp, MOST_PIXELS).draw()
        return RemoteViews(context.packageName, R.layout.widget_day_plain).apply {
          sketch.applyTo(this, R.id.dial, R.id.ring, R.id.top, style.text, style.ring ?: style.accent)
          style.backdrop.applyTo(this, context, widthDp, heightDp)
          setContentDescription(R.id.dial, config.describeWithPlans(day))
        }
      }
      val layout = when {
        config.isPersian -> if (edgeDp > 0) R.layout.widget_day_right_edge else R.layout.widget_day_right
        else -> if (edgeDp > 0) R.layout.widget_day_left_edge else R.layout.widget_day_left
      }
      val views = RemoteViews(context.packageName, layout)
      val dial = DayDial(context, config, day, widthDp, heightDp, edgeDp, isTurned, MOST_PIXELS)
      views.setImageViewBitmap(R.id.dial, dial.text())
      views.setImageViewBitmap(R.id.ring, dial.ring())
      style.text?.let { views.setInt(R.id.dial, "setColorFilter", it) }
      (style.ring ?: style.text)?.let { views.setInt(R.id.ring, "setColorFilter", it) }
      style.backdrop.applyTo(views, context, widthDp, heightDp)
      views.setContentDescription(R.id.dial, config.describeWithPlans(day))
      return views
    }
  }
}

/** How many days each widget is turned away from today. */
private object Turns {
  const val LASTS_MS = 5 * 60 * 1000L
  private const val FARTHEST = 366

  private fun file(context: Context) = context.getSharedPreferences("home_widget_turns", Context.MODE_PRIVATE)

  fun of(context: Context, id: Int): Int {
    val since = System.currentTimeMillis() - file(context).getLong("at$id", 0)
    return if (since in 0 until LASTS_MS) file(context).getInt("days$id", 0) else 0
  }

  /** No days at all means back to today. */
  fun add(context: Context, id: Int, days: Int) {
    val next = if (days == 0) 0 else (of(context, id) + days).coerceIn(-FARTHEST, FARTHEST)
    file(context).edit().putInt("days$id", next).putLong("at$id", System.currentTimeMillis()).commit()
  }

  fun clear(context: Context) = file(context).edit().clear().apply()
}
