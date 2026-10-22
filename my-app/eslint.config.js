// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'legacy/*'],
  },
  {
    rules: {
      // Las fuentes se importan por subruta (`@expo-google-fonts/<familia>/<peso>`) mediante el campo
      // "exports" del paquete; TypeScript y Metro las resuelven, pero el resolver de eslint-plugin-import no.
      'import/no-unresolved': ['error', { ignore: ['^@expo-google-fonts/'] }],
    },
  },
]);
