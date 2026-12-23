package app.koalander.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.os.Bundle
import android.widget.RemoteViews

/** A widget that is drawn to fit its size, upright and sideways. */
abstract class SizedWidget : AppWidgetProvider() {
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

  protected fun RemoteViews.openAppOnTap(context: Context) {
    val open = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return
    setOnClickPendingIntent(android.R.id.background, PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
  }
}
