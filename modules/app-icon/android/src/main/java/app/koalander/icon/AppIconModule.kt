package app.koalander.icon

import android.app.Activity
import android.app.Application
import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.os.Bundle
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Changes the icon in the launcher once the app is left, because Android may close an app whose icon changes. */
class AppIconModule : Module() {
  private var wanted: String? = null
  private val app: Application?
    get() = appContext.reactContext?.applicationContext as? Application

  private val onLeave = object : Application.ActivityLifecycleCallbacks {
    override fun onActivityStopped(activity: Activity) {
      if (!activity.isChangingConfigurations) wanted?.let { AppIcons.choose(activity, it) }
    }

    override fun onActivityCreated(activity: Activity, state: Bundle?) = Unit
    override fun onActivityStarted(activity: Activity) = Unit
    override fun onActivityResumed(activity: Activity) = Unit
    override fun onActivityPaused(activity: Activity) = Unit
    override fun onActivitySaveInstanceState(activity: Activity, state: Bundle) = Unit
    override fun onActivityDestroyed(activity: Activity) = Unit
  }

  override fun definition() = ModuleDefinition {
    Name("AppIcon")
    OnCreate { app?.registerActivityLifecycleCallbacks(onLeave) }
    OnDestroy { app?.unregisterActivityLifecycleCallbacks(onLeave) }
    Function("choose") { icon: String -> wanted = icon }
  }
}

/** Each icon is a launcher entry of its own, made by app.plugin.js. Exactly one of them is on. */
object AppIcons {
  const val PREFIX = "app.koalander.icon."

  fun choose(context: Context, icon: String) {
    val packages = context.packageManager
    @Suppress("DEPRECATION")
    val entries = packages.getPackageInfo(context.packageName, PackageManager.GET_ACTIVITIES or PackageManager.MATCH_DISABLED_COMPONENTS)
      .activities.orEmpty().filter { it.name.startsWith(PREFIX) }
    if (entries.none { it.name == PREFIX + icon }) return
    // The new one first, so that there is never a moment without any.
    for (entry in entries.sortedByDescending { it.name == PREFIX + icon }) {
      val name = ComponentName(context.packageName, entry.name)
      val isOn = when (packages.getComponentEnabledSetting(name)) {
        PackageManager.COMPONENT_ENABLED_STATE_DEFAULT -> entry.enabled
        else -> packages.getComponentEnabledSetting(name) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED
      }
      val shouldBeOn = entry.name == PREFIX + icon
      if (isOn == shouldBeOn) continue
      packages.setComponentEnabledSetting(name, if (shouldBeOn) PackageManager.COMPONENT_ENABLED_STATE_ENABLED else PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
    }
  }
}
