// Skip collecting/rebuilding node_modules inside the packaged Electron app
// because Vite already bundles all frontend dependencies into dist/ and
// electron/main.cjs only uses built-in Electron & Node APIs.
module.exports = async function () {
  return false;
};
