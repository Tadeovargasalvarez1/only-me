const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Solo para la vista previa web: expo-sqlite necesita wasm y SharedArrayBuffer.
config.resolver.assetExts.push('wasm');
// Evita que la app se congele en Safari al guardar: el porqué está en ese archivo.
config.resolver.resolveRequest = (context, name, platform) => {
  const patched = name === './wa-sqlite/AccessHandlePoolVFS' && /expo-sqlite[\\/]web[\\/]worker\.ts$/.test(context.originModulePath);
  return patched ? { type: 'sourceFile', filePath: path.join(__dirname, 'src/lib/sqliteFiles.web.js') } : context.resolveRequest(context, name, platform);
};
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  middleware(req, res, next);
};

module.exports = config;
