package app.koalander.widgets

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.os.Build
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class HomeWidgetsModule : Module() {
  private val context: Context
    get() = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("HomeWidgets")

    Function("configure") { json: String ->
      WidgetConfig.save(context, json)
      ClockWidget().refresh(context)
      DayWidget().refresh(context)
    }

    Function("canAdd") { Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && AppWidgetManager.getInstance(context).isRequestPinAppWidgetSupported }

    // Android asks the person before anything is placed.
    Function("add") { kind: String ->
      val widget = if (kind == "clock") ClockWidget::class.java else DayWidget::class.java
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && AppWidgetManager.getInstance(context).requestPinAppWidget(ComponentName(context, widget), null, null)
    }
  }
}
