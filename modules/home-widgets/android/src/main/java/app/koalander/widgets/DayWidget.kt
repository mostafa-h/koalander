package app.koalander.widgets

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.view.View
import android.widget.RemoteViews
import java.util.Calendar

class DayWidget : SizedWidget() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      NEW_DAY, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED -> refresh(context)
      else -> super.onReceive(context, intent)
    }
  }

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    super.onUpdate(context, manager, ids)
    // Does not wake a sleeping phone: the date is then corrected as soon as it wakes.
    alarms(context).setWindow(AlarmManager.RTC, nextMidnight(), WINDOW_MS, newDay(context))
  }

  override fun onDisabled(context: Context) = alarms(context).cancel(newDay(context))

  override fun draw(context: Context, config: WidgetConfig, widthDp: Int, heightDp: Int): RemoteViews {
    val today = Calendar.getInstance()
    val style = config.day
    val layout = when {
      config.isPersian -> if (style.toEdge) R.layout.widget_day_right_edge else R.layout.widget_day_right
      else -> if (style.toEdge) R.layout.widget_day_left_edge else R.layout.widget_day_left
    }
    val views = RemoteViews(context.packageName, layout)
    val dial = DayDial(context, config, today, widthDp, heightDp, if (style.toEdge) EDGE_DP else 0)
    views.setImageViewBitmap(R.id.dial, dial.text())
    views.setImageViewBitmap(R.id.ring, dial.ring())
    style.text?.let { views.setInt(R.id.dial, "setColorFilter", it) }
    (style.ring ?: style.text)?.let { views.setInt(R.id.ring, "setColorFilter", it) }

    views.setViewVisibility(R.id.card, if (style.surface == "clear") View.GONE else View.VISIBLE)
    views.setViewVisibility(R.id.shine, if (style.surface == "glass") View.VISIBLE else View.GONE)
    val background = style.background ?: if (style.surface == "glass") Color.WHITE else null
    background?.let { views.setInt(R.id.card, "setColorFilter", it) }
    views.setInt(R.id.card, "setImageAlpha", if (style.surface == "glass") GLASS else 255)
    val date = config.dateOf(today)
    views.setContentDescription(R.id.dial, "${config.weekdays[today.get(Calendar.DAY_OF_WEEK) - 1]} ${config.digits(date.day)} ${config.months[date.month - 1]}")
    views.openAppOnTap(context)
    return views
  }

  private fun alarms(context: Context) = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

  private fun newDay(context: Context): PendingIntent =
    PendingIntent.getBroadcast(context, 0, Intent(context, DayWidget::class.java).setAction(NEW_DAY), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

  private fun nextMidnight(): Long = Calendar.getInstance().run {
    add(Calendar.DAY_OF_MONTH, 1)
    set(Calendar.HOUR_OF_DAY, 0)
    set(Calendar.MINUTE, 0)
    set(Calendar.SECOND, 1)
    timeInMillis
  }

  private companion object {
    /** The reach of the edge layouts: the difference of their two margins, doubled. */
    const val EDGE_DP = 40
    const val GLASS = 77
    const val NEW_DAY = "app.koalander.widgets.NEW_DAY"
    /** The shortest window Android allows without a special permission. */
    const val WINDOW_MS = 10 * 60 * 1000L
  }
}
