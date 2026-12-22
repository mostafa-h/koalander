package app.koalander.widgets

import android.content.Context
import android.util.TypedValue
import android.widget.RemoteViews

/** Android's own TextClock keeps the time, so nothing has to run each minute. */
class ClockWidget : SizedWidget() {
  override fun draw(context: Context, config: WidgetConfig, widthDp: Int, heightDp: Int): RemoteViews {
    val views = RemoteViews(context.packageName, if (config.isPersian) R.layout.widget_clock_persian else R.layout.widget_clock_latin)
    // The face is as tall as its text size and FACE_WIDTH times as wide.
    val size = minOf(widthDp / FACE_WIDTH, heightDp.toFloat()) * 0.96f
    for ((view, color) in listOf(R.id.time to config.clockColor, R.id.dots to config.dotColor)) {
      views.setTextViewTextSize(view, TypedValue.COMPLEX_UNIT_DIP, size)
      views.setTextColor(view, color)
    }
    views.openAppOnTap(context)
    return views
  }

  private companion object {
    const val FACE_WIDTH = 0.74f
  }
}
