/**
 * dsh-theme-endfield — Edge Intelligence Theme (browser client bundle)
 * 还原自《明日方舟：终末地》（Arknights: Endfield）官网的「工业编辑风」。
 * 参考：https://endfield.hypergryph.com
 *
 * Client 半部：
 *   1) theme.overrideTokens —— 覆盖主题令牌（亮/暗双色），映射终末地官网色板；
 *   2) insertCss —— 注入字体栈、强调色、直角化、去蓝、hover 反色等全局样式。
 *      （动态插件环境走 styles.insert；安装为独立 bundle 时把样式表放进
 *      document.adoptedStyleSheets —— 见该函数上方「WHERE THE SHEET HAS TO LIVE」。）
 *   3) 设置页「终末地主题设置」—— 设置项按四组分类（主题 / 背景 / 动画 / 娱乐），
 *      默认值 / 语义标记通过 DSH 的设置命名空间随 profile 落盘。DSH 0.1.7-rc.1 起
 *      走 client `ctx.configForms`（host index.js 导出的 volatile `Config`，命名空间
 *      = profile entry id `theme-endfield`）；旧版 DSH 回落到 `ctx.settingsScope`
 *      （host 的 `ctx.settings.register('dsh-theme-endfield', …)`）。文案跟随 DSH
 *      的语言设置。不再使用 localStorage：见本文 apply() 顶部
 *      「Durable preference store」注释。
 *
 * 文档：README.md 为索引；设计语言见 docs/design-language.md，
 * 各开关行为见 docs/features.md，实现决策与实测数据见 docs/engineering-notes.md。
 *
 * 由 dsh-client-modules 以 /plugins/theme-endfield/client.js 形式加载；
 * 通过 `dsh plugin --profile web add github:ymh0000123/dsh-theme-endfield` 安装挂载。
 */
window.__ModuleLoader__.load({
	id: "dsh-theme-endfield",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

/* ---------- Build marker: new code must be able to displace old CSS ----------
   The page-level idempotency flag (window.__dshThemeEndfieldApplied) exists
   because the installed bundle is mounted twice on some boots (boot loader +
   cordis composition); only the first mount may own tokens and the sheet.

   A BOOLEAN flag cannot tell those duplicate mounts apart from a REBUILD
   SWAP: dsh-client-modules puts changed bundles into a live tab through its
   rebuilt()/HMR hook, i.e. the module is re-evaluated in a page that already
   ran the previous build, without our dispose ever running. That page carries
   the flag but the OLD stylesheet, so a plain `if (flag) return` froze the tab
   on the previous CSS forever — 「代码明明改了，页面还是老样子」, with no error
   anywhere and no amount of reloading-by-hand in between.

   So the flag is paired with this marker. The window property is written ONLY
   by this build; a pre-marker build wrote the flag alone, which makes "flag set
   but no marker" the exact signature of a stale swap and lets apply() fall
   through and re-install. The marker also rides in the sheet as a comment, so
   which build is mounted can be read straight out of devtools. Bump it whenever
   the stylesheet changes. */
const SHEET_MARKER = 'endfield-build/2026-10-06-darker-dim'

/* WHERE THE SHEET HAS TO LIVE.
   The app ships its own CSS as ~240 <style> tags that the module loader appends to
   <head> as each client module evaluates. A theme mounted early appends its own tag
   BEFORE those, so every rule the theme and the app both declare at the same
   specificity loses to the app: panel fills, card borders, dialog surfaces and
   button chrome fall back to the stock look, while the parts the theme owns through
   variables (paper colour, palette accents, the contour canvases) stay themed. On
   DSH 0.3.0-rc.1 a cold boot reproduces exactly that — apply() ran with 11 style
   tags in <head>, the theme's tag landed at index 25 of a final 264 — and a hot
   reload "fixed" it only because the same CSS then landed last. 0.2 never showed
   it because the bundle was evaluated after the app had styled itself.

   FIX: install the CSS as a CONSTRUCTED sheet in `document.adoptedStyleSheets`.
   Measured in Chromium: adopted sheets are ordered after every document <style>
   regardless of insertion order, so a tag appended later still loses to them. That
   removes "must be inserted last" from the contract, which no plugin can guarantee.
   The <style> channel stays as the fallback for a realm without constructable
   stylesheets, and the dynamic Cordis runner keeps its `styles.insert` channel. */
const OWN_SHEET_FLAG = 'dsh-theme-endfield'

function isOwnSheet(sheet) {
  try { return !!sheet && sheet.__dshThemeEndfield === OWN_SHEET_FLAG } catch (e) { return false }
}

function makeConstructedSheet(css) {
  try {
    if (typeof CSSStyleSheet !== 'function') return null
    const sheet = new CSSStyleSheet()
    if (typeof sheet.replaceSync !== 'function') return null
    sheet.replaceSync(css)
    sheet.__dshThemeEndfield = OWN_SHEET_FLAG
    /* The build marker used to ride in the sheet only as a CSS comment; a constructed
       sheet keeps no comments in cssRules, so it also carries the marker as a plain
       property. Same purpose: "which build is mounted" is readable from the console. */
    sheet.__dshThemeEndfieldBuildMarker = SHEET_MARKER
    return sheet
  } catch (e) { return null }
}

/* Drop a theme sheet an earlier build left on the page, from either channel. A
   stale swap must replace the sheet, never stack a second one. */
function dropOwnSheets() {
  try {
    document.querySelectorAll('style[data-plugin="dsh-theme-endfield"]').forEach((old) => old.remove())
  } catch (e) { /* no inspectable DOM (tests, non-browser host): nothing to clean */ }
  try {
    const list = document.adoptedStyleSheets
    if (!list || typeof list.length !== 'number') return
    const kept = Array.prototype.filter.call(list, (sheet) => !isOwnSheet(sheet))
    if (kept.length !== list.length) document.adoptedStyleSheets = kept
  } catch (e) { /* realm without adoptedStyleSheets */ }
}

function insertCss(css) {
  // Dynamic Cordis runner provides the `styles` global; standalone bundle does not.
  if (typeof styles !== 'undefined' && styles && typeof styles.insert === 'function') {
    return styles.insert(css)
  }
  // Idempotency: the installed bundle can be applied more than once (boot loader +
  // cordis composition both mount it). Never stack duplicate theme stylesheets.
  dropOwnSheets()
  const sheet = makeConstructedSheet(css)
  if (sheet !== null) {
    try {
      document.adoptedStyleSheets = [...Array.prototype.slice.call(document.adoptedStyleSheets || []), sheet]
      return () => {
        try {
          document.adoptedStyleSheets = Array.prototype.slice.call(document.adoptedStyleSheets || [])
            .filter((kept) => kept !== sheet)
        } catch (e) { /* document already gone */ }
      }
    } catch (e) { /* assignment refused: use the tag instead */ }
  }
  const el = document.createElement('style')
  el.setAttribute('data-plugin', 'dsh-theme-endfield')
  el.textContent = css
  document.head.appendChild(el)
  return () => {
    if (el.parentNode) el.parentNode.removeChild(el)
  }
}

function apply(ctx) {    // Idempotency: the installed bundle can be applied more than once (boot loader +
    // cordis composition both mount it). Only the first application owns tokens/styles;
    // duplicate overrideTokens would replace the layer and break the toggle's dispose.
    // The flag is RELEASED by the run's dispose (see the ctx.effect cleanup below), so
    // a dispose followed by a re-apply in the same page session mounts the theme again
    // instead of staying dead until a hard reload.
    if (typeof window !== 'undefined' && window.__dshThemeEndfieldApplied) {
      // Same build mounted again (boot loader + cordis composition): the first
      // mount owns tokens/styles, so leave it alone. A DIFFERENT build means this
      // module was swapped into a live tab by the rebuilt()/HMR path without a
      // dispose: the old sheet is still mounted and the flag would freeze the tab
      // on the old CSS. Drop that stale sheet and fall through to a fresh apply.
      if (window.__dshThemeEndfieldBuild === SHEET_MARKER) return
      try { dropOwnSheets() } catch (e) { /* no inspectable DOM (tests, non-browser host): nothing to clean */ }
    }
    // Claim the flag only once the theme service is actually there: a boot order where
    // it is still missing must not lock the flag in place and kill every later apply.
    const theme = ctx.get('theme')
    if (theme === undefined) return
    if (typeof window !== 'undefined') {
      window.__dshThemeEndfieldApplied = true
      window.__dshThemeEndfieldBuild = SHEET_MARKER
    }
