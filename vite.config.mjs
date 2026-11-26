import { defineConfig } from 'vite';

/**
 * 让打包出来的 index.html 双击就能打开，不必先起服务器：
 * 1. 打包成一段普通 <script>（配合下面的 iife 输出），不用 ES 模块；样式表引用去掉 crossorigin。
 * 2. 把应用脚本挪到 </body> 之前。Vite 默认把非模块的打包脚本放进 <head> 且不带 defer，
 *    普通脚本一读到就执行，那时 <body> 还没解析出来，页面数据脚本 public/data.js 也排在它后面。
 */
function openByDoubleClick() {
  return {
    name: 'teyvat-birthday:open-by-double-click',
    // 只在打包时生效：开发服务器走的是页面底部的模块脚本，没有这个步骤
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const out = html
          .replace(/<script type="module" crossorigin src=/g, '<script src=')
          .replace(/<link rel="stylesheet" crossorigin href=/g, '<link rel="stylesheet" href=');
        const tag = /<script src="\.\/assets\/[^"]+\.js"(?: crossorigin)?><\/script>\s*/.exec(out);
        if (!tag) throw new Error('[open-by-double-click] 产物里没找到打包出来的应用脚本');
        return out.replace(tag[0], '').replace('</body>', `    ${tag[0].trim()}\n  </body>`);
      },
    },
  };
}

export default defineConfig({
  base: './',
  esbuild: { jsx: 'automatic' },
  plugins: [openByDoubleClick()],
  server: { host: '127.0.0.1', port: 8766, strictPort: true },
  preview: { host: '127.0.0.1', port: 8767, strictPort: true },
  build: {
    outDir: 'dist',
    modulePreload: { polyfill: false },
    rollupOptions: {
      output: { format: 'iife', inlineDynamicImports: true },
    },
  },
});
