const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const icons = require('../../assets/icons.json');

const isLauncher = (filter) => filter.category?.some((c) => c.$['android:name'] === 'android.intent.category.LAUNCHER');

/** Moves the app's place in the launcher from its activity to one alias per icon. Only the first is on after installing. */
module.exports = (config) =>
  withAndroidManifest(config, (mod) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(mod.modResults);
    activity['intent-filter'] = activity['intent-filter']?.filter((filter) => !isLauncher(filter));
    app['activity-alias'] = icons.map(({ id }, index) => ({
      $: {
        'android:name': `app.koalander.icon.${id}`,
        'android:targetActivity': '.MainActivity',
        'android:exported': 'true',
        'android:enabled': String(index === 0),
        // The first is the app's own icon.
        ...(index > 0 && { 'android:icon': `@mipmap/icon_${id}`, 'android:roundIcon': `@mipmap/icon_${id}` }),
      },
      'intent-filter': [{ action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }], category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }] }],
    }));
    return mod;
  });
