const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-sqlite runs on WebAssembly in browsers and in the Windows app.
config.resolver.assetExts.push('wasm');
// Rust build output is large and changes while Metro is watching.
config.resolver.blockList = [config.resolver.blockList].flat().filter(Boolean).concat(/src-tauri[\\/]target[\\/].*/);

module.exports = config;
