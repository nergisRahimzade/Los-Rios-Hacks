/** Next.js turns image imports into addresses. Node can't, so in tests an image is just nothing. */
for (const type of [".png", ".svg", ".webp"]) {
  require.extensions[type] = (module) => {
    module.exports = {};
  };
}
