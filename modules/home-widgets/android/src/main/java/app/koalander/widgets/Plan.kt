package app.koalander.widgets

import org.json.JSONObject
import java.util.Calendar

/** An event or occasion as the app words it for one day. */
class Plan(
  val title: String,
  val isOccasion: Boolean,
  /** When it happens, in words. */
  val time: String,
  /** The start in parts, to be set large. Left out for what has no start on that day. */
  val hour: String?,
  val minute: String,
  val half: String,
  /** The moment from which it no longer matters. */
  val ends: Long?,
) {
  companion object {
    fun parse(json: JSONObject) = Plan(
      json.getString("title"), json.optBoolean("isOccasion"), json.optString("time"),
      json.optString("hour").ifEmpty { null }, json.optString("minute"), json.optString("half"),
      if (json.isNull("ends")) null else json.getLong("ends"),
    )

    fun key(day: Calendar) = "%d-%02d-%02d".format(java.util.Locale.ROOT, day.get(Calendar.YEAR), day.get(Calendar.MONTH) + 1, day.get(Calendar.DAY_OF_MONTH))
  }
}
