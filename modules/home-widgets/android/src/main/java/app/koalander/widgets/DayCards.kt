package app.koalander.widgets

import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import android.widget.RemoteViewsService
import java.util.Calendar

/** The cards of the day widget when it is swiped: today first, then the days ahead, then those behind. */
class DayCards : RemoteViewsService() {
  override fun onGetViewFactory(intent: Intent): RemoteViewsFactory =
    Cards(applicationContext, intent.getIntExtra(WIDTH, 200), intent.getIntExtra(HEIGHT, 200))

  class Cards(private val context: Context, private val widthDp: Int, private val heightDp: Int) : RemoteViewsFactory {
    private var config = WidgetConfig.load(context)
    private var today = Calendar.getInstance()
    /** Android allows a widget pictures of six bytes for each pixel of the screen, all cards together. Each card has two, of one byte. */
    private val maxPixels = context.resources.displayMetrics.run { widthPixels * heightPixels } * 3 / 2 / count

    override fun onCreate() = Unit
    override fun onDestroy() = Unit
    override fun onDataSetChanged() {
      config = WidgetConfig.load(context)
      today = Calendar.getInstance()
    }

    override fun getCount() = 2 * REACH + 1
    /** The stack loops, so the last card lies just before the first. */
    fun offsetAt(position: Int) = if (position <= REACH) position else position - count

    override fun getViewAt(position: Int): RemoteViews {
      val day = (today.clone() as Calendar).apply { add(Calendar.DAY_OF_MONTH, offsetAt(position)) }
      return DayWidget.card(context, config, day, widthDp, heightDp, maxPixels = maxPixels).apply { setOnClickFillInIntent(android.R.id.background, Intent()) }
    }

    override fun getLoadingView() = RemoteViews(context.packageName, if (config.day.style != "dial") R.layout.widget_day_plain else if (config.isPersian) R.layout.widget_day_right else R.layout.widget_day_left)
    override fun getViewTypeCount() = 3
    override fun getItemId(position: Int) = position.toLong()
    override fun hasStableIds() = true
  }

  companion object {
    const val WIDTH = "width"
    const val HEIGHT = "height"
    const val REACH = 7
  }
}
