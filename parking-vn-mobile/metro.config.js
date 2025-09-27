const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Enable web support and fix React Native web compatibility
config.resolver.alias = {
  ...(config.resolver.alias || {}),
  'react-native$': 'react-native-web'
};

config.resolver.platforms = ['web', 'ios', 'android', 'native'];

module.exports = config;