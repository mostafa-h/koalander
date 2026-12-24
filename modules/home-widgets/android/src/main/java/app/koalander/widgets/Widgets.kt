package app.koalander.widgets

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.widget.RemoteViews
import java.util.Calendar

/** A widget that is drawn to fit its size, upright and sideways. */
abstract class SizedWidget : AppWidgetProvider() {
  protected companion object {
    const val NEW_DAY = "app.koalander.widgets.NEW_DAY"
    /** The shortest window Android allows without a special permission. */
    const val WINDOW_MS = 10 * 60 * 1000L
  }

  protected abstract fun draw(context: Context, config: WidgetConfig, id: Int, widthDp: Int, heightDp: Int): RemoteViews

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val config = WidgetConfig.load(context)
    for (id in ids) {
      val size = manager.getAppWidgetOptions(id)
      val info = manager.getAppWidgetInfo(id) ?: continue
      val density = context.resources.displayMetrics.density
      fun option(key: String, fallbackPx: Int) = size.getInt(key).takeIf { it > 0 } ?: (fallbackPx / density).toInt()
      // Android reports the upright size as narrowest and tallest, and the sideways one the other way around.
      val upright = draw(context, config, id, option(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, info.minWidth), option(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, info.minHeight))
      val sideways = draw(context, config, id, option(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, info.minWidth), option(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, info.minHeight))
      manager.updateAppWidget(id, RemoteViews(sideways, upright))
    }
  }

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) = onUpdate(context, manager, intArrayOf(id))

  fun refresh(context: Context) {
    val manager = AppWidgetManager.getInstance(context)
    val ids = manager.getAppWidgetIds(ComponentName(context, javaClass))
    if (ids.isNotEmpty()) onUpdate(context, manager, ids)
  }

  protected fun alarms(context: Context) = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

  protected fun alarm(context: Context, action: String): PendingIntent =
    PendingIntent.getBroadcast(context, 0, Intent(context, javaClass).setAction(action), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

  protected fun nextMidnight(): Long = Calendar.getInstance().run {
    add(Calendar.DAY_OF_MONTH, 1)
    set(Calendar.HOUR_OF_DAY, 0)
    set(Calendar.MINUTE, 0)
    set(Calendar.SECOND, 1)
    timeInMillis
  }

  protected fun RemoteViews.openAppOnTap(context: Context, tab: String) {
    // Opens the widget's own page: see src/app/clock.tsx. The app has only this scheme, so nothing else can answer.
    val open = appIntent(context)?.setAction(Intent.ACTION_VIEW)?.setData(Uri.parse("koalander://clock?tab=$tab")) ?: return
    setOnClickPendingIntent(android.R.id.background, PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
  }
}

/** Opens the app itself, not one of its icons: those come and go with the chosen color. */
internal fun appIntent(context: Context): Intent? = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
  val entry = component ?: return@apply
  @Suppress("DEPRECATION")
  context.packageManager.getActivityInfo(entry, 0).targetActivity?.let { setClassName(entry.packageName, it) }
}
