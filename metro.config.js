const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
// Native content ships as one SQLite file per sefer (scripts/pack-native.mjs).
config.resolver.assetExts.push('db')

module.exports = config
