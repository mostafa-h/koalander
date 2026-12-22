package app.koalander.widgets

import android.content.Context
import android.widget.RemoteViews

/** Android's own TextClock keeps the time, so nothing has to run each minute. The layout fits it to the space it gets. */
class ClockWidget : SizedWidget() {
  override fun draw(context: Context, config: WidgetConfig, widthDp: Int, heightDp: Int): RemoteViews {
    val views = RemoteViews(context.packageName, if (config.isPersian) R.layout.widget_clock_persian else R.layout.widget_clock_latin)
    for ((view, color) in listOf(R.id.time to config.clockColor, R.id.dots to config.dotColor)) {
      views.setTextColor(view, color)
    }
    views.openAppOnTap(context)
    return views
  }
}
