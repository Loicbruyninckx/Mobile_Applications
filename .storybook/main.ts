import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig } from 'vite';
import { transformAsync } from '@babel/core';
import { readFileSync } from 'fs';

// Windows geeft paden met `\`, andere systemen met `/`.
const REACT_NATIVE_PACKAGE_REGEX = /node_modules[\\/](react-native|@react-native|@expo|expo(-[a-z-]+)?)[\\/].*\.js$/;

// Kies zoals Expo eerst de webversie van een bestand. Nodig voor react-native-safe-area-context in Screen (Story_002).
const WEB_FIRST_EXTENSIONS = ['.web.tsx', '.web.ts', '.web.js', '.mjs', '.js', '.mts', '.ts', '.jsx', '.tsx', '.json'];

const babelTransformReactNative = async (code: string, filename: string): Promise<string> => {
  const result = await transformAsync(code, {
    filename,
    babelrc: false,
    configFile: false,
    sourceType: 'unambiguous',
    presets: [
      '@babel/preset-flow',
      ['@babel/preset-react', { runtime: 'automatic' }],
    ],
  });
  return result?.code ?? code;
};

const reactNativeVitePlugin = {
  name: 'react-native-node-modules',
  enforce: 'pre' as const,
  async transform(code: string, id: string) {
    if (!REACT_NATIVE_PACKAGE_REGEX.test(id)) return null;
    const transformed = await babelTransformReactNative(code, id);
    return { code: transformed };
  },
};

const reactNativeEsbuildPlugin = {
  name: 'react-native-flow-strip',
  setup(build: any) {
    build.onLoad({ filter: REACT_NATIVE_PACKAGE_REGEX }, async (args: any) => {
      const code = readFileSync(args.path, 'utf8');
      const transformed = await babelTransformReactNative(code, args.path);
      return { contents: transformed, loader: 'js' };
    });
  },
};

const config: StorybookConfig = {
  stories: ['../src/components/primitives/**/*.stories.tsx'],
  addons: [],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  viteFinal: async (baseConfig, { configType }) => {
    return mergeConfig(baseConfig, {
      // Expo vult deze waarden zelf in, Vite niet. Zonder dit crasht elke story met een Expo-pakket, zoals Icon.
      define: {
        __DEV__: JSON.stringify(configType === 'DEVELOPMENT'),
        'process.env.EXPO_OS': JSON.stringify('web'),
      },
      resolve: {
        alias: {
          'react-native': 'react-native-web',
        },
        extensions: WEB_FIRST_EXTENSIONS,
      },
      plugins: [reactNativeVitePlugin],
      esbuild: {
        jsx: 'automatic',
        jsxImportSource: 'react',
      },
      optimizeDeps: {
        esbuildOptions: {
          // De voorverwerking in ontwikkelmodus gebruikt `resolve.extensions` niet.
          resolveExtensions: WEB_FIRST_EXTENSIONS,
          plugins: [reactNativeEsbuildPlugin],
          jsx: 'automatic',
          jsxImportSource: 'react',
        },
      },
    });
  },
};

export default config;
