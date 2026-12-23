package app.koalander.widgets

import android.content.Context
import android.widget.RemoteViews
import kotlin.math.min

/** Android's own TextClock keeps the time, so nothing has to run each minute. The layout fits it to the space it gets. */
class ClockWidget : SizedWidget() {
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
    for ((view, color) in listOf(R.id.time to config.clockColor, R.id.dots to config.dotColor)) {
      views.setTextColor(view, color)
    }
    config.clockBackdrop.applyTo(views, context, widthDp, heightDp)
    // The digits fill what the padding leaves. A height that cannot be true for this width is not believed.
    val density = context.resources.displayMetrics.density
    val rim = if (config.clockBackdrop.surface == "clear") 4f else 12f
    fun padding(side: Int) = ((rim + (side - 2 * rim).coerceAtLeast(0f) * (1 - config.clockSize) / 2) * density).toInt()
    val across = padding(widthDp)
    val down = padding(min(heightDp, widthDp * 3 / 2))
    views.setViewPadding(R.id.face, across, down, across, down)
    views.openAppOnTap(context)
    return views
  }
}
