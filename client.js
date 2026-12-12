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

    /* ---------- Durable preference store (replaces localStorage) ----------
       The theme's switches used to persist through `localStorage`, which DSH
       Desktop broke on every restart: Desktop binds a fresh random localhost
       port per launch, so the origin (and thus the browser storage scope)
       changed and the saved settings silently reset to defaults.

       The durable authority is DSH's own settings service, and DSH 0.1.7-rc.1
       moved it once more. The whole pre-0.1.7 seam — a host
       `ctx.settings.register(namespace, schema)` persisted by
       `@deepseek-ai/dsh-settings-file` to `<dshHome>/settings.yaml`, mirrored
       to the browser as the `ctx.settingsScope` service — is GONE: the package
       is not in the distribution any more, `settings.yaml` is not the settings
       carrier, and the client has no `settingsScope` service at all.

       What replaced it (see index.js for the host side):

         host    the plugin entry exports a schemastery `Config` whose fields
                 are `.volatile()`. `ctx.settings` projects it into a form and
                 persists user edits into the PROFILE PATCH
                 (<profile>/cordis.patch.yml) through `ctx.configEditor`,
                 i.e. a path owned by DSH and independent of the web origin.
         client  `ctx.get('configForms')` — the settings domain's shared-form
                 service — `.get(<profile entry id>)` returns that entry's
                 ConfigForm: getSnapshot() / subscribe() / set() / unset() /
                 mutate().

       The namespace is now the PROFILE ENTRY ID, not a plugin-chosen string:
       this package's cordis.patch.yml inserts `id: theme-endfield`, and
       index.js exports that same id as SETTINGS_ENTRY. Both halves still speak
       the old namespace string for the legacy fallback and as the prefix of
       every UI key in the tables below.

       Older hosts (<= 0.1.5-rc.2) keep the old seam, which this file still
       binds when no `configForms` service exists — see the transport-selection
       note further down. Either way the values live host-side, so:

         dsh web     (browser, fixed loopback port)  -> host persistence
         DSH Desktop (browser, random loopback port) -> host persistence

       Both are loopback pages, so DSH resolves the connection to 'host' mode
       and the values land on disk; a change of port does not move them because
       nothing lives in browser storage any more. (0.2.1-rc.2 removed the `mode`
       field from the form snapshot entirely — writes then always ride
       `remote.settings.mutate()` to the Host document, so "is this page
       loopback?" is no longer a question that generation can answer or needs.)

       Value model. Namespace fields are the tails of the old localStorage keys
       and are stored as the same strings, so the semantics (and any older
       <settings.yaml> section from a prior build) keep scanning identically:
         default-ON switches store  '1'  and read as  !== '0'
         default-OFF switches store '0'  and read as  === '1'
         palette/radius/fps/speed  store one of their documented literals.
       FIELD_DEFAULTS is the shipped fallback and mirrors index.js.

       Resilience. Before the transport hands us a section (boot), or in an
       environment with neither settings service at all (an out-of-DSH page,
       in-process tests), the store falls back to FIELD_DEFAULTS overlaid with
       any in-page overrides made this session. Writes are committed to the
       settings transport only when it is ready + writable; otherwise they are
       kept session-local so toggles still work in place but do not persist
       (there is no durable backend to persist to — and no localStorage). */
    /* DSH 0.1.7-rc.1 settings namespace: the profile entry id of this plugin's
       row (index.js SETTINGS_ENTRY, cordis.patch.yml `id: theme-endfield`).
       `configForms.get()` is keyed by exactly that string. */
    const PREFS_ENTRY = 'theme-endfield'
    /* Pre-0.1.7 namespace string. Still the prefix of every UI key in the
       tables below, and the namespace the legacy `settingsScope` bind asks
       for — so it stays even though the modern transport never uses it. */
    const PREFS_NS = 'dsh-theme-endfield'
    const PREFS_FIELD_DEFAULTS = {
      enabled: '1',
      palette: 'valley',
      radius: 'square',
      glass: 'off',
      contour: '0',
      contourAnim: '1',
      contourFps: '24',
      contourSpeed: '2',
      contourRenderer: 'canvas',
      contourScrollPause: '1',
      contourTrail: '0',
      /* 输出滚动动画 —— default ON: it changes nothing about what the app decides
         (the read-back stays exact) and only softens the streaming pin, so it is a
         pure improvement for a feature whose whole point is that the output was
         hard to read while it streamed. See 23-scroll-anim.js. */
      scrollAnim: '1',
      scrollAnimLevel: 'standard',
      watermark: '1',
      watermarkPersist: '0',
      loader: '0',
      thunder: '0',
      thunderAnim: '0',
      /* 播报词。空串 = 沿用内置文案（「任务开始」/「任务完成」），这样升级本身
         不会改变任何人的界面。底部那行字母是固定装饰，没有字段。 */
      thunderStartText: '',
      thunderDoneText: '',
      /* 顶部余额胶囊 — opt-in, like thunder: a fixed capsule at the top center
         of the frame showing the account balance, fed by the host-side
         /theme-endfield/balance route. Ships OFF so an upgrade never adds a
         floating element the user did not ask for. */
      balanceCapsule: '0',
      /* 渠道额度胶囊的右侧百分比读数选「已用」还是「剩余」——两个值都有真实语义，
         不存在默认就错的答案，所以默认 remaining（与左侧主数字的剩余额度语义一致，
         也与 features.md 的字段表一致）。仅影响 credits 模式的右侧百分比槽位。 */
      creditDisplay: 'remaining',
      /* 余额胶囊的停靠位 —— center（顶部居中）| left（靠左）| right（靠右）。
         仅当胶囊开启时有意义：选择靠边停靠可让开侧边栏与顶部工具栏的交叠区。 */
      balanceCapsulePosition: 'center',
      /* 防遮挡的两个子开关 —— 侧边栏展开自动隐藏 / 指针靠近自动隐藏。
         侧栏展开是主要遮挡源但属于「用户主动打开」的动作，默认关；指针靠近
         则在用户不知情时收起内容，默认开。用户抱怨的遮挡由 hover-hide 兜底，
         单独关掉其中一个的出口保留在这里（开关语义不一致是有意的：
         sidebarHide 读 === '1'，hoverHide 读 !== '0'，见 11-prefs-fields.js）。 */
      balanceCapsuleSidebarHide: '0',
      balanceCapsuleHoverHide: '1',
      /* 音频通知 (host half: lib/audio.js). Two live slots — the prompt that
         starts a turn and the final answer that ends one. `audioAttention` and
         `audioTurnFail` are 预留: the sounds and switches ship, the triggers do
         not, and the settings rows say so.

         The MASTER switch ships OFF (opt-in), mirroring index.js FIELD_DEFAULTS
         and lib/audio.js FALLBACK: an install that upgrades into this feature
         must not start making noise by itself. The per-slot switches stay ON, so
         turning the master on is what starts the sound. */
      audioEnabled: '0',
      audioVolume: '100',
      audioBoot: '1',
      audioTurnStart: '1',
      audioTurnDone: '1',
      audioAttention: '1',
      audioTurnFail: '1',
      audioDebounceMs: '2500',
      audioSoundDir: '',
      audioHumanOnly: '1',
      audioDiag: '0',
    }
    /* Convert a namespaced storage key tail to the camelCase field the settings
       schema declares (index.js FIELD_DEFAULTS). A build that derived the field
       by stripping the namespace prefix instead left a compound name in its
       kebab-case spelling, so this conversion is also the read migration for any
       key the explicit table below does not list. */
    const prefsFieldFromKey = (rawKey) => {
      const prefix = PREFS_NS + '-'
      const tail = rawKey.indexOf(prefix) === 0 ? rawKey.slice(prefix.length) : rawKey
      return tail.replace(/-([a-z0-9])/g, (_, ch) => ch.toUpperCase())
    }
    /* Which schema field each UI/store key names. The left half is the key the
       theme's own code has always used (the localStorage-era name, which the
       settings rows, locales and tests all still speak); the right half is the
       field the HOST registered in its schema (index.js FIELD_DEFAULTS — the
       only names a scope.set can actually store).

       THEY ARE NOT THE SAME STRING for any compound field, and deriving one
       from the other by stripping the namespace prefix — the old
       `k.slice(PREFS_NS.length + 1)` — is the bug this table exists to kill: it
       turned 'dsh-theme-endfield-thunder-anim' into 'thunder-anim', while the
       schema declares 'thunderAnim'. Six fields were affected (thunderAnim,
       contourAnim, contourFps, contourSpeed, contourScrollPause,
       watermarkPersist): the write landed on an UNDECLARED key, schemastery
       kept it (it validates declared fields and passes extras through) but the
       declared field stayed at its default, so the switch worked for the page
       session, persisted junk into settings.yaml, and came back at its default
       on the next load. Hence "开关刷新后复位".

       Keys are therefore listed EXPLICITLY, never computed. */
    const PREFS_KEY_TO_FIELD = {
      'dsh-theme-endfield-enabled': 'enabled',
      'dsh-theme-endfield-palette': 'palette',
      'dsh-theme-endfield-radius': 'radius',
      'dsh-theme-endfield-glass': 'glass',
      'dsh-theme-endfield-contour': 'contour',
      'dsh-theme-endfield-contour-anim': 'contourAnim',
      'dsh-theme-endfield-contour-fps': 'contourFps',
      'dsh-theme-endfield-contour-speed': 'contourSpeed',
      'dsh-theme-endfield-contour-renderer': 'contourRenderer',
      /* The renderer row's own key is the BARE 'contourRenderer' (a
         localStorage-era name), not the namespaced spelling. It is listed
         explicitly because test/settings-namespace.test.js requires the table to
         cover every UI key the panel uses, and because the prefix-strip fallback
         turning 'contourRenderer' into 'contourrenderer' is exactly the class of
         silent mismatch this table exists to prevent. */
      contourRenderer: 'contourRenderer',
      'dsh-theme-endfield-contour-scroll-pause': 'contourScrollPause',
      'dsh-theme-endfield-contour-trail': 'contourTrail',
      /* 输出滚动动画. The two keys happen to equal their schema fields, so the
         prefix-strip fallback would also resolve them — they are listed explicitly
         because the table is the ONE place a UI key becomes a field, and because
         test/settings-namespace.test.js requires every declared host field to have
         an entry here. */
      'dsh-theme-endfield-scroll-anim': 'scrollAnim',
      'dsh-theme-endfield-scroll-anim-level': 'scrollAnimLevel',
      'dsh-theme-endfield-watermark': 'watermark',
      'dsh-theme-endfield-watermark-persist': 'watermarkPersist',
      'dsh-theme-endfield-loader': 'loader',
      'dsh-theme-endfield-thunder': 'thunder',
      'dsh-theme-endfield-thunder-anim': 'thunderAnim',
      'dsh-theme-endfield-thunder-start-text': 'thunderStartText',
      'dsh-theme-endfield-thunder-done-text': 'thunderDoneText',
      'dsh-theme-endfield-balance-capsule': 'balanceCapsule',
      'dsh-theme-endfield-credit-display': 'creditDisplay',
      'dsh-theme-endfield-balance-capsule-position': 'balanceCapsulePosition',
      'dsh-theme-endfield-balance-capsule-sidebar-hide': 'balanceCapsuleSidebarHide',
      'dsh-theme-endfield-balance-capsule-hover-hide': 'balanceCapsuleHoverHide',
      /* 音频通知. These tails happen to equal their schema fields, so every one of
         them would also resolve correctly through the prefix-strip fallback — they
         are listed explicitly because test/settings-namespace.test.js asserts that
         EVERY declared host field has a mapping entry, and because "the mapping is
         the one place a UI key becomes a field" only holds if it is complete. */
      'dsh-theme-endfield-audio-enabled': 'audioEnabled',
      'dsh-theme-endfield-audio-volume': 'audioVolume',
      'dsh-theme-endfield-audio-boot': 'audioBoot',
      'dsh-theme-endfield-audio-turn-start': 'audioTurnStart',
      'dsh-theme-endfield-audio-turn-done': 'audioTurnDone',
      'dsh-theme-endfield-audio-attention': 'audioAttention',
      'dsh-theme-endfield-audio-turn-fail': 'audioTurnFail',
      'dsh-theme-endfield-audio-debounce-ms': 'audioDebounceMs',
      'dsh-theme-endfield-audio-sound-dir': 'audioSoundDir',
      'dsh-theme-endfield-audio-human-only': 'audioHumanOnly',
      'dsh-theme-endfield-audio-diag': 'audioDiag',
    }
    /* The pre-migration spelling of a compound field, for the sections that the
       buggy build already wrote: 'contourAnim' -> 'contour-anim'. Derived from
       the table (not from the schema, which cannot know it) so the two can never
       drift, and only for fields that really do have a distinct legacy double:
       every single-word field maps to itself and is skipped, and so is the bare
       localStorage-era key ('contourRenderer') whose prefix-strip yields the
       empty string — it never had a legacy spelling, and admitting '' as a
       "legacy key" would put a nonsense entry in the map. */
    const PREFS_FIELD_TO_LEGACY_KEY = (() => {
      const m = {}
      for (const field of Object.keys(PREFS_KEY_TO_FIELD)) {
        const f = PREFS_KEY_TO_FIELD[field]
        const legacy = field.slice(PREFS_NS.length + 1)
        if (legacy !== '' && legacy !== f) m[f] = legacy
      }
      return m
    })()
    /* The single place a UI/store key turns into a schema field name: both the
       read path (prefsGet) and the write path (prefsSet/prefsCommit) go through
       it, so a switch can never read a field other than the one it writes. A key
       that is already a field name passes through, which is what the settings
       panel's own state and the tests use. */
    const prefsFieldOf = (rawKey) => {
      if (Object.prototype.hasOwnProperty.call(PREFS_KEY_TO_FIELD, rawKey)) return PREFS_KEY_TO_FIELD[rawKey]
      if (Object.prototype.hasOwnProperty.call(PREFS_FIELD_DEFAULTS, rawKey)) return rawKey
      /* Last resort: a key this table does not list. It is camelCased through
         prefsFieldFromKey rather than handed back as the raw tail, so a compound
         name reaching this path still lands on the camelCase field the host
         DECLARES instead of on an undeclared kebab key — which is precisely the
         failure mode the table above exists to prevent, and which a future
         compound row could otherwise reintroduce silently. */
      return prefsFieldFromKey(rawKey)
    }
    /* ---------- 音频通知 preferences (host half owns playback) ----------
       The browser's whole job here is switches, a volume number and the preview
       buttons; every sound is played by the host process, including the previews
       (that is the point: the preview must go through the same path as a real
       notification, or testing it proves nothing). The keys below pass through
       prefsFieldOf unchanged and equal the schema field names, so a switch can
       never write an undeclared field. */
    const AUDIO_ENABLED_KEY = 'audioEnabled'
    const AUDIO_BOOT_KEY = 'audioBoot'
    const AUDIO_TURN_START_KEY = 'audioTurnStart'
    const AUDIO_TURN_DONE_KEY = 'audioTurnDone'
    const AUDIO_VOLUME_KEY = 'audioVolume'
    const AUDIO_HUMAN_ONLY_KEY = 'audioHumanOnly'
    const AUDIO_DIAG_KEY = 'audioDiag'
    const AUDIO_SOUND_DIR_KEY = 'audioSoundDir'
    const AUDIO_STATE_URL = '/theme-endfield/audio/state'
    const AUDIO_PREVIEW_URL = '/theme-endfield/audio/preview'
    const AUDIO_ATTENTION_URL = '/theme-endfield/audio/attention'
    /* One slot at a time, raw wav body. The host caps the body at the same
       number, so this check only saves a doomed round trip; the authoritative
       limits (wav format, 2.5 s duration) live in lib/audio.js. */
    const AUDIO_UPLOAD_URL = '/theme-endfield/audio/upload'
    const AUDIO_UPLOAD_LIMIT = 8 * 1024 * 1024
    /* ---------- 顶部余额胶囊 (host half owns the balance query) ----------
       The page cannot reach the account service itself — only Host consumers
       can obtain the request credential — so the capsule polls the host-side
       route below and renders whatever it returns. */
    const BALANCE_URL = '/theme-endfield/balance'
    const BALANCE_POLL_MS = 60000
    // The pricing window ticks every second (countdown to the next edge).
    const BALANCE_TICK_MS = 1000
    // The capsule opens as the brand panel and collapses into the balance row
    // once the first account answer lands (success or failure — an offline host
    // must not leave the brand pose up forever). MIN keeps the brand readable on
    // a fast network; MAX is the cap when nothing ever answers.
    const BALANCE_BOOT_MIN_MS = 900
    const BALANCE_BOOT_MAX_MS = 5000
    /* 胶囊停靠位与防遮挡的字面量集（设置页下拉与读取器共用） */
    const BALANCE_POSITION_KEY = 'balanceCapsulePosition'
    const BALANCE_POSITION_OPTIONS = ['center', 'left', 'right']
    const readBalanceCapsulePosition = () => {
      const v = prefsGet(BALANCE_POSITION_KEY)
      return BALANCE_POSITION_OPTIONS.indexOf(v) >= 0 ? v : 'center'
    }
    /* 防遮挡子开关。两者默认值不同，读取语义也随之不同：sidebarHide 默认关
       （读 === '1'），hoverHide 默认开（读 !== '0'）——见 10-prefs-store.js 的注释。 */
    const BALANCE_SIDEBAR_HIDE_KEY = 'balanceCapsuleSidebarHide'
    const BALANCE_HOVER_HIDE_KEY = 'balanceCapsuleHoverHide'
    const isBalanceSidebarHideOn = () => prefsGet(BALANCE_SIDEBAR_HIDE_KEY) === '1'
    const isBalanceHoverHideOn = () => prefsGet(BALANCE_HOVER_HIDE_KEY) !== '0'
    /* ---------- 渠道额度 (dsh-codearts-auth / jet-hub) ----------
       When the session's model directory names one of the providers the
       dsh-codearts-auth plugin serves, the capsule swaps the DeepSeek wallet
       read for that channel's remaining credits. The numbers come over the
       same management RPC the plugin's own client uses —
       connection.rpc.call('/api', 'jet-hub', { method: 'usage.badge', ... }) —
       so session credentials and the host-side badge cache (TTL 120s, failure
       TTL 15s) come for free; the page only ever names the provider.
       The id table IS the plugin's contract: usage.badge answers for these
       thirteen, and anything else — notably the built-in DeepSeek models — keeps
       the wallet display, so an absent plugin can never blank the capsule. */
    const JET_HUB_RPC_SCOPE = '/api'
    const JET_HUB_RPC_CHANNEL = 'jet-hub'
    const JET_HUB_PROVIDER_LABELS = {
      codearts: 'CodeArts',
      buddy: 'CodeBuddy',
      workbuddy: 'WorkBuddy',
      lobsterai: 'LobsterAI',
      qoder: 'Qoder',
      qodercn: 'Qoder CN',
      trae: 'TRAE',
      cline: 'Cline',
      loomy: 'Loomy',
      raccoon: 'Raccoon',
      minimax: 'MiniMax',
      zcode: 'ZCode',
      opencode: 'OpenCode',
    }
    // Default ON for the master switch and both live slots; default OFF for the
    // diagnostics switch, so the host console stays quiet unless asked.
    const isAudioOn = () => prefsGet(AUDIO_ENABLED_KEY) !== '0'
    const isAudioBootOn = () => prefsGet(AUDIO_BOOT_KEY) !== '0'
    const isAudioStartOn = () => prefsGet(AUDIO_TURN_START_KEY) !== '0'
    const isAudioDoneOn = () => prefsGet(AUDIO_TURN_DONE_KEY) !== '0'
    const isAudioHumanOnly = () => prefsGet(AUDIO_HUMAN_ONLY_KEY) !== '0'
    const isAudioDiagOn = () => prefsGet(AUDIO_DIAG_KEY) === '1'
    const readAudioVolume = () => {
      const parsed = Number.parseInt(prefsGet(AUDIO_VOLUME_KEY), 10)
      return Number.isFinite(parsed) ? Math.min(100, Math.max(0, parsed)) : 100
    }
    const readAudioSoundDir = () => prefsGet(AUDIO_SOUND_DIR_KEY) || ''
    /** Ask the host to play one slot through the real notification path. */
    const previewSlot = (slot) => {
      if (typeof fetch !== 'function') return Promise.resolve({ played: false, why: 'no fetch' })
      return fetch(AUDIO_PREVIEW_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ slot }),
      }).then(
        (res) => res.json().catch(() => ({ played: false, why: 'bad response' })),
        (error) => ({ played: false, why: String(error && error.message ? error.message : error) }),
      )
    }
    /* ---------- 需要你回应：界面观察器 ----------
       WHY THIS EXISTS. The host-side seams that would normally carry this moment
       (`approval/request`, `user-questions/request`, raised by dsh-user-approval
       and dsh-tool-ask-user) do not fire in every deployment. Measured here: with
       the theme plugin mounted, a question was on screen and ANSWERED while the
       host half's counter stayed at 0 — because `ask_user_question` in this
       composition is provided outside the profile's plugin stack, so
       `dsh-tool-ask-user` never runs and the waterfall is never raised.

       The UI is therefore the only place where "a human must act" is always real.
       The host still owns the sound (switch, volume, debounce) — the page only
       reports that a confirmation box appeared. The host-side listeners stay in
       place for compositions where they DO fire; both paths end at the same slot
       and the host's debounce collapses a double report into one sound.

       ANCHORS: only the per-panel DATA ATTRIBUTES, never a class name.

       A class-based first attempt was tried and it mis-fired in the field:
       `[class*='_card']` matches 15 different components across the installed
       client packages (model selector, agent-preset picker, …) and
       `[class*='_frame']` matches 8, so opening any such card rang the attention
       sound while no confirmation box was on screen. What the panels actually
       expose, verified against the installed packages, is one stable attribute
       each:
         approval panel    <div data-approval-key="…">
         plan review panel <div data-plan-review-key="…">
         question dialog   <div data-question-key="…">

       A marker that disappears in a future UI release silences this feature
       without breaking anything — hence the counter in the settings page, which
       is the only way to notice that the anchors stopped matching. */
    const ATTENTION_MARKERS = [
      { kind: 'approval', selector: '[data-approval-key]' },
      { kind: 'plan-review', selector: '[data-plan-review-key]' },
      { kind: 'question', selector: '[data-question-key]' },
    ];
    // Exposed on the module so a test can assert the anchors stay semantic (see
    // exports.__attentionMarkers at the bottom of this file).
    module.exports.__attentionMarkers = ATTENTION_MARKERS;
    /** Which kind of pending interaction is on screen right now, if any. */
    const detectPendingInteraction = () => {
      if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return null
      for (const marker of ATTENTION_MARKERS) {
        try {
          if (document.querySelector(marker.selector) !== null) return marker.kind
        } catch (e) { /* malformed selector: treat as absent */ }
      }
      return null
    }
    /** Tell the host a confirmation box appeared; it decides whether to sound. */
    const reportAttention = (kind) => {
      if (typeof fetch !== 'function') return Promise.resolve({ played: false, why: 'no fetch' })
      return fetch(AUDIO_ATTENTION_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind }),
      }).then(
        (res) => res.json().catch(() => ({ played: false, why: 'bad response' })),
        (error) => ({ played: false, why: String(error && error.message ? error.message : error) }),
      )
    }
    const prefsListeners = []
    const prefsLocal = Object.assign({}, PREFS_FIELD_DEFAULTS) // schema defaults, for boot / no transport
    // The subset of prefsLocal a USER has actually edited this session. It is what
    // prefsGetValue overlays on the fetched section: prefsLocal as a whole carries
    // the shipped defaults, so overlaying all of it would shadow the very values
    // the host just served (watermark off would read back as its default on).
    const prefsLocalEdited = new Set()
    // Fields a panel toggle changed so far but that have not yet been durably
    // committed to the host scope. If the scope was not ready at apply() time and
    // only appears later, these are replayed so a pre-bind edit still persists
    // instead of silently living in page-only memory.
    const prefsDirty = new Set()
    // Fields whose value THIS SESSION changed (see prefsSet), regardless of where
    // that edit currently stands. Used to tell "the host already holds this value"
    // apart from "the user put it back to a value the host happens to hold":
    // only the former means there is nothing left to persist.
    const prefsEdited = new Set()
    let prefsFieldValue = null // last schema-resolved user+base+defaults section from the scope, if any
    /* The bound settings transport: a DSH 0.1.7 `ConfigForm` or a legacy
       `settingsScope`. Both answer getSnapshot()/subscribe()/set(), which is
       all the store below needs; `prefsScopeKind` records which one it is (for
       diagnostics and the write-settlement contract). */
    let prefsScope = null
    let prefsScopeKind = null // 'configForms' | 'settingsScope' | null
    let prefsScopeNs = null // the namespace / profile entry id the scope came from
    let prefsUnsubscribe = null // disposer of the active scope subscription, if any
    let prefsBindTimer = null // retry handle for a settings transport that arrives late
    let prefsRetryTimer = null // bounded retry for held edits whose ready cue has not arrived
    let prefsSettleTimer = null // bounded settle watch for a transport bound before it was ready
    // Max held-edit retry passes. The ready transition is normally the cue; this
    // bounded timer is the safety net for a mirror whose first describe predates
    // a late host registration and sees no document commit to rerun on.
    const PREFS_RETRY_LIMIT = 20 // ~20 * 500ms = up to ~10s after the last held edit
    let prefsRetryCount = 0
    // True while prefsReplayDirty is mid-pass. A normal DSH scope.set is async,
    // but the mirror can fold a ready snapshot in synchronously (and document
    // mocks/transitions too), which would re-enter the replay from the theme's
    // own subscription and write the same held edits twice. The bus flag makes a
    // single replay pass authoritative; re-entrant calls become no-ops.
    let prefsReplayBusy = false
    /* Theme layers install *their* reconcile here once they exist (updated from
       the bottom of apply) so a transport event can live-apply a real change. */
    let reconcileFromPrefs = null
    /* True once an authoritative (status:'ready') section has been read for THIS
       page load, plus the one-shot hook the startup surfaces that depend on such a
       section install below. See prefsMarkSettled. */
    let prefsSettledOnce = false
    let onPrefsSettled = null
    /* Whether the settings page has rendered its body, for the boot report: a
       report from a page whose settings page was never opened is expected to
       show nothing, and must not be mistaken for a failure. */
    let panelMounted = false
    /* --- transport selection ------------------------------------------------
       Two DSH generations expose the same durable-preference seam under
       different names, and the theme has to work on both without throwing on
       whichever is absent:

         0.1.7-rc.1   cfg = ctx.get('configForms')   (the settings domain's
                      shared-form service)
                      cfg.get(<profile entry id>) -> ConfigForm with
                      getSnapshot() / subscribe() / set() / unset() / mutate()
                      and a snapshot of { status, value, base, user, revision,
                      writable, mode }. set() returns Promise<boolean>: false
                      means the Host refused or SKIPPED the write (the classic
                      case being memory mode on a non-loopback page).
                      0.2.1-rc.2 keeps this seam but DELETED `mode`: the
                      snapshot is { status, value, base, user, revision,
                      writable } and every accepted set() is a
                      remote.settings.mutate() against the Host document.
                      Treat a missing `mode` as durable; only an explicit
                      mode:'memory' (0.1.7 on a non-loopback page) refuses.
         <=0.1.5-rc.2 binder = ctx.get('settingsScope') / ctx.settingsScope
                      binder.bind({ namespace, decode }) -> scope with the same
                      snapshot fields, and a fire-and-forget set().

       Same snapshot vocabulary, same write intent, so everything downstream of
       acquisition is shared; only the lookup, the namespace string and the
       settlement of set() differ. `configForms` is tried FIRST because on
       0.1.7 the legacy service does not exist at all.

       A ConfigForm is keyed by the PROFILE ENTRY ID, which the patch layer
       assigns: this package's own bundle patch inserts `theme-endfield`, but a
       hand-written insert may use the package name and the loader's tree path
       prefixes include groups with `include:`. PREFS_ENTRY_CANDIDATES lists the
       spellings this package can be installed under, in likelihood order.
       Acquisition prefers whichever candidate the Host actually SERVES and
       otherwise binds the first one immediately: a form is only a lazy view over
       the shared mirror, so binding early is what lets a slow boot deliver its
       section late instead of losing that page load's settings entirely. A wrong
       guess self-heals — while the bound form reports 'unavailable' and the
       mirror reloads, prefsOnScopeChange moves the binding to whichever
       candidate is served. */
    const PREFS_ENTRY_CANDIDATES = [
      PREFS_ENTRY,                   // this package's cordis.patch.yml row id
      'include:' + PREFS_ENTRY,      // loader tree path when bundle-mounted
      PREFS_NS,                      // a row inserted under the old namespace name
      'include:' + PREFS_NS,
    ]
    /* The 0.1.7 shared-form service, or undefined on a host that has none. Both
       access forms are tried: the injected-property spelling DSH's own client
       plugins use, then the optional-lookup form this module has always used. */
    const getConfigForms = () => {
      try {
        if (ctx.configForms !== undefined && ctx.configForms !== null
          && typeof ctx.configForms.get === 'function') return ctx.configForms
      } catch (e) { /* property may be a getter that throws when not available */ }
      try {
        const forms = ctx.get('configForms')
        if (forms !== undefined && forms !== null && typeof forms.get === 'function') return forms
      } catch (e) { /* optional service lookup */ }
      return undefined
    }
    // Try the idiomatic injected-property access first (how DSH client plugins like
    // dsh-client-locale consume services — exports.inject plus `ctx.xxx`), then
    // the lookup form this module has historically used for optional services.
    const getSettingsScopeBinder = () => {
      try {
        if (ctx.settingsScope !== undefined && ctx.settingsScope !== null
          && typeof ctx.settingsScope.bind === 'function') return ctx.settingsScope
      } catch (e) { /* property may be a getter that throws when not available */ }
      try { return ctx.get('settingsScope') } catch (e) { return undefined }
    }
    /* The namespaces the Host's describe view actually SERVES, for diagnostics.
       This is the one fact that tells "the host half exported no Config" apart
       from "the client bound an entry spelling this install does not use": both
       leave the bound form unserved, and only the served list says which one
       happened. Returns null while the mirror has not answered yet. */
    const prefsServedNamespaces = () => {
      try {
        const forms = getConfigForms()
        if (forms === undefined || typeof forms.describe !== 'function') return null
        const mirrored = forms.describe().getSnapshot()
        const view = mirrored && mirrored.view
        if (!view || !Array.isArray(view.namespaces)) return null
        return view.namespaces.map((row) => row && row.ns)
      } catch (e) { return null }
    }
    /* Snapshot of any transport object, or null when it cannot be read. */
    const prefsSnapshotOf = (scope) => {
      if (!scope || typeof scope.getSnapshot !== 'function') return null
      try { return scope.getSnapshot() } catch (e) { return null }
    }
    /* The first CANDIDATE spelling the Host actually serves (status 'ready'),
       or null. Kept separate from acquisition because it is also the re-check a
       bound-but-unserved form runs when the mirror reloads. */
    const prefsFindReadyForm = () => {
      const forms = getConfigForms()
      if (forms === undefined) return null
      for (const ns of PREFS_ENTRY_CANDIDATES) {
        let form = null
        try { form = forms.get(ns) } catch (e) { form = null }
        if (!form || typeof form.getSnapshot !== 'function') continue
        const snap = prefsSnapshotOf(form)
        if (snap !== null && snap.status === 'ready') return { scope: form, kind: 'configForms', ns }
      }
      return null
    }
    /* Acquire the transport for this page.
       A SERVED candidate wins outright. Otherwise the FIRST candidate is bound
       anyway, even while the mirror is still 'loading' or reports it
       'unavailable': a ConfigForm always exists (it is a lazy view over the
       shared mirror), and binding it immediately is what lets a slow or
       later-served Host still deliver its section through the subscription —
       exactly how the legacy binder behaved. A wrong guess is not fatal:
       prefsOnScopeChange re-selects as soon as another candidate is served. */
    const acquirePrefsScope = () => {
      const ready = prefsFindReadyForm()
      if (ready !== null) return ready
      const forms = getConfigForms()
      if (forms !== undefined) {
        for (const ns of PREFS_ENTRY_CANDIDATES) {
          let form = null
          try { form = forms.get(ns) } catch (e) { form = null }
          if (form && typeof form.getSnapshot === 'function') return { scope: form, kind: 'configForms', ns }
        }
      }
      const binder = getSettingsScopeBinder()
      if (binder !== undefined && binder !== null && typeof binder.bind === 'function') {
        let scope = null
        try { scope = binder.bind({ namespace: PREFS_NS, decode: prefsResolveSection }) } catch (e) { dbg('bind threw', e && e.message); scope = null }
        if (scope !== null && scope !== undefined) return { scope, kind: 'settingsScope', ns: PREFS_NS }
      }
      return null
    }
    /* A schema-accepted section from the transport, else in-memory defaults
       (PREFS_FIELD_DEFAULTS is the fallback BEFORE a first section arrives).
       Fields the user has edited this session are overlaid ON TOP on purpose: a
       toggle writes prefsLocal synchronously and only then does the host echo the
       section back, so reading the fetched section first would show the panel the
       new state while the theme still acted on the old one until the round-trip
       closed. Only EDITED fields are overlaid (see prefsLocalEdited), so a served
       value for any other field is still what the theme reads. */
    let prefsOverlayCache = null
    const prefsGetValue = () => {
      const base = prefsFieldValue || PREFS_FIELD_DEFAULTS
      if (prefsLocalEdited.size === 0) return base
      /* Hot path: the contour loop and the watermark observer read prefs many
         times per frame. Rebuilding this overlay per read allocated a fresh
         ~24-key object every time; caching it against the base-section
         REFERENCE keeps those reads allocation-free. prefsSet invalidates on
         every edit (the only place prefsLocalEdited grows), and a new section
         from the host arrives as a different `base` reference, so a stale pair
         can never be served. Callers treat the result as read-only — prefsGet
         is the sole runtime consumer and only reads single fields. */
      if (prefsOverlayCache !== null && prefsOverlayCache.base === base) return prefsOverlayCache.out
      const out = Object.assign({}, base)
      for (const field of prefsLocalEdited) out[field] = prefsLocal[field]
      prefsOverlayCache = { base, out }
      return out
    }
    /** read one field as its raw stored string: <stored-or-default>, never null. */
    const prefsGet = (rawKey) => {
      const field = prefsFieldOf(rawKey)
      const sec = prefsGetValue()
      if (sec && Object.prototype.hasOwnProperty.call(sec, field)) return String(sec[field])
      return PREFS_FIELD_DEFAULTS[field]
    }
    /** subscribe to any change of the whole namespace (transport or local). */
    const prefsSubscribe = (listener) => {
      prefsListeners.push(listener)
      return () => {
        const i = prefsListeners.indexOf(listener)
        if (i >= 0) prefsListeners.splice(i, 1)
      }
    }
    const prefsEmit = () => {
      for (const l of prefsListeners.slice()) { try { l() } catch (e) { /* keep going */ } }
      if (reconcileFromPrefs) try { reconcileFromPrefs() } catch (e) { /* keep going */ }
    }
    /* The FIRST authoritative section of a page load is a moment of its own: it is
       the instant the stored preferences become knowable at all. On a real page
       load the Host serves that section over the wire, so every read made while
       apply() runs — including the boot plate's — falls back to the schema
       defaults. A surface whose whole job happens at startup therefore cannot act
       on its apply()-time read; it hangs off this transition instead.

       Fires at most once per page load, and only AFTER the section has been
       resolved (prefsFieldValue assigned) and any legacy migration has run, so a
       hook reading prefsGet() sees final values rather than a half-applied
       snapshot. Deliberately not re-fired by later sections: a section that
       changes later is an ordinary runtime edit, not a page load. */
    const prefsMarkSettled = () => {
      if (prefsSettledOnce) return
      prefsSettledOnce = true
      if (onPrefsSettled) try { onPrefsSettled() } catch (e) { /* keep going */ }
    }
    const dbg = (...a) => { try { if (typeof console !== 'undefined' && console.warn) console.warn('[dsh-theme-endfield:prefs]', ...a) } catch (e) { /* noop */ } }

    /* --- Durable write gate -----------------------------------------------
       A scope snapshot from @deepseek-ai/dsh-client-ui-settings carries the
       flags below; the ones that must ALL hold before a scope.set can durably
       land are:
         status  === 'ready'  the Host's describe view actually SERVES this
                              namespace and a decoded value stands. It stays
                              'loading' before the first accepted section and
                              becomes 'unavailable' when the namespace is NOT in
                              the host's served list (the host half has not run
                              its ctx.settings.register(...) yet, or the mirror
                              last fetched before it appeared). A scope.set into
                              a 'loading'/'unavailable' host scope reaches no
                              durable store.
         writable=== true     the Host document accepts writes.
         mode    === 'host'   OPTIONAL. Loopback page syncing the Host
                              document; 'memory' (a non-loopback page) never
                              persists. @deepseek-ai/dsh-client-ui-settings
                              0.2.1-rc.2 DELETED this field (and the whole
                              `persistence` concept) along with the CSS
                              'memory' mode, so on that generation the
                              snapshot is only { status, value, base, user,
                              revision, writable } and a missing `mode` means
                              "no persistence policy to consult": every
                              write rides ctx.remote.settings.mutate() to the
                              Host document. Only a snapshot that explicitly
                              says mode:'memory' (0.1.7-rc.*, a non-loopback
                              page) may refuse the write; `undefined` must be
                              treated as durable, or a 0.2.1 page would hold
                              every edit forever and log exactly the
                              `mode= undefined` boot report this gate is
                              meant to explain.
       Gating on snap.writable ALONE is the old bug: a host-mode describe view
       answers writable=true even while this namespace is still unserved, so the
       old code fired scope.set into a namespace the host had not registered,
       cleared the dirty mark and logged the misleading
       `commit ... status= unavailable` warn — the preference kept working for
       the page session but vanished on the next reload. We issue a real wire
       write only once the namespace is genuinely served, and keep the edit
       dirty so a later ready transition (re)plays it. */
    const prefsSnap = () => {
      const scope = prefsScope
      if (!scope) return null
      try { return scope.getSnapshot() } catch (e) { return null }
    }
    /* `mode` is a 0.1.7-only snapshot field (see the gate note above): it is
       absent on 0.2.1-rc.2+, where absence means "always durable", and only an
       explicit mode:'memory' still vetoes a write. */
    const prefsDurablyServed = (snap) => !!snap
      && (snap.mode === undefined || snap.mode === 'host')
      && snap.status === 'ready'
      && !!snap.writable
    /* One field write through the bound transport, with one settlement contract
       for both generations. The legacy scope.set() is fire-and-forget; a
       ConfigForm's set() returns Promise<boolean>, where false means the Host
       REFUSED or SKIPPED the write (most commonly memory mode on a non-loopback
       page) and a rejection means the wire call failed. Either way the edit is
       put back into prefsDirty so a later ready/replay pass retries it instead
       of the setting looking saved while nothing reached the document.
       Deliberately NOT marked dirty up front for a thenable write: DSH's own
       client folds an ACCEPTED write into the shared mirror before the returned
       promise resolves, so a synchronous dirty mark would make every toggle
       emit a redundant second write. A late repair beats a duplicate write.
       @returns true when the write was issued (not when it was accepted). */
    /* Set by the dispose effect below. A scope.set() promise that settles after
       the run ended must not re-arm the retry loop: every reader it would consult
       is nulled, so the loop would tick its full budget against a dead run. */
    let prefsDisposed = false
    const prefsWriteField = (field, value) => {
      const scope = prefsScope
      if (!scope || typeof scope.set !== 'function') return false
      let result = null
      try { result = scope.set(field, String(value)) } catch (e) {
        dbg('set threw', field, e && e.message)
        prefsDirty.add(field)
        return false
      }
      if (result && typeof result.then === 'function') {
        result.then((ok) => {
          if (prefsDisposed) return
          if (ok === false) {
            dbg('set REFUSED by the host', field, value)
            prefsDirty.add(field)
            prefsScheduleRetry()
          } else {
            prefsDirty.delete(field)
          }
        }, (e) => {
          if (prefsDisposed) return
          dbg('set REJECTED', field, value, String(e && e.message || e))
          prefsDirty.add(field)
        })
      } else {
        prefsDirty.delete(field)
      }
      return true
    }
    /* Push edits recorded while the scope was not durably served as soon as it
       is (bind catch-up + an unavailable/loading -> ready subscription both call
       this). A dirty field is cleared only once it is WRITTEN to a served host
       scope, or once the host's own FETCHED section already holds that exact
       value. Guarded against races the same way as prefsCommit: a rejected async
       write keeps the field for a later try. */
    const prefsReplayDirty = () => {
      if (prefsReplayBusy) return
      if (prefsDirty.size === 0) return
      prefsReplayBusy = true
      try {
        const snap = prefsSnap()
        const durable = prefsDurablyServed(snap)
        for (const field of Array.from(prefsDirty)) {
          const local = prefsLocal[field]
          const hostValue = snap && snap.value
            ? (Object.prototype.hasOwnProperty.call(snap.value, field) ? String(snap.value[field]) : undefined)
            : undefined
          /* An edit the host ALREADY holds needs no write — provided the host
             really holds it, rather than the user having just typed that value
             back in. Those differ in exactly one case, and it is the one that
             matters: the user reverts a field to a value the host's stale view
             still reports (the pre-migration default is the common one), and
             skipping the write would silently drop the revert. So only a field
             this session never edited is cleared on equality; an edited field is
             cleared by its write.
             Equality with the shipped DEFAULT is likewise not a reason to clear:
             the host may still hold a non-default value, and "put it back to the
             default" is then a real edit that has to reach the document. */
          if (local === hostValue && !prefsEdited.has(field)) {
            prefsDirty.delete(field)
            continue
          }
          if (!durable) continue
          // Optimistically clear; a refused/rejected write puts the field back
          // into prefsDirty from prefsWriteField's settlement handler.
          if (prefsWriteField(field, local)) {
            dbg('replayed held', field, '=', local)
            prefsDirty.delete(field)
          }
        }
      } finally {
        prefsReplayBusy = false
      }
    }
    /* Bounded safety net for a held edit whose "ready" cue never arrives on its
       own. A normal scope subscription fires on the ready transition and replays
       immediately; this is only for a mirror whose first describe predated a late
       host registration and that sees no intermediate document commit / reconnect
       to rerun on. Each tick simply calls prefsReplayDirty() again; once nothing
       is held (all written) the loop stops itself. Stops after PREFS_RETRY_LIMIT
       ticks so an environment where the namespace is genuinely never served does
       not spin forever. */
    const prefsStopRetry = () => {
      if (prefsRetryTimer !== null && typeof clearTimeout === 'function') clearTimeout(prefsRetryTimer)
      prefsRetryTimer = null
      prefsRetryCount = 0
    }
    const prefsScheduleRetry = () => {
      if (prefsDisposed) return
      // Nothing held any more: no reason to keep ticking.
      if (prefsDirty.size === 0) { prefsStopRetry(); return }
      // A durably-served scope needs no timer — its subscription replays fast.
      if (prefsDurablyServed(prefsSnap())) { prefsStopRetry(); return }
      if (prefsRetryTimer !== null) return // already ticking
      if (typeof setTimeout !== 'function') return // no timer environment
      prefsRetryCount = 0
      const tick = () => {
        prefsRetryTimer = null
        prefsRetryCount += 1
        if (prefsRetryCount > PREFS_RETRY_LIMIT) { prefsStopRetry(); return }
        if (prefsDirty.size === 0) { prefsStopRetry(); return }
        if (prefsDurablyServed(prefsSnap())) { prefsStopRetry(); return }
        prefsReplayDirty()
        if (prefsDirty.size > 0) prefsRetryTimer = setTimeout(tick, 500)
        else prefsStopRetry()
      }
      prefsRetryTimer = setTimeout(tick, 500)
    }
    const prefsCommit = (field, encoded) => {
      // Best-effort durable write. A real wire write happens only while the
      // scope is durably served (see the gate note above); before that we stay
      // session-local, record the edit in prefsDirty and let prefsReplayDirty
      // push it once the namespace is served. We deliberately do NOT
      // prefsEmit() here: the caller's toggle already reconciles the layer it
      // changes, and the authoritative echo arrives through the scope
      // subscription below, so an immediate synchronous emit would do the same
      // work twice.
      const scope = prefsScope
      if (scope) {
        const snap = prefsSnapshotOf(scope)
        if (prefsDurablyServed(snap)) {
          dbg('commit', field, '=', encoded, 'via', prefsScopeKind, prefsScopeNs, 'status=', snap.status, 'mode=', snap.mode)
          prefsWriteField(field, encoded)
          return true
        }
        dbg('held (namespace not durably served yet)', field, '=', encoded, 'snap=', snap === null ? null : { status: snap.status, writable: snap.writable, mode: snap.mode }, 'hostServes=', prefsServedNamespaces())
      } else {
        dbg('commit with NO settings transport bound (page-local only)', field, encoded, 'hostServes=', prefsServedNamespaces())
      }
      prefsDirty.add(field)
      prefsScheduleRetry()
      return false
    }
    /** write one field with the exact stored-string value the UI derives. */
    const prefsSet = (rawKey, encoded) => {
      const field = prefsFieldOf(rawKey)
      prefsLocal[field] = String(encoded)
      prefsLocalEdited.add(field)
      prefsEdited.add(field)
      prefsOverlayCache = null
      prefsCommit(field, prefsLocal[field])
    }
    /* Normalize a section the transport handed us to a full set of SCHEMA
       fields: the declared fields the mirror resolved, plus schema defaults for
       any it has not. Field names come from the one table (prefsFieldOf), so a
       section is keyed exactly the way the theme reads it. */
    const prefsResolveSection = (section) => {
      const out = Object.assign({}, PREFS_FIELD_DEFAULTS)
      if (section === null || typeof section !== 'object') return out
      for (const field of Object.keys(PREFS_FIELD_DEFAULTS)) {
        if (Object.prototype.hasOwnProperty.call(section, field)) out[field] = String(section[field])
      }
      return out
    }
    /* Sections written by the BUILD THAT SHIPPED THE FIELD-NAME BUG still carry
       the pre-migration spelling of a compound field ('contourAnim' written as
       'contour-anim'), because that write landed on an undeclared key the schema
       passes through instead of storing it into the declared field. Without this
       pass the user's stored choice is ignored and the field default silently
       wins — for them the switch would look like it reset again after the fix.
       Returns the [field, value] pairs whose recorded legacy value is the one to
       honour, i.e. the edits that need re-committing onto the declared field.

       WHEN IS THE DECLARED FIELD THE USER'S OWN VALUE? This is the whole
       question, because a fetched section ALWAYS carries every declared field:
       the schema merges its defaults into the stored section, so
       `hasOwnProperty` cannot tell a user-set value from an implied default.
       And in practice only ONE signal can: a value that differs from the shipped
       default. A declared field sitting at its default is indistinguishable from
       an untouched one — the section is the merged view, so nothing survives in
       it to say whether the document stored that default or the schema inserted
       it. Therefore:

         declared absent or === default  -> nothing recorded a choice for this
                                            field, so the stray legacy key is the
                                            only trace of one: honour it.
         declared set to anything else    -> a correctly-writing build stored it,
                                            so it wins and the stray key is
                                            ignored. (Never let the pre-migration
                                            spelling overwrite a real edit.)

       That makes the migration idempotent in the good direction: after the value
       is re-committed, the declared field is non-default and the stray key can
       never win again. */
    const prefsLegacyFields = (section) => {
      const out = []
      if (section === null || typeof section !== 'object') return out
      for (const field of Object.keys(PREFS_FIELD_TO_LEGACY_KEY)) {
        const legacy = PREFS_FIELD_TO_LEGACY_KEY[field]
        if (!Object.prototype.hasOwnProperty.call(section, legacy)) continue
        const value = section[legacy]
        if (value === undefined || value === null || String(value) === '') continue
        const declared = Object.prototype.hasOwnProperty.call(section, field) ? String(section[field]) : undefined
        if (declared !== undefined && declared !== PREFS_FIELD_DEFAULTS[field]) continue
        out.push([field, String(value)])
      }
      return out
    }
    /* Re-commit a legacy-spelled value onto the declared field, once. Writes go
       through prefsSet, i.e. through the same durable gate as a user toggle: on a
       served scope it lands on the schema field immediately, on one that is not
       served yet it is held and replayed (and mirrored locally, so the theme
       behaves correctly meanwhile). The stale key itself is left in the document
       — the theme no longer declares or reads it, and rewriting a section it does
       not own would be a bigger hammer than the bug deserves. */
    const prefsMigrated = new Set()
    // The section object this pass has already run against. A section is a fresh
    // object on every transport update, so identity is what says "this document
    // has not been examined yet" — and it keeps the pass from re-running against
    // its own writes within the same snapshot.
    let prefsMigratedFor = null
    const prefsMigrateLegacy = (section) => {
      if (section === null || typeof section !== 'object') return
      if (section === prefsMigratedFor) return
      prefsMigratedFor = section
      for (const [field, value] of prefsLegacyFields(section)) {
        if (prefsMigrated.has(field)) continue
        prefsMigrated.add(field)
        dbg('migrating legacy-spelled field', PREFS_FIELD_TO_LEGACY_KEY[field], '->', field, '=', value)
        prefsSet(field, value)
      }
    }
    /* Everything a bound transport needs after acquisition: adopt the initial
       snapshot, subscribe, then run the catch-up / legacy-repair / settled
       passes the single-transport version already ran. */
    /* Drop the active transport subscription, if any. Called by the re-selection
       below (switching to a different entry spelling) and by run teardown. */
    const prefsReleaseSubscription = () => {
      if (typeof prefsUnsubscribe === 'function') {
        try { prefsUnsubscribe() } catch (e) { /* the transport may already be gone */ }
      }
      prefsUnsubscribe = null
    }
    const prefsOnScopeChange = (scope) => {
      const snap = prefsSnapshotOf(scope)
      if (snap === null) return
      /* Re-selection. A form bound before the mirror answered reports 'loading'
         (bound while the Host was still sending its describe view) or
         'unavailable' (this install does not use that entry spelling); the
         moment the Host serves one of the OTHER candidates, move the binding
         there instead of staying deaf to the real entry. Re-selection uses a
         ready-only scan, so it can never bounce between two unserved
         candidates.

         'loading' is included in the trigger — not only 'unavailable' — because
         a real boot binds during exactly that window: client.js reaches
         acquirePrefsScope() while the mirror is still fetching, so the FIRST
         candidate is bound with status:'loading'. If that guess is the wrong
         spelling, the fix-up has to happen on the unserved side of the
         transition; waiting for 'unavailable' alone misses a wrong form that
         goes straight from 'loading' to a served other candidate. */
      if ((snap.status === 'unavailable' || snap.status === 'loading') && prefsScopeKind === 'configForms') {
        const ready = prefsFindReadyForm()
        if (ready !== null && ready.ns !== prefsScopeNs) {
          dbg('re-selecting settings entry', prefsScopeNs, '->', ready.ns)
          prefsReleaseSubscription()
          prefsScope = null
          prefsScopeKind = null
          prefsScopeNs = null
          prefsBindScope(ready)
          // A re-selection happens long after apply() (the mirror answered
          // late), so the theme is already mounted and must reconcile onto the
          // section that just arrived. Harmless at apply time, where no layer
          // has installed its reconciler yet.
          prefsEmit()
          return
        }
      }
      /* ONLY a status that cannot carry a section is ignored here. 'loading' is
         deliberately NOT ignored: it is the state a real page load STARTS in
         (the Host serves the section over the wire, so the bound form reports
         status:'loading', writable:false, valueKeys:0 while apply() runs), and
         the transition that matters — loading -> ready — is a single
         subscription event. Returning early on 'loading' swallowed exactly that
         event, so a section that settled after the bind never reached
         prefsFieldValue, the held edits were never replayed onto it, and
         prefsMarkSettled() never fired. Everything then fell back to the schema
         defaults until the next reload, even though the Host had served the
         user's values. The bounded settle watch usually rescued it, which is why
         the failure was intermittent rather than total. */
      if (snap.status !== 'ready' && snap.status !== 'unavailable' && snap.status !== 'loading') return
      if (snap.status === 'ready' && snap.value !== undefined) prefsFieldValue = prefsResolveSection(snap.value)
      // An unavailable/loading -> ready transition is precisely when an edit we
      // HELD (see prefsCommit) can finally be written: replay any dirty fields
      // the moment the namespace is durably served. prefsReplayDirty is a no-op
      // when nothing is held or the scope is not yet served.
      prefsReplayDirty()
      // The FIRST served section is also the first chance to see a document the
      // buggy build wrote (before that there is nothing to read), so the legacy
      // repair runs here too — and again on any later section that has not been
      // examined yet. Whatever it queues is replayed below.
      prefsMigrateLegacy(snap.value)
      prefsReplayDirty()
      prefsEmit()
      /* Deliberately last: the startup hook must read the section only after it
         is resolved and migrated (and after prefsEmit has let the layer
         reconciler mount a theme the settled section switched on), and it must
         fire once rather than on every snapshot. */
      if (snap.status === 'ready' && snap.value !== undefined) prefsMarkSettled()
    }
    const prefsBindScope = (acquired) => {
      const scope = acquired.scope
      prefsScope = scope
      prefsScopeKind = acquired.kind
      prefsScopeNs = acquired.ns
      const initial = prefsSnapshotOf(scope)
      if (initial) dbg('bound', acquired.kind, 'ns=', acquired.ns, '; initial status=', initial.status, 'writable=', initial.writable, 'mode=', initial.mode, 'valueKeys=', initial.value ? Object.keys(initial.value).length : 0)
      if (initial && initial.status === 'ready' && initial.value !== undefined) {
        prefsFieldValue = prefsResolveSection(initial.value)
      }
      /* The subscription disposer is RETAINED here (the single-transport version
         dropped it): a ConfigForm is a shared, provider-owned controller, so the
         run's teardown must remove this listener instead of leaking it into the
         next run — see the prefs ctx.effect below. */
      if (typeof scope.subscribe === 'function') {
        try {
          const unsubscribe = scope.subscribe(() => prefsOnScopeChange(scope))
          if (typeof unsubscribe === 'function') prefsUnsubscribe = unsubscribe
        } catch (e) { dbg('subscribe threw', e && e.message) }
      }
      // Catch up: an edit made before the scope settled must still persist. Replay
      // only genuinely user-changed fields (those prefsSet recorded as dirty) that
      // now differ from a freshly-fetched, durably-served host section.
      prefsReplayDirty()
      // Then repair a section the buggy build wrote with the pre-migration field
      // spelling, and re-run the catch-up for whatever that migration queued.
      prefsMigrateLegacy(initial && initial.value)
      prefsReplayDirty()
      /* A section that was ALREADY ready when the scope bound is authoritative on
         the first read too. In practice no hook is installed yet at this point in
         apply() (the boot-loader block below runs later), so this normally just
         records the transition — the plate's own apply()-time read is already
         correct when the section beat apply(), and that path is unchanged. */
      if (initial && initial.status === 'ready' && initial.value !== undefined) prefsMarkSettled()
      // Safety net for a transport bound before the Host served it (no-op when
      // the section was ready already).
      prefsStartSettleWatch(0)
    }
    /* Bounded settle watch for a transport that was bound before the Host served
       it. The subscription is normally the cue — the shared describe mirror
       re-derives every form on a reload and the store notifies on a snapshot
       change — but a mirror that answers WITHOUT replacing the bound form's
       snapshot (or that only ever serves a different entry spelling) would leave
       this page load on schema defaults forever. This is the bounded safety net
       the legacy generation had as its 250 ms binder poll: it re-checks a limited
       number of times, moves to a newly served candidate spelling when one
       appears, and stops the moment the bound snapshot is ready. */
    const PREFS_SETTLE_LIMIT = 20 // ~20 * 500ms = up to ~10s after the bind
    const prefsStartSettleWatch = (attempt) => {
      if (prefsScope === null) return
      /* A re-bind or a re-selection can start a new chain while an earlier one
         is still pending; drop the old timer first so exactly one chain runs.
         The passes are idempotent, but duplicate chains duplicate logs and
         duplicate snapshot work. Clearing an already-fired handle is harmless. */
      if (prefsSettleTimer !== null && typeof clearTimeout === 'function') clearTimeout(prefsSettleTimer)
      prefsSettleTimer = null
      const snap = prefsSnapshotOf(prefsScope)
      if (snap !== null && snap.status === 'ready') {
        /* The form is served but its store never emitted (or the value arrived
           between acquisition and subscription). Run the same passes the
           subscription would have run — adopt, replay, migrate, settle — unless
           the bind already did them, then stop watching. */
        if (prefsFieldValue === null || prefsDirty.size > 0) prefsOnScopeChange(prefsScope)
        return
      }
      if (attempt >= PREFS_SETTLE_LIMIT) {
        /* Give up loudly, once. This is the page load that will lose the user's
           switches on the next reload, and the line below says which side is at
           fault: boundNs/status describe the client's binding, hostServes lists
           what the host actually serves (our entry id missing from it means the
           host half exported no Config — see index.js). */
        const finalSnap = prefsSnapshotOf(prefsScope)
        dbg('settle watch gave up after', attempt, 'attempts; preferences stay page-local. boundNs=', prefsScopeNs, 'status=', finalSnap === null ? null : finalSnap.status, 'mode=', finalSnap === null ? null : finalSnap.mode, 'hostServes=', prefsServedNamespaces())
        return
      }
      const ready = prefsFindReadyForm()
      if (ready !== null && ready.ns !== prefsScopeNs) {
        dbg('settle watch re-selecting settings entry', prefsScopeNs, '->', ready.ns)
        prefsReleaseSubscription()
        prefsScope = null
        prefsScopeKind = null
        prefsScopeNs = null
        prefsBindScope(ready)
        prefsEmit()
        return
      }
      if (typeof setTimeout !== 'function') return
      prefsSettleTimer = setTimeout(() => prefsStartSettleWatch(attempt + 1), 500)
    }
    /* One-shot boot report, logged ONLY when the store did not end up in the
       healthy state (a served, settled, writable host section with nothing held).
       "The switches reset on reload" has several causes that look identical from
       the outside — the entry spelling is wrong, the mirror never answered, the
       page is memory-backed, or an edit never reached the document — and each one
       is a property of THIS machine's install. When everything is fine this says
       nothing at all; when it is not, one line names the cause instead of leaving
       it to guesswork. */
    const prefsReportBoot = () => {
      const snap = prefsSnapshotOf(prefsScope)
      // Health is the same predicate the write gate uses — `mode` is absent on
      // 0.2.1-rc.2+, so requiring mode:'host' here would print a boot report on
      // a perfectly working page (that is exactly the `mode= undefined` line
      // this report itself used to emit).
      const healthy = prefsDurablyServed(snap) && prefsDirty.size === 0
      if (healthy) return
      dbg('boot report (preferences did NOT reach a durable section):',
        'boundNs=', prefsScopeNs, 'kind=', prefsScopeKind,
        'status=', snap === null ? null : snap.status,
        'mode=', snap === null ? null : snap.mode,
        'writable=', snap === null ? null : snap.writable,
        'valueKeys=', snap && snap.value ? Object.keys(snap.value).length : 0,
        'settled=', prefsSettledOnce,
        'dirty=', Array.from(prefsDirty),
        'panelMounted=', panelMounted,
        'hostServes=', prefsServedNamespaces(),
        'candidates=', PREFS_ENTRY_CANDIDATES)
    }
    /* DIAG-ROUND5 (a host-vs-store value comparison printed on every load) was
       removed here: its cause was confirmed and fixed by the durable
       configForms transport, and dbg() is an unconditional console.warn, so the
       probe had become pure console noise on healthy pages. */
    let prefsBootReportTimer = null
    if (typeof setTimeout === 'function') {
      // After the mirror has had a fair chance to answer (the settle watch's own
      // budget), state the outcome once whether or not it worked. Tracked so the
      // dispose effect below can revoke it: after a teardown prefsScope is null,
      // which reads as "unhealthy" and would print a misleading boot report for
      // a page that is simply gone.
      prefsBootReportTimer = setTimeout(prefsReportBoot, PREFS_SETTLE_LIMIT * 500 + 500)
    }
    /* Repeatedly try to obtain a settings transport until one is servable. DSH
       web mounts plugin rows concurrently, so the settings service (and its
       describe mirror) can legitimately settle AFTER this theme's apply() runs;
       without this retry a single synchronous attempt that raced would leave
       prefsScope null forever and every subsequent toggle would silently stay
       page-local — the exact "works now, gone on refresh" symptom. */
    const rebindPrefs = (attempt) => {
      if (prefsScope !== null) return
      if (attempt > 40) { dbg('gave up binding a settings transport after retries; staying in-memory', 'hostServes=', prefsServedNamespaces()); return }
      let acquired = null
      try { acquired = acquirePrefsScope() } catch (e) { dbg('acquisition threw', e && e.message); acquired = null }
      if (acquired === null) {
        if (typeof setTimeout === 'function') {
          if (attempt % 8 === 0) dbg('waiting for a settings transport (attempt', attempt, ')')
          prefsBindTimer = setTimeout(() => rebindPrefs(attempt + 1), 250)
        }
        return
      }
      try {
        prefsBindScope(acquired)
      } catch (e) {
        // A throw in the middle of a bind leaves nothing usable behind: release
        // the slot and keep retrying instead of pretending a broken transport is
        // bound.
        prefsScope = null
        prefsScopeKind = null
        prefsScopeNs = null
        dbg('bind failed', e && e.message)
        if (typeof setTimeout === 'function') prefsBindTimer = setTimeout(() => rebindPrefs(attempt + 1), 250)
      }
    }
    // Kick off the (re)trying transport acquisition.
    rebindPrefs(0)
    // Dispose on run teardown (mirrors ctx.effect owned resources). One effect
    // owns the whole store — the earlier pair was a strict duplicate — and it
    // also releases the transport subscription: a ConfigForm is shared and
    // provider-owned, so leaving our listener behind would leak it into the
    // next run of this plugin in the same page.
    ctx.effect(() => () => {
      prefsDisposed = true
      prefsListeners.length = 0
      prefsReleaseSubscription()
      prefsScope = null
      prefsScopeKind = null
      prefsScopeNs = null
      prefsFieldValue = null
      onPrefsSettled = null
      if (prefsBindTimer !== null && typeof clearTimeout === 'function') clearTimeout(prefsBindTimer)
      prefsBindTimer = null
      if (prefsRetryTimer !== null && typeof clearTimeout === 'function') clearTimeout(prefsRetryTimer)
      prefsRetryTimer = null
      if (prefsSettleTimer !== null && typeof clearTimeout === 'function') clearTimeout(prefsSettleTimer)
      prefsSettleTimer = null
      if (prefsBootReportTimer !== null && typeof clearTimeout === 'function') clearTimeout(prefsBootReportTimer)
      prefsBootReportTimer = null
    })

    const RADIUS_KEY = 'dsh-theme-endfield-radius'
    const ENABLED_KEY = 'dsh-theme-endfield-enabled'
    const isEnabled = () => prefsGet(ENABLED_KEY) !== '0'
    const GLASS_KEY = 'dsh-theme-endfield-glass'
    const GLASS_OPTIONS = ['off', 'subtle', 'standard', 'strong']
    const readGlass = () => {
      const value = prefsGet(GLASS_KEY)
      return GLASS_OPTIONS.includes(value) ? value : 'off'
    }
    const syncGlass = () => {
      if (typeof document === 'undefined' || document.body === null) return
      const value = readGlass()
      if (isEnabled() && value !== 'off') document.body.setAttribute?.('data-endfield-glass', value)
      else document.body.removeAttribute?.('data-endfield-glass')
    }
    const syncRadiusMode = () => {
      // The bundle can run before <body> exists (see runLoader's DOMContentLoaded
      // deferral for the same window); a classList touch on null would throw and
      // kill the whole install. syncPaletteClass guards the same way.
      if (typeof document === 'undefined' || document.body === null) return
      const mode = prefsGet(RADIUS_KEY) || 'square'
      if (mode === 'round') document.body.classList.add('theme-endfield-round')
      else document.body.classList.remove('theme-endfield-round')
    }

    /* ---------- accent palette: 谷地黄 (default) / 武陵青 / 重燃赤 / 浸蓝 / 基石蓝 ----------
       The palette is ONE class on <body>; the stylesheet defines all five
       variable sets, so switching is a class flip with no restyling work here.
       Because the app applies its theme tokens as inline body styles and this
       theme's token overrides are var(--edge-accent) references, those tokens
       re-resolve on the same flip — no JS repaint, no theme.overrideTokens()
       re-registration.

       'valley' (谷地黄, signal yellow) is the DEFAULT, so an unset field and any
       unrecognised value both mean yellow. Only the exact literals 'wuling' /
       'ember' / 'abyss' / 'foundation' select the others, which keeps a corrupt
       stored value (schema rejects / outside the fallback) from silently changing
       the shipped look.

       The map is the single place that knows a palette's class name. Everything
       downstream asks activePalette() instead of testing one class by name, so a
       palette is one CSS block plus one entry here — and no consumer can keep
       quietly reporting "not wuling" for a palette it has never heard of.
       (That was the shape of the bug this refactor removes: the contour canvas
       used to ask isWulingPalette(), which would have painted a new palette with
       the YELLOW stroke and looked like the feature breaking on switch.)

       The one surface a class cannot reach is the contour canvas, which is painted
       by JS — hence syncPalette() redraws it after a flip. */
    const PALETTE_KEY = 'dsh-theme-endfield-palette'
    const PALETTE_CLASSES = {
      wuling: 'theme-endfield-wuling',
      ember: 'theme-endfield-ember',
      abyss: 'theme-endfield-abyss',
      foundation: 'theme-endfield-foundation',
    }
    /* Order is the shipped order, not a set: the settings row lists these as the
       options of its <select>, so this array is simultaneously the allow-list for
       a stored value and the order the user reads. The reading order is
       deliberate — default (warm), cool, hot, deep, ice. */
    const PALETTES = ['valley', 'wuling', 'ember', 'abyss', 'foundation']
    const readPalette = () => {
      const stored = prefsGet(PALETTE_KEY)
      return PALETTES.indexOf(stored) === -1 ? 'valley' : stored
    }
    /* Read from the DOM, not from storage: the canvas must match what is actually
       on screen. While the theme is switched off every class is absent, so the
       sheet keeps its default palette instead of following an ignored preference. */
    const activePalette = () => {
      if (typeof document === 'undefined' || document.body === null) return 'valley'
      const list = document.body.classList
      for (let i = 0; i < PALETTES.length; i++) {
        const cls = PALETTE_CLASSES[PALETTES[i]]
        if (cls !== undefined && list.contains(cls)) return PALETTES[i]
      }
      return 'valley'
    }
    const isWulingPalette = () => activePalette() === 'wuling'
    const isEmberPalette = () => activePalette() === 'ember'
    const isAbyssPalette = () => activePalette() === 'abyss'
    const isFoundationPalette = () => activePalette() === 'foundation'
    /* No nextPalette() any more: the settings row is a <select>, so "which one do
       I get" is answered by the option the user picked rather than by arithmetic
       over this array. The order above still matters — it is the option order. */
    const syncPaletteClass = () => {
      if (typeof document === 'undefined' || document.body === null) return
      const wanted = readPalette()
      for (const name of PALETTES) {
        const cls = PALETTE_CLASSES[name]
        if (cls === undefined) continue
        // The class only applies while the theme owns the page; unmount() drops it.
        if (isEnabled() && wanted === name) document.body.classList.add(cls)
        else document.body.classList.remove(cls)
      }
    }

    /* ---------- background ENDFIELD watermark (settings-toggleable) ----------
       Two independent switches:
         WATERMARK_KEY  — the watermark itself (default ON), shown on the hero page.
         WATERMARK_PERSIST_KEY — "keep showing it off the hero page" (default OFF),
           which also paints it on an active conversation / settings / any other page.
       On the hero page the mark is centred on the headline. Off the hero page there
       is no headline to follow, so it is centred in the conversation column instead
       and mounted INSIDE that column rather than on <body>: a fixed body child
       paints above the message text (it has no z-index competitor to lose to),
       which would wash out what the user is reading. See mountPointFor().

       Both placements must stay strictly BEHIND the app's own chrome. That is a
       z-index question in the hero case and it is genuinely subtle -- see the long
       note on s.zIndex in styleWatermark(); it is locked down by
       test/watermark-stacking.test.js, which compares real screenshots because a
       pointer-events:none layer cannot be hit-tested. */
    const WATERMARK_KEY = 'dsh-theme-endfield-watermark'
    const WATERMARK_PERSIST_KEY = 'dsh-theme-endfield-watermark-persist'
    const isWatermarkOn = () => prefsGet(WATERMARK_KEY) !== '0'
    // Default OFF: the hero-only behaviour stays the shipped default.
    const isWatermarkPersistOn = () => prefsGet(WATERMARK_PERSIST_KEY) === '1'
    /* Hash-free selectors only. DSH 0.1.2-rc.1 rebuilt its CSS modules and every
       hex hash changed (0/33 of the old pinned hashes survive), so anything of the
       form [class*='pXSMma_root'] dies silently on upgrade. The stable hooks are
       the semantic SUFFIX of the module class plus structural attributes:
         data-phase is rendered ONLY on ConversationRoot (settling|hero|active) and
         a status dot, and only ConversationRoot's class ends in '_root', so
         [class$='_root'][data-phase=…] names the conversation column exactly. */
    const isHeroVisible = () => {
      if (typeof document === 'undefined') return false
      const hero = document.querySelector('[class$="_root"][data-phase="hero"]')
      if (!hero) return false
      const r = hero.getBoundingClientRect()
      return r.width > 0 && r.height > 0
    }
    /** The visible conversation column — the persist-mode anchor and mount parent. */
    const findConversationRoot = () => {
      if (typeof document === 'undefined') return null
      const all = document.querySelectorAll('[class$="_root"][data-phase]')
      for (const el of all) {
        const r = el.getBoundingClientRect()
        if (r.width > 0 && r.height > 0) return el
      }
      return null
    }
    const findVisibleHeadline = () => {
      if (typeof document === 'undefined') return null
      /* DSH 0.2 renamed the hero headline export from '*_headlineText' to
         '*_headline' (HeroShell.module.css: "Hqq-bq_headline"); in the 0.2
         app.asar 'headlineText' occurs 0 times across all @deepseek-ai
         packages. Match both spellings so 0.1.2-rc.1-era builds keep working.
         Verified against 0.2.0-rc.2: hits only Hqq-bq_headline, never
         Hqq-bq_root/_stack/_titleGroup/_previewBadge, Dc7zOa_* or RlGAzG_*. */
      const all = document.querySelectorAll('[class$="_headline"], [class$="_headlineText"]')
      for (const h of all) {
        const r = h.getBoundingClientRect()
        if (r.width > 0 && r.height > 0) return h
      }
      return null
    }
    let watermarkEl = null
    let watermarkRaf = null
    let watermarkHost = null
    /* Where the mark belongs for the current page, and how it must stack there:
         hero    -> <body>, above the (empty) hero backdrop, following the headline.
         persist -> inside the conversation column, BEHIND the message text.
       Returning the parent alongside the mode keeps the two decisions in one place,
       so remount happens exactly when either the parent or the stacking changes. */
    const mountPointFor = () => {
      if (isHeroVisible()) return { mode: 'hero', parent: document.body }
      const conv = findConversationRoot()
      if (conv !== null) return { mode: 'persist', parent: conv }
      // No conversation column on screen (e.g. a full-page settings view). A body
      // child at z-index:-1 paints BELOW the body/frame's own opaque backgrounds
      // there and never shows, so prefer the app FRAME: while the mark is mounted
      // in it the stylesheet gives the frame isolation:isolate (the same pair of
      // properties the conversation column gets above), so -1 stays above the
      // frame background and strictly below the page content. body is only the
      // last resort for a page that has no frame at all. findAppFrame is declared
      // further down but only ever called from here at runtime, never during the
      // synchronous apply pass.
      const frame = findAppFrame()
      return { mode: 'persist', parent: frame !== null ? frame : document.body }
    }
    /* Park the hero mark where it cannot be seen. Used when the headline anchor
       is missing or measured zero (see positionWatermark) — issue #29's guard
       against the "wordmark plastered on the bottom edge" failure shape. */
    const hideWatermarkOffScreen = () => {
      const s = watermarkEl.style
      if (s.top !== '-9999px') s.top = '-9999px'
      if (s.transform !== '') s.transform = ''
    }
    const positionWatermark = () => {
      if (!watermarkEl) return
      if (watermarkEl.getAttribute('data-endfield-watermark') === 'persist') {
        // Centred in its own positioned parent — no per-frame measurement needed.
        return
      }
      const headline = findVisibleHeadline()
      /* No headline (host renamed the class again, transient mount) or a zero
         box: park the mark off-screen instead of leaving `top` empty. In hero
         mode styleWatermark() deliberately does not set `top`, and a fixed
         element with no top falls back to its static position — as <body>'s
         last child that is the BOTTOM EDGE of the viewport, the exact failure
         shape of issue #29 on DSH 0.2 where '*_headlineText' matched nothing.
         Failing closed (hidden) is always recoverable on the next sync; a mark
         smeared across the screen edge is a visible bug every time. */
      if (!headline) { hideWatermarkOffScreen(); return }
      const r = headline.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) { hideWatermarkOffScreen(); return }
      const cy = r.top + r.height / 2
      const cx = r.left + r.width / 2
      const vw = (typeof window !== 'undefined' && window.innerWidth) || (typeof document !== 'undefined' ? document.documentElement.clientWidth : 0)
      const top = (cy - 55) + 'px'
      const tx = 'translateX(' + (cx - vw / 2) + 'px)'
      // Only write when the value actually changed, so a stable layout costs nothing.
      if (watermarkEl.style.top !== top) watermarkEl.style.top = top
      if (watermarkEl.style.transform !== tx) watermarkEl.style.transform = tx
    }
    const watermarkRafLoop = () => {
      // Only the hero placement is measured per frame; persist mode is pure CSS, so
      // the loop must stop when the mode changes rather than spin for nothing.
      if (!watermarkEl || watermarkEl.getAttribute('data-endfield-watermark') !== 'hero') {
        watermarkRaf = null
        return
      }
      positionWatermark()
      watermarkRaf = (typeof requestAnimationFrame === 'function') ? requestAnimationFrame(watermarkRafLoop) : null
    }
    const styleWatermark = (el, mode) => {
      const s = el.style
      s.display = 'flex'
      s.alignItems = 'center'
      s.justifyContent = 'center'
      s.pointerEvents = 'none'
      s.fontWeight = '900'
      s.letterSpacing = '0.1em'
      s.color = 'var(--dsw-alias-label-primary)'
      s.textTransform = 'uppercase'
      s.userSelect = 'none'
      /* The theme's own face, via its own variable. It used to read
         --dsw-font-family directly, which now points at the APP's stack (the
         theme no longer overrides that token) — so reading it here would silently
         un-style the wordmark. --edge-font is body-scoped and falls back to the
         same stack, so this element is themed with or without the token. */
      s.fontFamily = 'var(--edge-font)'
      /* Strength comes from a CSS variable, never a literal number, so the two
         colour schemes can carry DIFFERENT alphas (defined in the stylesheet) and
         a scheme flip simply re-resolves the variable — no observer, no repaint
         logic here. An inline numeric opacity would also outrank the stylesheet,
         which is exactly what made this value unthemeable before. */
      s.opacity = 'var(--edge-wm-alpha)'
      if (mode === 'hero') {
        s.position = 'fixed'
        s.left = '0'
        s.right = '0'
        s.top = ''
        s.bottom = ''
        s.height = '110px'
        /* z-index 0, NOT 1 — this is the fix for the wordmark painting on top of
           the app's own popovers, and the cause was a z-index TIE:
             the hero composer wrapper ('*_composerHero') is position:relative +
             z-index:1, so it IS a stacking context and the model-select menu's
             z-index:20 is trapped inside it; that 20 never competes at body level.
           The mark used to be z-index:1 too — the same level as composerHero in
           the root stacking context — and ties are broken by DOM order. Appended
           to <body> last, the mark won every tie and painted over the whole
           composer subtree, dropdown included (measured: 12027 changed pixels
           inside the opaque menu box, matching 11002 px found in a real capture).
           At 0 it loses to composerHero (1), the tabs (1) and the composer seat
           (7), yet still paints ABOVE the app frame's own opaque bg-base: the
           frame is position:relative with z-index:auto, so it creates no stacking
           context, both boxes paint in the same step, and the mark is still the
           later sibling. Verified by test/watermark-stacking.test.js. */
        s.zIndex = '0'
        /* The size travels with the per-palette word (see --edge-wordmark-size):
           a longer mark at this size would clip at the frame edge. The fallback
           is the shipped 9.5vw so the mark still sizes itself with the theme
           stylesheet detached. */
        s.fontSize = 'var(--edge-wordmark-size, 9.5vw)'
        s.transform = ''
      } else {
        // Fill the conversation column and sit behind its content. z-index:-1 paints
        // below in-flow text but still above the column's own background, which is
        // why the column is given `isolation: isolate` in the stylesheet: without a
        // stacking context there, -1 would slide behind that background and vanish.
        s.position = 'absolute'
        s.left = '0'
        s.right = '0'
        s.top = '0'
        s.bottom = '0'
        s.height = ''
        s.zIndex = '-1'
        /* The size travels with the per-palette word (see --edge-wordmark-size):
           a longer mark at this size would clip at the frame edge. The fallback
           is the shipped 9.5vw so the mark still sizes itself with the theme
           stylesheet detached. */
        s.fontSize = 'var(--edge-wordmark-size, 9.5vw)'
        s.transform = ''
      }
    }
    const syncWatermarkVisibility = () => {
      /* Streaming fast path. A mounted persist-mode mark is still correctly
         placed while (a) the switches that could turn it off are unchanged,
         (b) no hero root exists in the document and (c) its host is still
         attached — all three decidable WITHOUT a single getBoundingClientRect.
         The observer fires on every body mutation batch, so during token
         streaming this used to run the full mountPointFor() below (several
         querySelector(All) + rect reads = one forced layout) per frame. Any
         check failing here falls through to the full decision, so every real
         transition — theme off, hero appearing, host detached, persist flipped
         off — is still caught on the same batch. */
      if (watermarkEl !== null && watermarkHost !== null && watermarkHost.isConnected
        && typeof document !== 'undefined'
        && watermarkEl.getAttribute('data-endfield-watermark') === 'persist'
        && isEnabled() && isWatermarkOn() && isWatermarkPersistOn()
        && document.querySelector('[class$="_root"][data-phase="hero"]') === null) return
      const on = isEnabled() && isWatermarkOn()
      const target = on ? mountPointFor() : null
      // Off the hero page the mark only survives when the persist switch is on.
      // parent can be null during very early boot (no <body> yet) — never mount.
      const shouldShow = target !== null && target.parent !== null
        && (target.mode === 'hero' || isWatermarkPersistOn())
      if (shouldShow && watermarkEl) {
        // A page change can flip the mode or move the parent — restyle/reparent in place.
        if (watermarkEl.getAttribute('data-endfield-watermark') !== target.mode) {
          watermarkEl.setAttribute('data-endfield-watermark', target.mode)
          styleWatermark(watermarkEl, target.mode)
        }
        if (watermarkHost !== target.parent) {
          target.parent.appendChild(watermarkEl)
          watermarkHost = target.parent
        }
      } else if (shouldShow && !watermarkEl) {
        const el = document.createElement('div')
        el.setAttribute('data-endfield-watermark', target.mode)
        /* Translation-proofing. The wordmark is a brand name that must never be
           rewritten by Chrome/Edge "translate this page", a Google Translate widget
           or a translator extension.
           The real defence is structural: the glyphs come from CSS `content` on a
           ::before (see the stylesheet), so there is NO DOM text node to translate —
           text-walking translators cannot see it at all. The attributes below are the
           declarative belt-and-braces for anything that inspects the element itself:
             translate="no"   — the HTML5 opt-out honoured by Chrome/Edge translate
             class notranslate — Google Translate's own opt-out hook
             lang="en"        — stops "this looks like Chinese page text" heuristics
           aria-hidden keeps a purely decorative mark out of the accessibility tree. */
        el.setAttribute('translate', 'no')
        el.setAttribute('lang', 'en')
        el.setAttribute('aria-hidden', 'true')
        el.className = 'notranslate'
        styleWatermark(el, target.mode)
        target.parent.appendChild(el)
        watermarkEl = el
        watermarkHost = target.parent
      } else if (!shouldShow && watermarkEl) {
        if (watermarkEl.parentNode) watermarkEl.parentNode.removeChild(watermarkEl)
        watermarkEl = null
        watermarkHost = null
      }
      // While visible, follow the headline every frame (page switches, sidebar
      // width changes, animations) — no reliance on observer timing. The persist
      // placement is pure CSS, so it needs no frame loop.
      const needsLoop = watermarkEl !== null && watermarkEl.getAttribute('data-endfield-watermark') === 'hero'
      if (needsLoop && !watermarkRaf && typeof requestAnimationFrame === 'function') {
        watermarkRaf = requestAnimationFrame(watermarkRafLoop)
      } else if (!needsLoop && watermarkRaf !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(watermarkRaf)
        watermarkRaf = null
      }
    }
    const onWatermarkResize = () => { if (watermarkEl) positionWatermark() }
    let contourScrollHook = () => {}
    let contourScrollEndHook = () => {}
    const onContourScrollEvent = () => { contourScrollHook() }
    const onContourScrollEndEvent = () => { contourScrollEndHook() }
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('resize', onWatermarkResize)
      window.addEventListener('scroll', onContourScrollEvent, true)
      window.addEventListener('scrollend', onContourScrollEndEvent, true)
    }
    let watermarkObserver = null
    /* Assigned to syncContour once that is defined below. Declared here as a real
       mutable binding rather than referenced directly, because a `const` declared
       later is in its temporal dead zone during apply() — and `typeof` does NOT
       protect against a TDZ ReferenceError the way it does for an undeclared name. */
    let contourSyncHook = () => {}
    /* Same seam for the output-scroll animator: it too has to attach to nodes the
       app renders asynchronously (the conversation scrollport), and the observer
       below is already the page's "something changed, re-attach" channel. Declared
       here as a real binding and assigned in the fragment that defines it, for the
       TDZ reason given above. */
    let scrollAnimSyncHook = () => {}
    /* The bundle can be evaluated before <body> exists (the same window runLoader
       defends with a DOMContentLoaded deferral). The old code created the observer
       only when body was already there and never retried, so an early-boot apply
       left the watermark and the contour sheet without their (re)attach channel
       for good. Deferred install instead, and right after installing, catch up on
       everything the observer missed while it did not exist yet. */
    const installWatermarkObserver = () => {
      if (watermarkObserver !== null) return
      if (typeof MutationObserver === 'undefined' || typeof document === 'undefined' || document.body === null) return
      watermarkObserver = new MutationObserver(() => {
        syncWatermarkVisibility()
        // The app frame does not exist during early boot and is replaced on some
        // route changes, so the layer has to be able to (re)attach later. This
        // fires on every DOM change on the page, including every streaming token,
        // so the hook's first act is an O(1) "still attached?" check.
        contourSyncHook()
        scrollAnimSyncHook()
      })
      watermarkObserver.observe(document.body, { childList: true, subtree: true })
    }
    const watermarkObserverLate = () => {
      installWatermarkObserver()
      if (watermarkObserver === null) return
      syncWatermarkVisibility()
      contourSyncHook()
      scrollAnimSyncHook()
    }
    if (typeof document !== 'undefined' && document.body !== null) installWatermarkObserver()
    else if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', watermarkObserverLate, { once: true })
    }

    /* ---------- contour (topographic) background ------------------------------
       A signal-yellow topographic sheet behind the whole app, in the style of the
       supplied reference: nested closed loops forming irregular "islands", thin
       even strokes, organic spacing.

       Two independent switches, each a no-op when off:
         CONTOUR_KEY        the layer itself (default OFF — it is decoration).
         CONTOUR_ANIM_KEY   the field slowly morphs (islands breathe/drift).

       HOW IT IS DRAWN. The lines are real iso-contours of a scalar field, not a
       tiled bitmap or a hand-drawn path set, because the field is what makes the
       animation coherent: morphing one field and re-extracting gives loops that
       merge and split like terrain, which a translated texture cannot do.
         field  = sum of gaussian bumps of mixed sign (peaks AND basins)
         lines  = marching squares at ~20 evenly spaced levels
         joins  = segments stitched into polylines via EDGE IDS
       Stitching turns thousands of loose segments into ~85 continuous strokes, so
       the whole sheet is drawn as one canvas path instead of thousands of moveTo
       pairs.

       WHERE IT IS MOUNTED, and why this specific parent. Measured from the app's
       own CSS, three elements paint an OPAQUE --dsw-alias-bg-base over any
       body-level layer: the app frame ([class$='_frame']), the conversation column
       ([class$='_root'] inside the centre column) and the details column. A fixed
       <body> child would therefore be invisible on every real page. The layer is
       instead a child of the app FRAME, with those descendant fills neutralised to
       transparent while the layer is mounted (the :has() guard makes all of it
       vanish when off).
       The frame is already position:relative and creates NO stacking context, so
       an inset:0 z-index:0 child sits above the frame's own background and below
       every positioned descendant. The sidebar keeps its own colour because in
       this theme --dsw-specific-sidebar-fill and --dsw-alias-bg-base are the same
       value, so making it transparent changes no pixel except letting the sheet
       through.

       DENSITY. Level and bump counts adapt to the viewport: a phone-width frame
       draws fewer levels (wider line spacing) and fewer islands, because the
       desktop-tuned constants squeezed into a narrow frame read as a tangled
       pile. See the note on VIEWPORT-ADAPTIVE DENSITY below.

       COST. One canvas, throttled, and completely idle when the switch is off:
         static  one extraction, redrawn only on resize/scheme change;
         animated ~24fps, measured in the verification renderer at 1440x900,
                  step 10 (145x91 grid), 20 levels, 22 bumps:
                    naive per-point evaluation  8.30 ms/frame
                    bounded scatter (used here) 4.40 ms/frame  -> 1.9x faster
                  Bounded scatter is the reason this is affordable: a gaussian is
                  numerically dead past ~2.6 sigma, so each bump writes only the
                  cells inside its own bounding box instead of every bump being
                  evaluated at every grid point. */
    const CONTOUR_KEY = 'dsh-theme-endfield-contour'
    const CONTOUR_ANIM_KEY = 'dsh-theme-endfield-contour-anim'
    const CONTOUR_FPS_KEY = 'dsh-theme-endfield-contour-fps'
    const CONTOUR_SPEED_KEY = 'dsh-theme-endfield-contour-speed'
    const CONTOUR_SCROLL_PAUSE_KEY = 'dsh-theme-endfield-contour-scroll-pause'
    const CONTOUR_TRAIL_KEY = 'dsh-theme-endfield-contour-trail'
    const CONTOUR_FPS_OPTIONS = [24, 60, 120]
    const CONTOUR_SPEED_OPTIONS = [1, 2, 4]
    const CONTOUR_PHASE_STEP = 1 / 150
    // Default OFF (=== '1'): a background pattern must be opt-in.
    const isContourOn = () => prefsGet(CONTOUR_KEY) === '1'
    // Defaults ON, so enabling the layer shows the effect at once; it is
    // meaningless while the layer itself is off.
    const isContourAnimOn = () => prefsGet(CONTOUR_ANIM_KEY) !== '0'
    const readContourFps = () => {
      const fps = Number(prefsGet(CONTOUR_FPS_KEY))
      return CONTOUR_FPS_OPTIONS.includes(fps) ? fps : 24
    }
    const readContourSpeed = () => {
      const speed = Number(prefsGet(CONTOUR_SPEED_KEY))
      return CONTOUR_SPEED_OPTIONS.includes(speed) ? speed : 2
    }
    const isContourScrollPauseOn = () => prefsGet(CONTOUR_SCROLL_PAUSE_KEY) !== '0'
    const isContourTrailOn = () => prefsGet(CONTOUR_TRAIL_KEY) === '1'

    /* Optional pointer deformation, adapted from the Endfield Glass plugin.
       Only the latest mouse position is consumed by each existing contour frame:
       no second rAF, no pointer-handler layout reads, no persistent coordinates.
       Head and tail quotas are fixed before age decay, so expiring an old point
       cannot brighten surviving points. The history is bounded at 24 samples. */
    const createContourTrail = () => {
      const points = []
      const prune = (now) => {
        while (points.length && now - points[0].t > 2700) points.shift()
      }
      return {
        clear() { points.length = 0 },
        view(now) { prune(now); return points },
        push(x, y, time, now) {
          if (![x, y, now].every(Number.isFinite) || now < 0) return false
          prune(now)
          // Some browsers use epoch timestamps. Use the reception clock for
          // those, but keep a trustworthy event's real age after a busy frame.
          const t = Number.isFinite(time) && time >= 0 && time < 1e12 && time <= now + 4
            ? Math.min(time, now) : now
          if (now - t > 2700) return false
          const last = points[points.length - 1]
          if (last && (t - last.t < 8 || (x - last.x) ** 2 + (y - last.y) ** 2 < 4)) return false
          if (points.length === 24) points.shift()
          points.push({ x, y, t })
          return true
        },
      }
    }
    const contourOverlayTrail = (field, points, now) => {
      const { cols, rows, step, F } = field
      // A smooth Gaussian is added AFTER the ambient smoothing/EMA. It never
      // enters previous, so it responds immediately and leaves no temporal ghost.
      // 28 CSS px approximates the original 26 px kernel after spatial smoothing.
      const sigma = 28, radius = sigma * Math.sqrt(2 * 6.76)
      const inv = 1 / (2 * sigma * sigma)
      for (let rank = 0; rank < points.length; rank++) {
        const point = points[points.length - 1 - rank]
        const age = now - point.t
        if (age < 0 || age > 2700) continue
        const quota = rank === 0 ? .9 : .6 * .2 * Math.pow(.8, rank - 1)
        const amplitude = quota * Math.exp(-age / 900)
        const i0 = Math.max(0, Math.floor((point.x - radius) / step))
        const i1 = Math.min(cols - 1, Math.ceil((point.x + radius) / step))
        const j0 = Math.max(0, Math.floor((point.y - radius) / step))
        const j1 = Math.min(rows - 1, Math.ceil((point.y + radius) / step))
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const q = ((i * step - point.x) ** 2 + (j * step - point.y) ** 2) * inv
          if (q >= 6.76) continue
          const t = Math.max(0, (q - 4.8) / (6.76 - 4.8))
          F[j * cols + i] += amplitude * Math.exp(-q) * (1 - t * t * (3 - 2 * t))
        }
      }
    }

    /* Deterministic PRNG (mulberry32), used with a PER-PAGE-LOAD seed.
       Determinism is still required WITHIN one load: contourBuild() is re-run on
       every resize, and if the bump layout were re-drawn from Math.random() each
       time, dragging the window would reshuffle the whole landscape instead of
       re-fitting it. So the seed is drawn once per load and reused for every
       rebuild in that load.
       It used to be a hardcoded constant, which made the "random" terrain the
       SAME picture on every single visit -- measured: two independent page loads
       produced 85 paths and 42497px of stroke, identical vertex for vertex. */
    const contourRng = (seed) => {
      let a = seed >>> 0
      return () => {
        a = (a + 0x6D2B79F5) >>> 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
      }
    }
    /* One seed per page load. crypto.getRandomValues() when available, else a
       time/Math.random mix -- neither global is guaranteed in this sandbox, so both
       are probed rather than assumed. Forced to a non-zero uint32 because
       mulberry32 seeded with 0 is a legal but needlessly degenerate start. */
    const contourSeed = (() => {
      let s = 0
      const c = (typeof crypto !== 'undefined' && crypto
        && typeof crypto.getRandomValues === 'function') ? crypto : null
      if (c !== null) {
        try {
          const buf = new Uint32Array(1)
          c.getRandomValues(buf)
          s = buf[0]
        } catch (e) { s = 0 }
      }
      if (s === 0) {
        const t = (typeof Date !== 'undefined' && typeof Date.now === 'function') ? Date.now() : 0
        const r = (typeof Math !== 'undefined' && typeof Math.random === 'function') ? Math.random() : 0
        s = ((t ^ Math.floor(r * 0xFFFFFFFF)) >>> 0)
      }
      return (s >>> 0) || 0x5eed4242
    })()

    let contourHost = null      // the frame element the layer is mounted in
    let contourWrap = null      // positioned wrapper holding the canvas
    let contourLineCv = null
    let contourRaf = null
    let contourRo = null        // ResizeObserver on the frame
    let contourPaths = []       // stitched polylines
    let contourGeom = null      // { w, h, cols, rows, step } of the current field
    let contourField = null     // typed-array state, rebuilt only on resize
    let contourLastField = -1   // timestamp of the last field extraction
    let contourLastCost = 0     // measured cost of the last refresh (ms); ~0 while the worker paints
    let contourPhase = 0
    const contourTrail = createContourTrail()
    let contourTrailPointer = null
    let contourTrailListening = false
    let contourTrailPainted = false
    let contourMotionQuery = null
    /* A DPR change (window moved between monitors, browser zoom) leaves the CSS
       geometry untouched, so the ResizeObserver never fires and the sheet keeps
       rasterizing at the old device ratio. The 'resolution' query fires exactly
       when devicePixelRatio changes. */
    let contourResolutionQuery = null
    /* Last applied animation state. Declared HERE, above every function that touches
       it, because contourTeardown() assigns it and is itself reachable from
       unmount() — a `let` declared further down would still be in its temporal dead
       zone at that point and throw a ReferenceError. */
    let contourSwitchSig = ''
    /* One-shot report for the failure mode that made issue #45 look like a dead
       feature rather than a broken locator: a rendered shell, an enabled switch,
       and no frame we can honestly mount into. Repeating it per mutation would
       flood the console, so it fires at most once per page. */
    let contourFrameWarned = false

    const CONTOUR_STEP = 6      // balanced sampling/detail point for 1px contour strokes
    const CONTOUR_LEVELS = 20
    const CONTOUR_SPAN = 1.45   // levels span [-SPAN, +SPAN]
    /* GRID-CELL CAP. Every pass of the sheet — evaluate, extract, and the draw
       list — is linear in cols*rows, and cols*rows grows with the SQUARE of the
       viewport. Past this cap the sampling step grows instead, which keeps the cost
       of one sheet roughly constant in frame AREA. The cap is set so every ordinary
       window keeps the shipped 6px grid byte-for-byte (1440x900 is 36k cells,
       1920x1080 is 58k); only genuinely large canvases coarsen, and the spline still
       rounds the coarser polyline at a 1px stroke. (The worker's backing-store
       limit is a different axis — the canvas is frame-sized whatever the grid —
       and is handled where frames are sent; see contourWorkerDprFor below.) */
    const CONTOUR_MAX_CELLS = 60000
    /* Bump radius floor, in grid samples. The radius was `(0.05..0.14) * min(w, h)`,
       which ties the terrain's feature size to the frame's SHORTER side: in a short
       (or very narrow) frame the gaussians shrink below the sampling step and the
       field becomes ALIASED — adjacent samples jump across many levels, so marching
       squares emits tightly nested rings with hairpin cusps that read as tangled,
       piled-up lines instead of terrain. Reproduced at 1440x130 (at 1440x60 it
       degenerates into bracket-shaped debris). Four samples per sigma is where the
       crossings stop racing each other; at any ordinary window the relative term is
       already far above this floor, so the shipped look is unchanged. */
    const CONTOUR_MIN_BUMPSAMPLES = 4
    /* Chaikin pass budget by extracted-vertex count. Each pass DOUBLES the point
       count, so three passes hand the painter 8x the extracted vertices (measured
       37,865 bezierCurveTo per sheet at 1440x900 from ~4.7k extracted). A sheet at or
       under CONTOUR_SMOOTH_FULL keeps the shipped three passes, so ordinary windows
       render exactly as before; a bigger sheet drops to two and then one, where the
       clamped cubic below is still doing the rounding and a 1px stroke cannot show
       the difference. */
    const CONTOUR_SMOOTH_FULL = 8000
    const CONTOUR_SMOOTH_LIMIT = 20000
    /* Animation duty-cycle ceiling for the SYNCHRONOUS painter. When the worker is
       driving the sheet, one refresh costs well under a millisecond and this clamp
       never binds; when the canvas is large enough that the worker refuses it (or the
       worker is unavailable) the draw runs on the main thread, and a sheet that costs
       more than its nominal frame must give the thread back rather than queue another
       update. The phase still advances by exactly one nominal step per UPDATE — never
       by the elapsed wall-clock gap, which is what made the morph twitch — so a
       loaded machine sees the same motion played back at a lower rate. */
    const CONTOUR_DUTY = 0.5
    /** Sampling step for a viewport: the shipped 6px grid, coarsened only when the
     *  cell count would otherwise blow past CONTOUR_MAX_CELLS. */
    const contourStepFor = (w, h) => {
      let step = CONTOUR_STEP
      const cells = (s) => (Math.ceil(w / s) + 1) * (Math.ceil(h / s) + 1)
      while (step < 40 && cells(step) > CONTOUR_MAX_CELLS) step += 1
      return step
    }
    /* DEVICE-RATIO BUDGET for the worker renderer. The worker rejects any frame
       whose backing store would pass its 8M-pixel budget (src/contour/
       contour-worker.js), and a canvas at the frame's full device size blows past
       it on the common large/HiDPI viewports — 1080p@2x, 1440p@1.5x and 4K@1x are
       all ~8.3M device pixels, so the first frame threw 'invalid frame', latched
       the failure, and the advertised Worker/WebGL option never engaged for those
       users at all. The sampling step cannot help: the canvas is the whole frame
       at device resolution regardless of the grid. Scale the device ratio down to
       the budget instead of dooming the off-main-thread renderer — the canvas
       keeps its CSS size, and at these sizes the few percent of missing device
       pixels are invisible at a 1px stroke. Below the budget the ratio passes
       through unchanged, so every ordinary window is bit-identical. */
    const CONTOUR_WORKER_PIXEL_BUDGET = 8000000
    const contourWorkerDprFor = (w, h, dpr) => {
      /* 99% of the budget: the worker rounds each axis to whole device pixels,
         and the two roundings can push the product a fraction of a percent over. */
      const budget = Math.sqrt((CONTOUR_WORKER_PIXEL_BUDGET * 0.99) / (w * h))
      return budget < dpr ? Math.max(0.1, budget) : dpr
    }
    /* VIEWPORT-ADAPTIVE DENSITY. The shipped look was tuned on a desktop frame:
       20 levels over the +/-1.45 span and 22 gaussian bumps. Those are per-AREA
       constants, but the sheet is judged per-VIEWPORT -- a phone-width frame
       squeezes the same 21 lines and 22 islands into a fraction of the width, so
       the nested rings tighten until they read as a tangled pile (reproduced at
       375x812: islands merge into stacked bullseyes across the whole sheet).

       The lever is the level count: line spacing is span*2/LEVELS of field, which
       scales the on-screen median gap directly. Below a 640px short side the
       level count eases down toward 10 (the gap roughly doubles at the floor) and
       the bump count eases toward 10 so islands stay separated instead of
       stacking; at and above 640px both return the shipped values, so every
       desktop window renders exactly as before. 640px is the boundary above which
       phone widths (360-430) and narrow split panes no longer dominate the short
       side; the 320px floor keeps the smallest usable frame a coherent picture.
       contourBuildCandidate(), contourCoverageScore() and contourExtract() all
       derive from these, so the layout validator judges a viewport against the
       density that viewport will actually draw. */
    const CONTOUR_DENSITY_ANCHOR = 640 // short side at/above which density is the shipped one
    /* Block-bodied on purpose: the splice-style tests and the worker build pull
       kernel functions out by brace balance, which a one-line arrow breaks. */
    const contourMinSide = (w, h) => {
      return Math.min(w, h)
    }
    /* 0 at the 320px floor, 1 at the 640px anchor, linear in between. */
    const contourDensityT = (w, h) => {
      return Math.max(0, Math.min(1,
        (contourMinSide(w, h) - 320) / (CONTOUR_DENSITY_ANCHOR - 320)))
    }
    const contourLevelsFor = (w, h) => {
      const t = contourDensityT(w, h)
      return Math.max(6, Math.round(10 + t * (CONTOUR_LEVELS - 10)))
    }
    const contourBumpsFor = (w, h) => {
      const t = contourDensityT(w, h)
      return Math.max(6, Math.round(10 + t * (22 - 10)))
    }
    const contourFieldFps = () => readContourFps()
    /* Speck rejection. Marching squares legitimately produces two kinds of debris
       that read as "mysterious little dots" rather than terrain:

         1. OFF-CANVAS SLIVERS. The grid is ceil(w/step)+1 by ceil(h/step)+1, so its
            last row/column lands ON or BEYOND the canvas edge (measured at
            1432x753: +8px horizontally, +7px vertically). Contours found out there
            are clipped to a stub, or to nothing at all: of 85 paths, 33 held
            vertices outside the canvas and 3 had ZERO visible length -- pure cost,
            no pixels.
         2. APEX RINGS. Within a couple of grid cells of a gaussian peak the
            innermost level closes into a tiny circle. Measured: 4 closed rings with
            a bounding box under 26x26, the smallest 11.8x15.1px.

       Both are judged against the sheet's OWN scale, not an absolute guess. The
       inter-line gap was measured over 7322 samples: median 21px, p25 13px. A ring
       whose whole bounding box is under one line spacing cannot read as a nested
       island -- there is no room for a neighbour inside it -- so it reads as a dot.
       MIN_VISIBLE_LEN removes fragments too short to be a stroke; dropping
       everything under 40px costs 0.223% of total ink length, so this is debris
       removal, not thinning. */
    const CONTOUR_MIN_LEN = 40      // px of on-canvas stroke; below this it is a speck
    const CONTOUR_MIN_RING_BOX = 21 // px; one median line spacing
    /* keep() judges the RAW stitched polyline, but contourRefresh(false) redraws it as
       a smoothed curve (Chaikin corner-cutting followed by a clamped cubic spline),
       which does not follow the raw polyline exactly: corner-cutting drops the
       sharp extremes, so measured against the real output a path can land slightly
       SHORTER or with a slightly smaller box than its raw form -- and a raw
       measurement sitting just above a threshold can still draw a speck. Observed
       exactly that: raw-clean runs still emitted a 35.1px stroke and 15.4x17.8 /
       2.1x20.1 rings.
       The thresholds are therefore applied with headroom, and the smoothing
       shrinks a path by at most one half-segment at each end (segments average
       7.8px), so ~1.35x on length and ~1.5x on ring box covers it with margin. */
    const CONTOUR_KEEP_LEN = CONTOUR_MIN_LEN * 1.35
    const CONTOUR_KEEP_RING = CONTOUR_MIN_RING_BOX * 1.5
    /* Minimum level bands a coverage cell's field must sweep for that region to read
       as terrain. Measured: at 1 the predicate passed cells that rendered 0.16-0.44%
       ink (a level grazing one corner), so 1 is geometrically true but visually
       blank. 3 is the smallest value that survived the sweep below without pushing
       the re-roll loop to its attempt cap. */
    const CONTOUR_MIN_CROSSINGS = 3
    /* ...but a crossing COUNT is not ink. Three bands can all graze one corner of a
       cell and leave it nearly empty, so the count alone does not certify the thing
       the coverage test asserts (rendered ink per cell). That gap is what made
       contour-specks flaky: on a CI rasterizer the thinnest accepted layouts measured
       0.47% against the 0.6% line while the validator reported them sound.

       So each region is ALSO scored by a cheap ink proxy: for every field quad inside
       it, count the drawn levels that fall inside that quad's clamped corner range.
       One such incidence means the isoline passes through that quad, i.e. roughly
       `step` px of stroke, so summing them tracks the region's line length without
       running marching squares or an extraction inside the validator.

       Calibrated on 400 random layouts at 1406x756 and 1440x757 against the REAL
       extracted stroke length per 8x5 region (striated at 8 substeps per segment):
         ink proxy  47-52  ->  182-201px of stroke in the thinnest region
         ink proxy      80  ->  ~310px
         ink proxy      92  ->  ~437px   (median layout)
       The floor below therefore lifts the guaranteed thinnest region from ~182px to
       ~310px, which is the margin the pixel metric needed. Cost over 300 seeds: mean
       attempts 3.97 -> 8.06, p95 24, and 2 of 300 loads reach the 32-attempt cap
       (0.7%, against 0 at the old floor) - those ship the best of the 32, whose
       thinnest region sits just under the floor, so even the fallback improves on
       today's worst case. The alternatives were measured, not guessed: 4 CROSSINGS
       exhausts the cap on 39% of loads and ink 100 on 11%, while a 1px sample stride
       with an alpha>0 threshold moves the same cell by only 1.25x - i.e. the thin
       cells are genuinely thin, not a measurement artifact. */
    const CONTOUR_MIN_INK = 80

    const isDarkScheme = () => typeof document !== 'undefined'
      && document.body
      && document.body.hasAttribute('data-ds-dark-theme')

    /* Someone who asked the OS for less motion gets the pattern without the motion.
       The boot plate already honours this (see finish()), so the contour sheet must
       not be the one animated surface that ignores it. The layer itself still
       renders — a static topographic texture is not motion — but the field morph
       does not start. This is checked live rather than cached so changing the OS
       setting takes effect on the next reconciliation. */
    const prefersReducedMotion = () => typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const contourWantsAnim = () => isContourAnimOn() && !prefersReducedMotion()
      && !contourLoaderActive && !contourScrollPaused
      && (typeof document === 'undefined' || !document.hidden)
    let contourLoaderActive = false
    let contourScrollPaused = false
    let contourScrollTimer = null
    let contourResizePending = false
    const contourHasScrollEnd = typeof window !== 'undefined' && 'onscrollend' in window
    const contourPauseOnScroll = () => {
      if (!isEnabled() || contourWrap === null || !isContourScrollPauseOn() || !isContourAnimOn()) return
      if (!contourScrollPaused) {
        contourScrollPaused = true
        if (contourWorker) contourWorker.pending = null
        contourSwitchSig = ''
        contourStopLoop()
      }
      if (!contourHasScrollEnd && typeof setTimeout === 'function') {
        if (contourScrollTimer !== null && typeof clearTimeout === 'function') clearTimeout(contourScrollTimer)
        contourScrollTimer = setTimeout(() => {
          contourScrollTimer = null
          contourScrollPaused = false
          contourSwitchSig = ''
          contourApplySwitches()
        }, 10)
      }
    }
    const contourResumeAfterScroll = () => {
      if (!contourScrollPaused) return
      if (contourScrollTimer !== null && typeof clearTimeout === 'function') clearTimeout(contourScrollTimer)
      const resume = () => {
        contourScrollTimer = null
        contourScrollPaused = false
        contourSwitchSig = ''
        if (contourResizePending && contourHost !== null) {
          contourResizePending = false
          if (contourSizeTo(contourHost)) {
            contourRefresh(true)
          }
        }
        contourApplySwitches()
      }
      if (typeof setTimeout === 'function') contourScrollTimer = setTimeout(resume, 10)
      else resume()
    }
    const onContourScroll = () => { contourPauseOnScroll() }
    const onContourScrollEnd = () => { contourResumeAfterScroll() }
    contourScrollHook = onContourScroll
    contourScrollEndHook = onContourScrollEnd
    const contourPauseForLoader = () => {
      contourLoaderActive = true
      if (contourWrap !== null && contourRaf !== null) {
        contourSwitchSig = ''
        contourStopLoop()
      }
    }
    const contourResumeAfterLoader = () => {
      contourLoaderActive = false
      if (contourWrap !== null) {
        contourSwitchSig = ''
        contourApplySwitches()
      }
    }

    /** Allocate the field + marching-squares scratch buffers for a viewport size. */
    const contourBuild = (w, h) => {
      /* ACCEPT-OR-REROLL. A random layout is not automatically a GOOD layout, and
         this is the concrete lesson from making the seed per-load: the old fixed
         seed had silently guaranteed a well-spread field, and once real randomness
         arrived, some layouts left regions with no contour lines at all. Measured on
         the 8x5 coverage grid ("near-empty" = under 0.6% ink):
             independent uniform placement   5 failures in 12 seeds (up to 3 cells)
             stratified placement alone      6 failures in 24 seeds (down to 0.00%)
         Stratification fixes clumping but cannot fix the real mechanism: lines
         appear only where the field CROSSES one of the 21 fixed levels, so a region
         that is locally flat between two levels is blank no matter how the bumps
         sit. Forcing a gradient steep enough to guarantee a crossing per cell would
         take ~9.5 parallel lines across the width, which reads as stripes, not
         terrain -- so distorting the field is the wrong lever.
         Instead the candidate layout is CHECKED against the same invariant the test
         asserts, and rejected if it fails. Each attempt is cheap (one field
         evaluation on a coarse grid, no extraction, no drawing) and bounded, so the
         worst case is a handful of evaluations at mount/resize time only.

         The two halves are BOTH load-bearing, which was verified rather than
         assumed -- with the validator in place but placement reverted to uniform,
         4 of 8 loads exhausted the 12-attempt cap and shipped a fallback layout
         (one run in four still rendered a blank cell). Stratification is what makes
         an acceptable layout the common case: mean 2.5 candidates, max 6, never at
         the cap. Validation is what makes it a guarantee. */
      const attempts = 32
      const step = contourStepFor(w, h)
      let best = null
      for (let attempt = 0; attempt < attempts; attempt++) {
        const cand = contourBuildCandidate(w, h, attempt, step)
        const score = contourCoverageScore(cand, w, h)
        /* Prefer more crossing bands, then more ink in the thinnest region. The
           tiebreak only matters if every attempt fails validation and the best of the
           32 ships — measured at 0 of 200 seeds with the floor in place. */
        if (best === null || score.worst > best.score.worst
          || (score.worst === best.score.worst && score.ink > best.score.ink)) best = { cand, score }
        // Comfortably above the 0.6%-ink failure line, in field terms: every cell
        // must contain a spread of values wider than one level gap, so at least one
        // level is guaranteed to cross it.
        if (score.ok) break
      }
      contourField = best.cand.field
      contourGeom = { w, h, cols: best.cand.cols, rows: best.cand.rows, step }
    }

    /* One candidate landscape. `salt` varies the draw per attempt while staying
       deterministic for a given page load, so a resize reproduces the same accepted
       layout instead of reshuffling the terrain under the user. */
    const contourBuildCandidate = (w, h, salt, step) => {
      const cols = Math.ceil(w / step) + 1
      const rows = Math.ceil(h / step) + 1
      /* Bump count adapts to the viewport -- see the note on VIEWPORT-ADAPTIVE
         DENSITY. At or above the 640px short side this is the shipped 22, and a
         narrow frame gets fewer islands so they stay separated instead of
         stacking into bullseyes. */
      const K = contourBumpsFor(w, h)
      const rnd = contourRng((contourSeed + salt * 0x9E3779B1) >>> 0)
      const m = Math.min(w, h)
      const bx = new Float32Array(K), by = new Float32Array(K)
      const ba = new Float32Array(K), bs = new Float32Array(K)
      const dx = new Float32Array(K), dy = new Float32Array(K)
      /* STRATIFIED placement, not independent uniform draws.

         Uniform sampling clumps: measured over 12 random seeds it left up to 3
         near-empty cells. Jittered grid instead -- the viewport is cut into a
         near-square lattice of at least K cells and each bump is placed at a random
         point inside its own cell. That keeps placement random while making a large
         empty patch geometrically impossible. Cells are ordered by a Fisher-Yates
         shuffle so the bump INDEX carries no positional bias: index drives
         amplitude, radius and drift below, and walking cells in raster order would
         correlate "left side of the screen" with "first sizes drawn".
         The lattice spans the same -0.1..1.1 over-scan as before, so islands are
         still cut by the viewport edges rather than all sitting fully inside. */
      const gx = Math.max(1, Math.round(Math.sqrt(K * (w / Math.max(1, h)))))
      const gy = Math.max(1, Math.ceil(K / gx))
      const cells = []
      for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) cells.push(i + j * gx)
      for (let i = cells.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1))
        const t = cells[i]; cells[i] = cells[j]; cells[j] = t
      }
      const spanX = 1.2 * w, spanY = 1.2 * h
      for (let k = 0; k < K; k++) {
        const cell = cells[k % cells.length]
        const ci = cell % gx
        const cj = Math.floor(cell / gx)
        // Random point inside this cell, in the over-scanned -0.1..1.1 space.
        bx[k] = -0.1 * w + ((ci + rnd()) / gx) * spanX
        by[k] = -0.1 * h + ((cj + rnd()) / gy) * spanY
        // Mixed sign gives peaks AND basins; equal signs would read as one blob.
        ba[k] = (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.9)
        /* Radius: relative to the frame for the shipped look, but never below
           CONTOUR_MIN_BUMPSAMPLES grid samples or the field aliases — see the note on
           that constant. This floor is the fix for the tangled/piled-up lines. */
        bs[k] = Math.max(step * CONTOUR_MIN_BUMPSAMPLES, (0.05 + rnd() * 0.09) * m)
        dx[k] = rnd() * 2 - 1
        dy[k] = rnd() * 2 - 1
      }
      /* Base undulation: three long, low-amplitude sine ridges spanning the whole
         viewport. Reason this exists, from reviewing the first render: a sum of
         gaussians decays to EXACTLY zero between islands, so the field there is
         perfectly flat, no level ever crosses it, and the result had large blank
         patches that exposed the construction. Real terrain has no such voids. The
         ridges are far too gentle to create islands of their own — they just tilt
         the whole sheet enough that contour lines keep running through the gaps,
         which is what turns isolated bullseyes into one continuous landscape. */
      const W2 = new Float32Array(9)
      for (let i = 0; i < 3; i++) {
        W2[i * 3] = (0.35 + rnd() * 0.5) * (Math.PI * 2) / Math.max(1, w)  // x freq
        W2[i * 3 + 1] = (0.35 + rnd() * 0.5) * (Math.PI * 2) / Math.max(1, h) // y freq
        W2[i * 3 + 2] = rnd() * Math.PI * 2                                 // phase
      }
      const hCount = (cols - 1) * rows
      const eCount = hCount + cols * (rows - 1)
      const field = {
        cols, rows, step, K, bx, by, ba, bs, dx, dy, hCount, W2,
        F: new Float32Array(cols * rows),
        previous: new Float32Array(cols * rows),
        hasPrevious: false,
        smooth: new Float32Array(cols * rows),
        // Exact row-block bounds include both rows and the shared right vertex.
        // They reject empty regions without changing retained cells or path order.
        blockCols: Math.ceil((cols - 1) / 16),
        blockMin: new Float32Array(Math.ceil((cols - 1) / 16) * (rows - 1)),
        blockMax: new Float32Array(Math.ceil((cols - 1) / 16) * (rows - 1)),
        boundsReady: false,
        ex: new Float32Array(eCount),
        ey: new Float32Array(eCount),
        es: new Int32Array(eCount).fill(-1),
        n1: new Int32Array(eCount).fill(-1),
        n2: new Int32Array(eCount).fill(-1),
        seen: new Int32Array(eCount).fill(-1),
        touched: new Int32Array(eCount),
        seq: 0,
      }
      return { field, cols, rows }
    }

    /* Score a candidate landscape on the SAME invariant the coverage test asserts,
       but measured on the field rather than on rendered pixels -- no extraction and
       no canvas needed, so a rejected attempt costs one coarse evaluation.

       A cell gets contour lines when the field inside it SPANS level boundaries.
       Counting them is the right question, but "at least one" is NOT enough, and
       that was measured: with a 1-crossing bar, 4 blank cells still slipped through
       and every one of them DID contain drawn vertices -- a level was crossed in
       just a corner of the cell, yielding a few pixels of stroke against a 0.6%-ink
       bar. A grazing crossing is geometrically present and visually absent.
       CONTOUR_MIN_CROSSINGS therefore demands the field sweep several level bands in
       every cell, which is what "this region reads as terrain" actually means. */
    const contourCoverageScore = (cand, w, h) => {
      const f = cand.field
      // Evaluate at phase 0: the accepted layout must be sound as first painted.
      const prev = contourField
      contourField = f
      contourEvaluate(0)
      contourField = prev
      const { cols, rows, F } = f
      const GX = 8, GY = 5
      const span = CONTOUR_SPAN
      /* Judge against the density this viewport will actually DRAW, not the
         shipped constant: a narrow frame extracts fewer levels, so its per-quad
         incidence count is proportionally smaller. Scoring it on CONTOUR_LEVELS
         would demand 2x the ink of a 10-level sheet and push the re-roll loop to
         its cap on every small window. */
      const levelStep = (span * 2) / contourLevelsFor(w, h)
      let worst = Infinity
      let ok = true
      let ink = Infinity
      for (let gy = 0; gy < GY; gy++) {
        for (let gx = 0; gx < GX; gx++) {
          const i0 = Math.floor(gx * (cols - 1) / GX), i1 = Math.ceil((gx + 1) * (cols - 1) / GX)
          const j0 = Math.floor(gy * (rows - 1) / GY), j1 = Math.ceil((gy + 1) * (rows - 1) / GY)
          let mn = Infinity, mx = -Infinity
          /* The ink proxy is accumulated over the QUADS of this region, in the same
             walk that takes its min/max — see CONTOUR_MIN_INK. */
          let regionInk = 0
          for (let j = j0; j <= j1 && j < rows; j++) {
            const row = j * cols
            for (let i = i0; i <= i1 && i < cols; i++) {
              const v = F[row + i]
              if (v < mn) mn = v
              if (v > mx) mx = v
              if (j < j1 && j < rows - 1 && i < i1 && i < cols - 1) {
                const a = v, b = F[row + i + 1]
                const c = F[row + cols + i], d = F[row + cols + i + 1]
                let qmn = a < b ? a : b, qmx = a > b ? a : b
                if (c < qmn) qmn = c; if (c > qmx) qmx = c
                if (d < qmn) qmn = d; if (d > qmx) qmx = d
                if (qmn < -span) qmn = -span
                if (qmx > span) qmx = span
                if (qmx > qmn) regionInk += Math.floor(qmx / levelStep) - Math.ceil(qmn / levelStep) + 1
              }
            }
          }
          // Clamp to the drawn level range: values beyond +/-SPAN produce no lines.
          const lo = Math.max(mn, -span), hi = Math.min(mx, span)
          // How many level boundaries fall inside this cell's clamped range.
          const crossings = hi <= lo ? 0
            : Math.floor(hi / levelStep) - Math.ceil(lo / levelStep) + 1
          if (crossings < worst) worst = crossings
          if (crossings < CONTOUR_MIN_CROSSINGS) ok = false
          if (regionInk < ink) ink = regionInk
          if (regionInk < CONTOUR_MIN_INK) ok = false
        }
      }
      return { ok, worst, ink }
    }

    /* Evaluate the field at `phase`. Bounded scatter: each bump adds itself only
       within 2.6 sigma of its (drifting) centre. This is the measured 1.9x win
       over evaluating every bump at every grid point. */
    const contourEvaluate = (phase) => {
      const f = contourField
      if (f !== null) f.boundsReady = false
      if (f === null) return
      const { cols, rows, step, K, bx, by, ba, bs, dx, dy, F, W2 } = f
      /* Seed the sheet with the base undulation instead of zero, so the gaps
         between islands still have a gradient for the levels to cross. Separable
         evaluation: sin(a+b) is expanded so the y term is computed once per row
         rather than once per cell, which keeps this pass cheap. */
      const BASE = 0.62
      for (let i = 0; i < 3; i++) {
        const fx = W2[i * 3], fy = W2[i * 3 + 1], ph = W2[i * 3 + 2] + phase * 0.11
        const amp = BASE / 3
        for (let j = 0; j < rows; j++) {
          const yb = fy * (j * step) + ph
          const sy = Math.sin(yb), cy2 = Math.cos(yb)
          const row = j * cols
          for (let c2 = 0; c2 < cols; c2++) {
            const xb = fx * (c2 * step)
            // sin(xb + yb) without a per-cell sin() of the sum
            const v = Math.sin(xb) * cy2 + Math.cos(xb) * sy
            if (i === 0) F[row + c2] = amp * v
            else F[row + c2] += amp * v
          }
        }
      }
      for (let k = 0; k < K; k++) {
        const s = bs[k]
        const amp = s * 0.55
        const cx = bx[k] + Math.sin(phase * dx[k] + k * 1.7) * amp
        const cy = by[k] + Math.cos(phase * dy[k] + k * 2.3) * amp
        const a = ba[k]
        const inv = 1 / (2 * s * s)
        const rad = 2.6 * s
        let i0 = Math.floor((cx - rad) / step)
        let i1 = Math.ceil((cx + rad) / step)
        let j0 = Math.floor((cy - rad) / step)
        let j1 = Math.ceil((cy + rad) / step)
        if (i0 < 0) i0 = 0
        if (j0 < 0) j0 = 0
        if (i1 > cols - 1) i1 = cols - 1
        if (j1 > rows - 1) j1 = rows - 1
        for (let j = j0; j <= j1; j++) {
          const ddy = j * step - cy
          const dy2 = ddy * ddy
          const row = j * cols
          for (let i = i0; i <= i1; i++) {
            const ddx = i * step - cx
            const q = (ddx * ddx + dy2) * inv
            if (q < 6.76) {
              let weight = Math.exp(-q)
              if (q > 4.8) {
                const t = (q - 4.8) / (6.76 - 4.8)
                const fade = 1 - t * t * (3 - 2 * t)
                weight *= fade
              }
              F[row + i] += a * weight
            }
          }
        }
      }
      const smooth = f.smooth
      for (let pass = 0; pass < 5; pass++) {
        for (let j = 0; j < rows; j++) {
          const row = j * cols
          for (let i = 0; i < cols; i++) {
            const left = F[row + Math.max(0, i - 1)]
            const center = F[row + i]
            const right = F[row + Math.min(cols - 1, i + 1)]
            smooth[row + i] = (left + 2 * center + right) * 0.25
          }
        }
        for (let j = 0; j < rows; j++) {
          const row = j * cols
          const up = Math.max(0, j - 1) * cols
          const down = Math.min(rows - 1, j + 1) * cols
          for (let i = 0; i < cols; i++) {
            F[row + i] = (smooth[up + i] + 2 * smooth[row + i] + smooth[down + i]) * 0.25
          }
        }
      }
      /* Track the field continuously between animation samples. Marching squares
         can change an entire path at once when a saddle crosses a level; blending
         the sampled field keeps that topology change from appearing as a twitch. */
      if (f.hasPrevious && f.previous !== undefined) {
        for (let i = 0; i < F.length; i++) {
          f.previous[i] = f.previous[i] * 0.65 + F[i] * 0.35
          F[i] = f.previous[i]
        }
      } else if (f.previous !== undefined) {
        f.previous.set(F)
      }
      f.hasPrevious = true
    }

    /* Marching squares for one level, stitched into polylines.
       Adjacency uses EDGE IDS in two Int32Arrays rather than float-position
       matching or a Map: a contour edge has at most two neighbours, adjacent cells
       address the identical edge id, so joins are exact and allocation-free. */
    const contourExtractLevel = (L, out) => {
      const f = contourField
      const { cols, rows, step, F, ex, ey, es, n1, n2, seen, touched, hCount } = f
      const st = ++f.seq
      let tn = 0
      const pt = (id, i0, j0, i1, j1) => {
        if (es[id] === st) return id
        const a = F[j0 * cols + i0]
        const b = F[j1 * cols + i1]
        let t = (L - a) / (b - a)
        if (!(t >= 0)) t = 0
        else if (t > 1) t = 1
        ex[id] = (i0 + (i1 - i0) * t) * step
        ey[id] = (j0 + (j1 - j0) * t) * step
        es[id] = st
        n1[id] = -1
        n2[id] = -1
        touched[tn++] = id
        return id
      }
      const link = (a, b) => {
        if (n1[a] < 0) n1[a] = b
        else if (n2[a] < 0) n2[a] = b
        if (n1[b] < 0) n1[b] = a
        else if (n2[b] < 0) n2[b] = a
      }
      for (let j = 0; j < rows - 1; j++) {
        const row = j * cols
        for (let i = 0; i < cols - 1; i++) {
          if (f.boundsReady && i % 16 === 0) {
            const block = j * f.blockCols + Math.floor(i / 16)
            if (L <= f.blockMin[block] || L > f.blockMax[block]) {
              i = Math.min(i + 16, cols - 1) - 1
              continue
            }
          }
          const p0 = row + i
          const p1 = p0 + 1
          const p3 = p0 + cols
          const p2 = p3 + 1
          const v0 = F[p0], v1 = F[p1], v2 = F[p2], v3 = F[p3]
          let mn = v0, mx = v0
          if (v1 < mn) mn = v1; else if (v1 > mx) mx = v1
          if (v2 < mn) mn = v2; else if (v2 > mx) mx = v2
          if (v3 < mn) mn = v3; else if (v3 > mx) mx = v3
          // Whole cell on one side of the level: nothing crosses it.
          if (L <= mn || L > mx) continue
          const idx = (v0 > L ? 1 : 0) | (v1 > L ? 2 : 0) | (v2 > L ? 4 : 0) | (v3 > L ? 8 : 0)
          const T = () => pt(j * (cols - 1) + i, i, j, i + 1, j)
          const B = () => pt((j + 1) * (cols - 1) + i, i, j + 1, i + 1, j + 1)
          const Le = () => pt(hCount + j * cols + i, i, j, i, j + 1)
          const Ri = () => pt(hCount + j * cols + i + 1, i + 1, j, i + 1, j + 1)
          switch (idx) {
            case 1: case 14: link(T(), Le()); break
            case 2: case 13: link(T(), Ri()); break
            case 3: case 12: link(Le(), Ri()); break
            case 4: case 11: link(Ri(), B()); break
            case 6: case 9: link(T(), B()); break
            case 7: case 8: link(Le(), B()); break
            // Ambiguous saddles use the bilinear asymptotic decider. The sign of
            // a*c-b*d selects whether the diagonal high/low regions are connected;
            // using the cell average alone is wrong when opposite corners differ in
            // magnitude and produces the long V-shaped joins seen in the render.
            case 5: {
              const a = v0 - L, b = v1 - L, c = v2 - L, d = v3 - L
              const saddle = a * c - b * d
              if (saddle > 0) { link(T(), Ri()); link(Le(), B()) }
              else { link(T(), Le()); link(Ri(), B()) }
              break
            }
            case 10: {
              const a = v0 - L, b = v1 - L, c = v2 - L, d = v3 - L
              const saddle = a * c - b * d
              if (saddle < 0) { link(T(), Le()); link(Ri(), B()) }
              else { link(T(), Ri()); link(Le(), B()) }
              break
            }
          }
        }
      }
      const walk = (start) => {
        const path = []
        let cur = start
        let prev = -1
        for (;;) {
          path.push(ex[cur], ey[cur])
          seen[cur] = st
          const a = n1[cur]
          const b = n2[cur]
          let nx = -1
          if (a >= 0 && a !== prev && seen[a] !== st) nx = a
          else if (b >= 0 && b !== prev && seen[b] !== st) nx = b
          if (nx < 0) {
            // Closed loop: step back onto the first point so the ring has no gap.
            if ((a === start || b === start) && path.length > 4) path.push(ex[start], ey[start])
            break
          }
          prev = cur
          cur = nx
        }
        return path
      }
      /* Reject debris before it reaches the draw list. Judged on the path's
         ON-CANVAS geometry, so an off-grid sliver with no visible pixels is
         dropped even when its raw length looks respectable. See the note on
         CONTOUR_MIN_LEN / CONTOUR_MIN_RING_BOX for the measurements behind both
         thresholds. */
      const W = contourGeom !== null ? contourGeom.w : 0
      const H = contourGeom !== null ? contourGeom.h : 0
      const keep = (p) => {
        if (p.length < 8) return false
        // Visible length, plus the bounding box of the part actually on screen.
        let vis = 0
        let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity
        let seenIn = false
        for (let k = 0; k < p.length; k += 2) {
          const x = p[k], y = p[k + 1]
          const inside = x >= 0 && x <= W && y >= 0 && y <= H
          if (inside) {
            seenIn = true
            if (x < minx) minx = x
            if (x > maxx) maxx = x
            if (y < miny) miny = y
            if (y > maxy) maxy = y
          }
          if (k >= 2) {
            const px2 = p[k - 2], py2 = p[k - 1]
            const prevIn = px2 >= 0 && px2 <= W && py2 >= 0 && py2 <= H
            if (inside && prevIn) {
              const dx = x - px2, dy = y - py2
              vis += Math.sqrt(dx * dx + dy * dy)
            }
          }
        }
        if (!seenIn) return false            // entirely off-canvas: pure debris
        if (vis < CONTOUR_KEEP_LEN) return false
        /* A tiny CLOSED ring is an apex bullseye and reads as a dot. Open chains of
           the same extent are left alone: they are the visible corner of a stroke
           that continues off-canvas, and clipping one would punch a hole in a line
           the user can see running to the edge. */
        const gapx = p[0] - p[p.length - 2]
        const gapy = p[1] - p[p.length - 1]
        const closed = (gapx * gapx + gapy * gapy) < 4
        if (closed && (maxx - minx) < CONTOUR_KEEP_RING
          && (maxy - miny) < CONTOUR_KEEP_RING) return false
        return true
      }
      /* TANGENCY NEEDLES. Where a level runs nearly TANGENT to the field, the true
         isoline has a smooth, very high curvature tip. Marching squares interpolates
         linearly on a 10px grid, so it cannot represent that tip: it emits a hairpin
         that goes out and comes straight back, with a BASE (the gap between the
         apex's two neighbours) far narrower than the 1px stroke. Measured on the real
         output, worst case: apex 6.26px out from a base of 0.831px.

         At that width the outbound and return strokes paint the SAME pixels, so the
         pair does not read as a narrow valley — only the protruding whisker shows,
         which is precisely the "irregular sharp angle" in issue #3. Smoothing cannot
         help: the midpoint spline faithfully reproduces a feature that is genuinely
         in the geometry, so it has to be removed here, at the source.

         The whole hairpin is collapsed (see the note on the merge below). Both tests
         are required and were measured over 24 frames (152.6k vertices, 1.18Mpx of
         ink):
           base < 2px   the stroke cannot resolve it (a 1px line is ~1px wide)
           turn > 90    it doubles back rather than merely turning a corner
         That is 0.7 vertices per frame and 0.0037% of total ink -- artifact removal,
         not thinning. Real narrow features are untouched: turns over 90 degrees have
         a median base of 4.03px, well clear of the cutoff, and the whole 8-12px base
         band (29562 vertices) has a p99 turn of only 21.7 degrees. */
      const deneedle = (p) => {
        const n = p.length / 2
        if (n < 4) return p
        /* Scan first and return the ORIGINAL array when there is nothing to do, so
           the overwhelmingly common path allocates nothing at 24fps. */
        let found = false
        for (let k = 1; k < n - 1; k++) {
          const bx = p[(k + 1) * 2] - p[(k - 1) * 2]
          const by = p[(k + 1) * 2 + 1] - p[(k - 1) * 2 + 1]
          if (bx * bx + by * by >= 4) continue          // base >= 2px: keep
          const ax = p[k * 2] - p[(k - 1) * 2]
          const ay = p[k * 2 + 1] - p[(k - 1) * 2 + 1]
          const cx = p[(k + 1) * 2] - p[k * 2]
          const cy = p[(k + 1) * 2 + 1] - p[k * 2 + 1]
          // turn > 90 degrees <=> the two segment vectors point against each other.
          if (ax * cx + ay * cy < 0) { found = true; break }
        }
        if (!found) return p
        const gx = p[0] - p[(n - 1) * 2]
        const gy = p[1] - p[(n - 1) * 2 + 1]
        const closed = (gx * gx + gy * gy) < 4
        /* COLLAPSE THE WHOLE NEEDLE, not just its tip. Dropping the apex alone leaves
           the base itself as a real segment, and that was measured to be worse than
           the disease: a 0.831px stub inherits the reversal as TWO ~78-degree turns
           (10.20 -> 0.83 -> 10.25px). The apex AND its far neighbour are therefore
           both consumed, and the surviving previous vertex is pulled onto the base
           midpoint -- a sub-pixel move (half of at most 2px) that no 1px stroke can
           show, leaving one smooth vertex where the hairpin was.
           Each test uses the SURVIVING previous vertex, so a run of needles collapses
           progressively instead of each test being fooled by a neighbour that is
           itself about to be consumed. */
        const q = [p[0], p[1]]
        let k = 1
        while (k < n - 1) {
          const px = q[q.length - 2], py = q[q.length - 1]
          const bx = p[(k + 1) * 2] - px, by = p[(k + 1) * 2 + 1] - py
          if (bx * bx + by * by < 4) {
            const ax = p[k * 2] - px, ay = p[k * 2 + 1] - py
            const cx = p[(k + 1) * 2] - p[k * 2], cy = p[(k + 1) * 2 + 1] - p[k * 2 + 1]
            if (ax * cx + ay * cy < 0) {
              if (k + 1 < n - 1) {
                q[q.length - 2] = (px + p[(k + 1) * 2]) / 2
                q[q.length - 1] = (py + p[(k + 1) * 2 + 1]) / 2
                k += 2
                continue
              }
              // The far neighbour is the final vertex, which must survive to keep an
              // endpoint (or a ring's closure) intact: consume only the apex.
              k += 1
              continue
            }
          }
          q.push(p[k * 2], p[k * 2 + 1])
          k += 1
        }
        q.push(p[(n - 1) * 2], p[(n - 1) * 2 + 1])
        /* A ring is closed by REPEATING its start vertex, and the merge above may have
           nudged that start. Re-anchor the repeat so the ring stays exactly closed and
           both keep() and the cyclic draw path still classify it as one. */
        if (closed) {
          q[q.length - 2] = q[0]
          q[q.length - 1] = q[1]
        }
        return q
      }
      // Open chains first (they have a free end), then whatever remains is a loop.
      // Doing it in this order stops a ring being entered mid-way and split in two.
      for (let k = 0; k < tn; k++) {
        const id = touched[k]
        if (seen[id] !== st && n2[id] < 0) {
          const p = deneedle(walk(id))
          if (keep(p)) out.push(p)
        }
      }
      for (let k = 0; k < tn; k++) {
        const id = touched[k]
        if (seen[id] !== st) {
          const p = deneedle(walk(id))
          if (keep(p)) out.push(p)
        }
      }
    }

    const contourExtract = (phase, trailPoints, trailNow) => {
      if (contourField === null) return
      contourEvaluate(phase)
      if (trailPoints && trailPoints.length) contourOverlayTrail(contourField, trailPoints, trailNow)
      const f = contourField
      // One O(cells) range pass is shared by all 21 extraction levels. Scratch
      // survives across frames; no resolution, smoothing or density is reduced.
      for (let j = 0; j < f.rows - 1; j++) {
        const row = j * f.cols
        for (let block = 0; block < f.blockCols; block++) {
          const begin = block * 16
          const end = Math.min(begin + 16, f.cols - 1)
          let min = Infinity, max = -Infinity
          for (let i = begin; i <= end; i++) {
            const a = f.F[row + i], b = f.F[row + f.cols + i]
            if (a < min) min = a
            if (a > max) max = a
            if (b < min) min = b
            if (b > max) max = b
          }
          const k = j * f.blockCols + block
          f.blockMin[k] = min
          f.blockMax[k] = max
        }
      }
      f.boundsReady = true
      contourPaths = []
      const span = CONTOUR_SPAN
      /* Level count follows the viewport: the same VIEWPORT-ADAPTIVE DENSITY
         contourBuildCandidate() laid the bumps out with. At or above the 640px
         short side this is exactly the shipped loop, so desktop output is
         unchanged. */
      const levels = contourLevelsFor(contourGeom.w, contourGeom.h)
      const stepL = (span * 2) / levels
      for (let n = 0; n <= levels; n++) {
        contourExtractLevel(-span + n * stepL, contourPaths)
      }
    }

    /* Stroke colour. Values are measured, not guessed: on cream the pure signal
       yellow #fff500 is almost invisible (it is nearly as light as the paper), so
       light mode uses a darkened olive-yellow at higher alpha, while dark mode can
       use the signal yellow itself at low alpha. Both were checked by sampling a
       render: the pattern reads as texture and body text keeps full contrast
       because the sheet sits BEHIND it.

       A canvas stroke cannot be a CSS variable — this is the ONE accent surface the
       palette switch cannot reach declaratively, so the palette is read here and
       the sheet is redrawn when it changes (see the palette MutationObserver).

       Written as 8-DIGIT HEX (#RRGGBBAA) so every accent value in this package is
       expressed the same way. Verified in a real browser rather than assumed:
       canvas normalises '#14d0d045' to exactly the rgba() it would have parsed
       (measured fillStyle 'rgba(20, 208, 208, 0.267)', painted pixel alpha 68/255).

       The cyan alphas are NOT copied from the yellow ones. Equal alpha does not
       mean equal presence: cyan composited at yellow's 0.20 over #101110 measured
       1.332:1 against the yellow's 1.734:1 — a 23% drop, which reads as the
       feature having quietly weakened on switch. Each palette is therefore tuned
       to the same composited contrast rather than the same number, and
       test/palette-contrast.test.js fails if any two drift more than 20% apart:
         谷地黄 dark  #fff50033  (0.20)  1.734:1
         谷地黄 light #beaf006b  (0.42)  1.291:1
         武陵青 dark  #14d0d045  (0.27)  1.755:1  (+1.2%)
         武陵青 light #14d0d07a  (0.48)  1.289:1  (-0.2%)
         重燃赤 dark  #ff3b2e66  (0.40)  1.737:1  (+0.2%)
         重燃赤 light #ff3b2e36  (0.21)  1.297:1  (+0.5%)
         浸蓝   dark  #7d6fff61  (0.38)  1.706:1  (-1.6%)
         浸蓝   light #2831cc26  (0.15)  1.282:1  (-0.7%)
       Both cyan alphas came DOWN from the first version (0.32 / 0.30 at the old
       darker accent): a brighter stroke composites stronger, so holding the same
       on-screen strength means less of it. Light-mode cyan still needs no darkened
       variant the way yellow does, because it is not close to paper-white. Red
       needs the LOWEST alpha of the three in light mode and the HIGHEST in dark:
       the same colour moves much further per unit of alpha against cream than
       against near-black, so a single number would read as a stain on paper or as
       nothing on black. Indigo repeats red's pattern even more sharply — it is the
       dimmest accent of the four (L* 55), so its dark stroke needs the highest
       alpha of any palette (0.38) to reach the same 1.7:1, while on cream the
       DEEP step carries it at 0.15 instead (the pale accent at any alpha only got
       to 1.20). The tags below are what the test greps for, so renaming them
       breaks the check loudly instead of silently.

       Kept as a lookup keyed by palette id rather than a ternary chain: with four
       palettes a chain silently answers for a name it has never heard of, which is
       exactly the bug this file already paid for once. */
    const CONTOUR_STROKE = {
      // EDGE_STROKE_DARK_YELLOW: #fff50033
      // EDGE_STROKE_DARK_CYAN: #14d0d045
      // EDGE_STROKE_DARK_EMBER: #ff3b2e66
      // EDGE_STROKE_DARK_ABYSS: #7d6fff61
      // EDGE_STROKE_DARK_FOUNDATION: #4b93ff55
      dark: { valley: '#fff50033', wuling: '#14d0d045', ember: '#ff3b2e66', abyss: '#7d6fff61', foundation: '#4b93ff55' },
      // EDGE_STROKE_LIGHT_YELLOW: #beaf006b
      // EDGE_STROKE_LIGHT_CYAN: #14d0d07a
      // EDGE_STROKE_LIGHT_EMBER: #ff3b2e36
      // EDGE_STROKE_LIGHT_ABYSS: #2831cc26
      // EDGE_STROKE_LIGHT_FOUNDATION: #1b3fb022
      light: { valley: '#beaf006b', wuling: '#14d0d07a', ember: '#ff3b2e36', abyss: '#2831cc26', foundation: '#1b3fb022' },
    }
    const contourStroke = () => {
      const table = CONTOUR_STROKE[isDarkScheme() ? 'dark' : 'light']
      return table[activePalette()] || table.valley
    }

    const contourDrawLines = () => {
      if (contourLineCv === null || contourGeom === null) return
      const ctx = contourLineCv.getContext('2d')
      if (!ctx) return
      const { w, h } = contourGeom
      /* Geometry stays in CSS px; scale the context to the backing store that
         contourSizeTo sized at (capped) devicePixelRatio, so strokes rasterise
         at device resolution instead of being upsampled into blur on HiDPI
         screens. Derived from the canvas itself, and skipped entirely at a 1x
         store or when the context has no setTransform (the spliced-in test
         harnesses), so a 1x render is byte-identical to before. */
      const scale = (w > 0 && typeof contourLineCv.width === 'number' && contourLineCv.width > 0 && contourLineCv.width !== w)
        ? contourLineCv.width / w : 1
      if (scale !== 1 && typeof ctx.setTransform === 'function') ctx.setTransform(scale, 0, 0, scale, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.strokeStyle = contourStroke()
      ctx.lineWidth = 1
      ctx.lineJoin = 'round'
      /* Marching squares emits one vertex per grid-cell edge. Three Chaikin passes
         cut local corners before the clamped cubic B-spline rounds broad bends.
         This reduces angularity without changing the field or adding another
         extraction pass. Open endpoints remain fixed; closed rings wrap cyclically.

         PASS COUNT IS SIZE-ADAPTIVE: see CONTOUR_SMOOTH_FULL. Every ordinary window
         keeps three passes; a bigger sheet drops to two and then one. */
      const smoothPath = (source) => {
        const count = source.length / 2
        if (count < 3) return source
        const closed = (source[0] - source[source.length - 2]) ** 2
          + (source[1] - source[source.length - 1]) ** 2 < 4
        /* Flat scratch throughout: the previous shape built one [x, y] array per
           point PER PASS — ~14 small arrays per source vertex, ~65k per sheet at
           1440x900 — which is pure GC inside the animation frame on both painters. */
        let points = closed ? source.slice(0, source.length - 2) : source.slice()
        const passes = count <= CONTOUR_SMOOTH_FULL ? 3 : (count <= CONTOUR_SMOOTH_LIMIT ? 2 : 1)
        for (let pass = 0; pass < passes; pass++) {
          const n = points.length / 2
          const limit = closed ? n : n - 1
          const next = new Array(n * 4)
          let w2 = 0
          if (!closed) { next[w2++] = points[0]; next[w2++] = points[1] }
          for (let k = 0; k < limit; k++) {
            const a = k * 2
            const b = ((k + 1) % n) * 2
            const ax = points[a], ay = points[a + 1]
            const bx = points[b], by = points[b + 1]
            next[w2++] = ax * 0.75 + bx * 0.25
            next[w2++] = ay * 0.75 + by * 0.25
            next[w2++] = ax * 0.25 + bx * 0.75
            next[w2++] = ay * 0.25 + by * 0.75
          }
          if (!closed) { next[w2++] = points[points.length - 2]; next[w2++] = points[points.length - 1] }
          points = w2 === next.length ? next : next.slice(0, w2)
        }
        if (!closed) return points
        // Re-anchor the repeated start vertex so the ring stays exactly closed.
        const out = points.slice()
        out.push(out[0], out[1])
        return out
      }
      /* Chaikin removes local grid noise. A constrained Catmull-Rom cubic then
         gives each join one shared tangent. The handle cap prevents overshoot at
         narrow saddles while the larger tangent factor removes long rounded-polygon
         bends that remain visible with midpoint quadratics. */
      const drawSmoothPath = (source) => {
        const count = source.length / 2
        if (count < 3) {
          ctx.moveTo(source[0], source[1])
          for (let k = 2; k < source.length; k += 2) ctx.lineTo(source[k], source[k + 1])
          return
        }
        const closed = (source[0] - source[source.length - 2]) ** 2
          + (source[1] - source[source.length - 1]) ** 2 < 4
        const limit = closed ? count - 1 : count
        const at = (index) => {
          const k = closed
            ? (index + limit) % limit
            : Math.max(0, Math.min(limit - 1, index))
          return k * 2
        }
        /* Tangents from scalars, with squared lengths wherever the comparison allows
           it. The previous shape allocated eight [x, y] arrays and ran up to six
           Math.hypot per SEGMENT — tens of thousands of segments per frame, on both
           the WebGL painter and the canvas fallback. Math.sqrt replaces hypot because
           every argument here is a pixel delta, far from hypot's overflow range. */
        const tangentAt = (index, out) => {
          const i = at(index)
          const p = at(index - 1)
          const n = at(index + 1)
          const cx = source[i], cy = source[i + 1]
          const inX = cx - source[p], inY = cy - source[p + 1]
          const outX = source[n] - cx, outY = source[n + 1] - cy
          let tx, ty, cap
          if (!closed && index === 0) {
            tx = outX * 0.4
            ty = outY * 0.4
            cap = Math.sqrt(outX * outX + outY * outY) * 0.55
          } else if (!closed && index === limit - 1) {
            tx = inX * 0.4
            ty = inY * 0.4
            cap = Math.sqrt(inX * inX + inY * inY) * 0.55
          } else {
            tx = (source[n] - source[p]) * 0.32
            ty = (source[n + 1] - source[p + 1]) * 0.32
            cap = Math.sqrt(Math.min(inX * inX + inY * inY, outX * outX + outY * outY)) * 0.62
          }
          const len2 = tx * tx + ty * ty
          if (len2 > cap * cap && len2 > 0) {
            const s = cap / Math.sqrt(len2)
            tx *= s
            ty *= s
          }
          out[0] = tx
          out[1] = ty
        }
        ctx.moveTo(source[0], source[1])
        const segments = closed ? limit : limit - 1
        const t0 = [0, 0]
        const t1 = [0, 0]
        for (let k = 0; k < segments; k++) {
          const s = at(k)
          const e = at(k + 1)
          tangentAt(k, t0)
          tangentAt(k + 1, t1)
          ctx.bezierCurveTo(
            source[s] + t0[0], source[s + 1] + t0[1],
            source[e] - t1[0], source[e + 1] - t1[1],
            source[e], source[e + 1],
          )
        }
        /* Mark a ring as a RING. The cyclic tangents above already make the seam C1
           and the final span already lands exactly on the start point, so this adds
           no geometry — but without it the canvas treats the path as open and butts
           two caps together at the seam instead of joining them, which is defect (2)
           of issue #3. contour-cusps.test.js guards this. */
        if (closed) ctx.closePath()
      }
      const isRing = (p) => {
        const n = p.length - 2
        return n >= 2 && (p[0] - p[n]) ** 2 + (p[1] - p[n + 1]) ** 2 < 4
      }
      /* ONE STROKE, RINGS FIRST — and the ORDER matters for the canvas fallback, not
         for looks. `closePath()` on a real 2D context finalises the current subpath by
         splicing it into the path accumulated so far, so its cost grows with
         everything already in that path (measured on the canvas fallback: 18 calls per
         sheet averaging 0.278 ms, max 1.2 ms, ~16% of the frame). Drawing the rings
         while the path still holds only other rings bounds every splice to ring
         geometry. Output is unchanged either way: canvas stroke coverage is a union,
         and the WebGL painter blends with MAX (commutative), so subpath order cannot
         affect the result. Stroking each path separately would also fix the cost but
         double-composites overlapping strokes and visibly darkens every crossing —
         the very "piled-up lines" look this avoids. */
      ctx.beginPath()
      for (let i = 0; i < contourPaths.length; i++) {
        const p = contourPaths[i]
        if (isRing(p)) drawSmoothPath(smoothPath(p))
      }
      for (let i = 0; i < contourPaths.length; i++) {
        const p = contourPaths[i]
        if (!isRing(p)) drawSmoothPath(smoothPath(p))
      }
      ctx.stroke()
    }

    /* Optional worker backend. One in-flight frame and one latest pending frame. */
    const CONTOUR_RENDERER_KEY = 'dsh-theme-endfield-contour-renderer'
    const readContourRenderer = () => prefsGet(CONTOUR_RENDERER_KEY) === 'worker-webgl' ? 'worker-webgl' : 'canvas'
    let contourWorker = null, contourWorkerFailed = false, contourBackendChoice = 'canvas'
    const contourDisposeWorker = () => {
      const state = contourWorker
      contourWorker = null
      if (!state) return
      clearTimeout(state.timer)
      state.worker.terminate()
      URL.revokeObjectURL(state.url)
      state.pending = null
    }
    const contourWorkerFail = (state, reason) => {
      if (contourWorker !== state) return
      contourWorkerFailed = true
      contourTeardown()
      syncContour()
      if (contourWrap) contourWrap.setAttribute('data-endfield-renderer-reason', reason)
    }
    const contourFlushWorker = () => {
      const state = contourWorker
      if (!state || !state.ready || state.busy || !state.pending || document.hidden) return
      const frame = state.pending
      state.pending = null; state.busy = true
      state.seq += 1
      state.timer = setTimeout(() => contourWorkerFail(state, 'worker render timeout'), 2000)
      try { state.worker.postMessage({...frame, type:'frame', seq:state.seq}) }
      catch (error) { contourWorkerFail(state, 'worker frame submission failed') }
    }
    const contourStartWorker = (canvas) => {
      if (readContourRenderer() !== 'worker-webgl' || contourWorkerFailed) return
      if (typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function'
        || typeof canvas.transferControlToOffscreen !== 'function') {
        contourWorkerFailed = true
        return
      }
      let url = null, worker = null
      try {
        url = URL.createObjectURL(new Blob([CONTOUR_WORKER_SOURCE], {type:'text/javascript'}))
        worker = new Worker(url)
        const state = {worker,url,ready:false,busy:false,pending:null,seq:0,timer:null}
        contourWorker = state
        state.timer = setTimeout(() => contourWorkerFail(state, 'worker initialization timeout'), 8000)
        worker.onmessage = ({data}) => {
          if (contourWorker !== state) return
          if (data.type === 'ready') {
            try {
              const offscreen = canvas.transferControlToOffscreen()
              worker.postMessage({type:'init',canvas:offscreen,seed:contourSeed},[offscreen])
            } catch(error) { contourWorkerFail(state,'canvas transfer failed') }
          } else if (data.type === 'initialized') {
            clearTimeout(state.timer); state.ready = true
            if (contourWrap) contourWrap.setAttribute('data-endfield-renderer',data.rasterizer)
            contourFlushWorker()
          } else if (data.type === 'painted') {
            if (!state.busy || data.seq !== state.seq) return
            clearTimeout(state.timer);state.busy = false
            contourFlushWorker()
          } else if (data.type === 'error') contourWorkerFail(state,data.message || 'worker failed')
        }
        worker.addEventListener('error', () => contourWorkerFail(state,'worker error'))
        worker.addEventListener('messageerror', () => contourWorkerFail(state,'worker message error'))
      } catch(error) {
        if(worker)worker.terminate()
        if(url)URL.revokeObjectURL(url)
        contourWorker = null;contourWorkerFailed = true
      }
    }
    const contourRefresh = (geometry) => {
      if (contourWorker !== null) {
        if (!contourGeom || document.hidden) return
        const ratio = contourWorkerDprFor(contourGeom.w, contourGeom.h,
          Math.min(2, Math.max(.1, window.devicePixelRatio || 1)))
        const pending = contourWorker.pending
        contourWorker.pending = {w:contourGeom.w,h:contourGeom.h,dpr:ratio,phase:contourPhase,
          color:contourStroke(),geometry:geometry || !!(pending && pending.geometry)}
        contourFlushWorker()
      } else {
        /* The main-thread painter runs the SAME entry point the animation frame
           uses, so the mouse trail is sampled and folded into the field here too;
           calling contourExtract directly would bypass the trail entirely. */
        if (geometry) contourExtractFrame(contourPhase)
        contourDrawLines()
      }
    }

    /* The app frame: the only ancestor that is both position:relative and free of a
       stacking context, so an inset:0 child paints above the frame's own background
       and below every positioned descendant.

       It is located via its CENTRE COLUMN child, not by matching '_frame' directly.
       Verified against the installed bundles: '_frame' as a CSS-module suffix is
       used by three different components (the layout frame, two user-question
       components), so a [class*='_frame'] match is ambiguous and could attach the
       layer to a question card. '_centerCol' and '_sidebarCol' are each unique to
       the layout frame, so the frame is identified as their parent. Matching on the
       module SUFFIX rather than the current hash keeps this working across an app
       rebuild that rehashes the module.

       WHY AN ANCESTOR WALK AND NOT `col.parentElement`. DSH 0.14's shell puts an
       anonymous wrapper between the frame and each column, and that wrapper is
       `display: contents`. A contents box generates no layout box, so its own
       getBoundingClientRect() is 0x0 for its whole life — the old
       parentElement-then-measure lookup therefore measured the WRAPPER, failed the
       size test, and returned null while the real frame sat one level further up.
       Because the rejection is a plain `return null`, nothing threw and nothing
       logged: the switch stayed on, no layer existed, the console was clean, and
       the only visible symptom was a background that never appeared (issue #45).

       So: walk up to the first ancestor that actually has a box and is not
       `display: contents`, and let a POSITIONED one win, because the layer is
       position:absolute/inset:0 and needs that ancestor as its containing block.
       The first sized-but-static ancestor is kept as a fallback only, so shells
       that positioned the frame itself (0.1.x / 0.2.x) behave exactly as before.
       The walk is bounded and stops below body: mounting the sheet on the body
       would cover the window instead of one column layout. */
    const findAppFrame = () => {
      if (typeof document === 'undefined') return null
      const col = document.querySelector('[class$="_centerCol"], [class*="_centerCol "]')
      if (col === null) return null
      const canMeasureStyle = typeof getComputedStyle === 'function'
      let node = col.parentElement
      let sized = null
      for (let depth = 0; depth < 6 && node !== null && node !== document.body; depth++) {
        const r = node.getBoundingClientRect()
        const cs = canMeasureStyle ? getComputedStyle(node) : null
        if (r.width > 0 && r.height > 0 && (cs === null || cs.display !== 'contents')) {
          // No getComputedStyle (bare test DOM) == the pre-0.14 contract: first sized parent wins.
          if (cs === null || cs.position !== 'static') return node
          if (sized === null) sized = node
        }
        node = node.parentElement
      }
      return sized
    }

    // DOM sampling stays outside the extraction kernel, which remains usable
    // by headless geometry tests and future renderers with explicit trail input.
    const contourExtractFrame = (phase) => {
      if (!contourTrailListening) { contourExtract(phase); return }
      const now = (typeof performance !== 'undefined' && typeof performance.now === 'function')
        ? performance.now() : Date.now()
      if (contourTrailPointer !== null && contourHost !== null) {
        const point = contourTrailPointer
        contourTrailPointer = null
        const rect = contourHost.getBoundingClientRect()
        const x = point.x - rect.left, y = point.y - rect.top
        if (x >= 0 && y >= 0 && x <= rect.width && y <= rect.height) {
          contourTrail.push(x, y, point.t, point.receivedAt)
        }
      }
      const points = contourTrail.view(now)
      contourExtract(phase, points, now)
      contourTrailPainted = points.length > 0
    }

    const onContourPointerMove = (event) => {
      if (event.pointerType !== 'mouse' || event.isPrimary === false || !contourTrailListening) return
      contourTrailPointer = { x: event.clientX, y: event.clientY, t: event.timeStamp,
        receivedAt: (typeof performance !== 'undefined' && typeof performance.now === 'function')
          ? performance.now() : Date.now() }
    }
    const onContourPointerLeave = () => { contourTrailPointer = null }
    const contourResetTrail = (redraw) => {
      const painted = contourTrailPainted
      contourTrail.clear()
      contourTrailPointer = null
      contourTrailPainted = false
      if (redraw && painted && contourWrap !== null && contourField !== null) {
        contourExtractFrame(contourPhase)
        contourDrawLines()
      }
    }
    const contourSyncTrail = (active) => {
      if (active === contourTrailListening) return
      contourTrailListening = active
      if (contourHost !== null && typeof contourHost.addEventListener === 'function') {
        if (active) {
          contourHost.addEventListener('pointermove', onContourPointerMove, { passive: true, capture: true })
          contourHost.addEventListener('pointerleave', onContourPointerLeave, { passive: true })
        } else {
          contourHost.removeEventListener('pointermove', onContourPointerMove, true)
          contourHost.removeEventListener('pointerleave', onContourPointerLeave)
        }
      }
      if (!active) contourResetTrail(true)
    }
    const onContourEnvironmentChange = () => {
      contourResetTrail(true)
      contourSwitchSig = ''
      contourApplySwitches()
    }
    /* A DPR-only change re-rasterizes at the new ratio; a change landing during a
       scroll pause is remembered and applied by the resume path, exactly like a
       ResizeObserver callback. */
    const onContourResolutionChange = () => {
      if (contourHost === null) return
      if (contourScrollPaused) { contourResizePending = true; return }
      if (contourSizeTo(contourHost)) contourRefresh(true)
    }
    const contourSizeTo = (host) => {
      const r = host.getBoundingClientRect()
      const w = Math.max(1, Math.round(r.width))
      const h = Math.max(1, Math.round(r.height))
      /* Backing store at device resolution (capped at 2): the sheet is 1px
         strokes, and a 1x store on a HiDPI screen upsamples them into blur.
         Capped because an uncapped 4K-plus-retina store is a lot of canvas for
         a background texture. contourDrawLines reads the scale back off the
         canvas dimensions, so nothing else has to know about it. */
      const ratio = (typeof window !== 'undefined'
        && typeof window.devicePixelRatio === 'number'
        && window.devicePixelRatio > 0) ? window.devicePixelRatio : 1
      const dpr = Math.min(2, ratio)
      if (contourWorker !== null) {
        const changed = contourGeom === null || contourGeom.w !== w || contourGeom.h !== h || contourGeom.dpr !== dpr
        contourGeom = {w,h,dpr}
        if (contourLineCv) { contourLineCv.style.width = w + 'px'; contourLineCv.style.height = h + 'px' }
        return changed
      }
      const bw = Math.max(1, Math.round(w * dpr))
      const bh = Math.max(1, Math.round(h * dpr))
      if (contourGeom !== null && contourGeom.w === w && contourGeom.h === h
        && (contourLineCv === null || (contourLineCv.width === bw && contourLineCv.height === bh))) return false
      contourResetTrail(false)
      contourBuild(w, h)
      if (contourLineCv !== null) {
        contourLineCv.width = bw
        contourLineCv.height = bh
        contourLineCv.style.width = w + 'px'
        contourLineCv.style.height = h + 'px'
      }
      return true
    }

    /* One chain per run. The refresh inside the frame can reenter this loop from
       the worker-failure path (contourWorkerFail -> contourTeardown -> syncContour
       -> contourStartLoop) and queue the next frame while this callback is still
       executing; the stamp lets the tail notice that and keep its hands off,
       instead of stranding a second chain that no later teardown can cancel. */
    let contourLoopGen = 0
    const contourFrame = () => {
      const gen = contourLoopGen
      if (contourWrap === null) {
        contourRaf = null
        return
      }
      // Stop the loop entirely when animation is off: an "off" switch must cost
      // nothing, not merely skip work inside a still-running rAF.
      if (!contourWantsAnim()) {
        contourRaf = null
        contourApplySwitches()
        return
      }
      const now = (typeof performance !== 'undefined' && typeof performance.now === 'function')
        ? performance.now() : Date.now()
      /* Field pass, throttled: this is the expensive part (~4.4 ms measured for the
         field alone). The interval also respects the measured cost of the last
         refresh, which only binds on the synchronous painter — see CONTOUR_DUTY. */
      const fps = contourFieldFps()
      const interval = Math.max(1000 / fps, contourLastCost > 0 ? contourLastCost / CONTOUR_DUTY : 0)
      if (contourLastField < 0 || now - contourLastField >= interval) {
        /* Always advance by ONE NOMINAL FRAME. A delayed rAF must not catch up by
           applying its whole wall-clock gap: that makes the extracted contour jump
           and creates a visible twitch. The animation resumes smoothly instead of
           teleporting after a scroll, resize or busy main-thread interval — and with
           the duty cycle above, "resumes smoothly" is the slow path too, rather than
           a stall followed by a jump. */
        contourLastField = now
        contourPhase += CONTOUR_PHASE_STEP * readContourSpeed() // speed changes drift, not refresh rate
        contourRefresh(true)
        contourLastCost = ((typeof performance !== 'undefined' && typeof performance.now === 'function')
          ? performance.now() : Date.now()) - now
      }
      if (gen !== contourLoopGen) return
      contourRaf = (typeof requestAnimationFrame === 'function') ? requestAnimationFrame(contourFrame) : null
    }

    const contourStartLoop = () => {
      if (contourRaf !== null) return
      if (typeof requestAnimationFrame !== 'function') return
      if (!contourWantsAnim()) return
      contourLastField = -1
      contourLoopGen += 1
      contourRaf = requestAnimationFrame(contourFrame)
    }
    const contourStopLoop = () => {
      contourLoopGen += 1
      if (contourRaf !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(contourRaf)
      contourRaf = null
      contourSyncTrail(false)
    }

    const contourTeardown = () => {
      contourResetTrail(false)
      contourStopLoop()
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', onContourEnvironmentChange)
      }
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('blur', onContourEnvironmentChange)
      }
      if (contourMotionQuery !== null && typeof contourMotionQuery.removeEventListener === 'function') {
        contourMotionQuery.removeEventListener('change', onContourEnvironmentChange)
      }
      contourMotionQuery = null
      if (contourResolutionQuery !== null && typeof contourResolutionQuery.removeEventListener === 'function') {
        contourResolutionQuery.removeEventListener('change', onContourResolutionChange)
      }
      contourResolutionQuery = null
      contourDisposeWorker()
      if (contourRo !== null) {
        contourRo.disconnect()
        contourRo = null
      }
      if (contourWrap !== null && contourWrap.parentNode) contourWrap.parentNode.removeChild(contourWrap)
      contourWrap = null
      contourLineCv = null
      contourHost = null
      contourPaths = []
      contourField = null
      contourGeom = null
      /* Restart the morph clock too. The accept-or-reroll validator evaluates every
         candidate at phase 0, which seeds the field's temporal blend (previous=F0);
         if the sheet remounted later with phase far ahead, the first live frame
         would blend 65% of that phase-0 snapshot into the current field and the
         landscape would visibly snap backwards before resuming. A fresh mount at
         phase 0 has no such transient — which is exactly what this restores. */
      contourPhase = 0
      /* A scroll pause engaged when the layer died must not outlive it: a remount
         would come up gated by contourWantsAnim's paused check with no scrollend
         ever coming to lift it (the scrolled element may itself be gone), so the
         sheet would render but never morph until the user scrolled again. The
         pending timer goes with the flags. */
      if (contourScrollTimer !== null && typeof clearTimeout === 'function') clearTimeout(contourScrollTimer)
      contourScrollTimer = null
      contourScrollPaused = false
      contourResizePending = false
      // Nothing is drawn any more, so the next mount must re-apply the switch rather
      // than trust a signature describing a canvas that no longer exists.
      contourSwitchSig = ''
    }

    /* Reconcile the animation switch against what is currently on screen.
       Separated from mounting because the two have very different costs and very
       different triggers: mounting needs layout reads, while this only needs to run
       when the switch actually changed. The last applied state is cached so the
       common case (called from a subtree MutationObserver, i.e. on every streaming
       token) is a single string compare. */
    const contourApplySwitches = () => {
      const anim = contourWantsAnim()
      const trail = anim && contourHost !== null && isContourTrailOn()
      const sig = (anim ? 'a' : '-') + (trail ? 't' : '-')
      if (sig === contourSwitchSig) return
      contourSwitchSig = sig
      contourSyncTrail(trail)
      // Animation just switched off: redraw once from the current phase so the
      // static sheet is a complete picture rather than a half-updated frame.
      if (!anim && contourWrap !== null && contourGeom !== null) contourRefresh(false)
      if (anim) contourStartLoop()
      else contourStopLoop()
    }

    /** Build/refresh/remove the layer to match the switches and the current page. */
    const syncContour = () => {
      const choice = readContourRenderer()
      if (choice !== contourBackendChoice) {
        contourTeardown()
        contourWorkerFailed = false
        contourBackendChoice = choice
      }
      const on = isEnabled() && isContourOn()
      if (!on) {
        if (contourWrap !== null) contourTeardown()
        contourSwitchSig = ''
        return
      }
      /* Fast path for the ALREADY-MOUNTED case. This runs from a subtree
         MutationObserver, so the common case must not touch layout: skipping
         findAppFrame() here is what avoids forcing a synchronous reflow on every
         mutation. Note it skips only the mount work — the switch reconciliation
         below still runs, because that is how a settings toggle takes effect while
         the layer is already on screen. */
      const attached = contourWrap !== null && contourHost !== null
        && contourWrap.parentNode === contourHost && contourHost.isConnected
      if (!attached) {
        const host = findAppFrame()
        if (host === null) {
          // The frame is not on screen yet (very early boot): a later mutation will
          // bring us back here rather than the layer never mounting.
          if (contourWrap !== null) contourTeardown()
          contourSwitchSig = ''
          /* ...but "not yet" and "never" call for different fixes, and from here
             they are indistinguishable without saying so. Only warn once a column
             exists: that means the shell HAS rendered, so a missing frame is a
             locator break rather than boot timing — which is exactly the state
             issue #45 shipped in, with a clean console. */
          if (!contourFrameWarned && document.querySelector('[class$="_centerCol"], [class*="_centerCol "]') !== null) {
            contourFrameWarned = true
            try {
              console.warn('[dsh-theme-endfield:contour] the layout column is on screen but no ancestor with a layout box could be used as the app frame; the contour layer stays unmounted. The DSH shell probably changed its wrapper structure — the layer needs an ancestor that renders a box (not display:contents) and is position:relative.')
            } catch (e) { /* logging is never load-bearing */ }
          }
          return
        }
        if (contourWrap !== null && contourHost !== host) contourTeardown()
        if (contourWrap === null) {
          const wrap = document.createElement('div')
          wrap.setAttribute('data-endfield-contour', '')
          wrap.setAttribute('aria-hidden', 'true')
          const line = document.createElement('canvas')
          line.setAttribute('data-endfield-contour-lines', '')
          wrap.appendChild(line)
          contourLineCv = line
          // First child: keeps the layer at the bottom of the frame's paint order.
          if (host.firstChild) host.insertBefore(wrap, host.firstChild)
          else host.appendChild(wrap)
          contourWrap = wrap
          contourHost = host
          document.addEventListener('visibilitychange', onContourEnvironmentChange)
          if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
            window.addEventListener('blur', onContourEnvironmentChange)
          }
          if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
            contourMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
            if (typeof contourMotionQuery.addEventListener === 'function') {
              contourMotionQuery.addEventListener('change', onContourEnvironmentChange)
            }
            contourResolutionQuery = window.matchMedia('(resolution)')
            if (typeof contourResolutionQuery.addEventListener === 'function') {
              contourResolutionQuery.addEventListener('change', onContourResolutionChange)
            }
          }
          contourStartWorker(line)
          wrap.setAttribute('data-endfield-renderer', contourWorker ? 'starting' : 'main-canvas2d')
          if (contourWorkerFailed) wrap.setAttribute('data-endfield-renderer-reason', 'worker unavailable; main Canvas2D fallback')
          contourSizeTo(host)
          contourRefresh(true)
          // A fresh mount has drawn nothing switch-specific yet, so force the
          // reconciliation below to run rather than trusting a stale signature.
          contourSwitchSig = ''
          if (typeof ResizeObserver !== 'undefined') {
            contourRo = new ResizeObserver(() => {
              if (contourHost === null) return
              if (contourScrollPaused) {
                contourResizePending = true
                return
              }
              if (contourSizeTo(contourHost)) {
                contourRefresh(true)
              }
            })
            contourRo.observe(host)
          }
        }
      }
      contourApplySwitches()
    }

    /* Colour scheme changes are a token flip on <body>, not a resize, so the
       stroke colour has to be re-derived when the attribute changes.
       The palette is a CLASS on the same element and has exactly the same
       consequence for the canvas, so one observer watches both: 'class' is added to
       the filter rather than building a second observer. This is also what makes a
       palette change in ANOTHER tab (or a browser restoring the class) repaint the
       sheet, not just a click in this tab's settings panel. */
    let contourSchemeObserver = null
    /* Deferred install for the same early-boot reason as the page observer above:
       body may not exist at apply() time, and a missed install here would leave a
       later-mounted sheet stuck on its first colour across a scheme flip. */
    const installContourSchemeObserver = () => {
      if (contourSchemeObserver !== null) return
      if (typeof MutationObserver === 'undefined' || typeof document === 'undefined' || document.body === null) return
      contourSchemeObserver = new MutationObserver(() => {
        if (contourWrap === null) return
        contourRefresh(false)
      })
      contourSchemeObserver.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'class'] })
    }
    const contourSchemeObserverLate = () => {
      installContourSchemeObserver()
      // Catch up: the scheme may have settled while the observer was absent.
      if (contourSchemeObserver !== null && contourWrap !== null) contourRefresh(false)
    }
    if (typeof document !== 'undefined' && document.body !== null) installContourSchemeObserver()
    else if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', contourSchemeObserverLate, { once: true })
    }
    // Let the page observer declared above re-attach the layer as the app renders.
    contourSyncHook = syncContour
    /* BEGIN GENERATED CONTOUR WORKER */
    const CONTOUR_WORKER_SOURCE = "/* Dedicated contour worker. Kernel is extracted from client.js by the build script.\n * MIT; original terrain Copyright (c) 2026 ymh0000123. */\nconst CONTOUR_STEP = 6, CONTOUR_LEVELS = 20, CONTOUR_SPAN = 1.45\nconst CONTOUR_MIN_LEN = 40, CONTOUR_MIN_RING_BOX = 21\nconst CONTOUR_KEEP_LEN = CONTOUR_MIN_LEN * 1.35, CONTOUR_KEEP_RING = CONTOUR_MIN_RING_BOX * 1.5\nconst CONTOUR_MIN_CROSSINGS = 3\n/* The kernel's own constants. The build script extracts FUNCTIONS only, so anything\n   contourBuild / contourBuildCandidate / contourDrawLines close over has to be mirrored\n   here by hand: the grid cap and the bump-radius floor, plus the Chaikin pass budget\n   `smoothPath` reads. A missing name is a ReferenceError inside the worker. */\nconst CONTOUR_MAX_CELLS = 60000, CONTOUR_MIN_BUMPSAMPLES = 4\nconst CONTOUR_SMOOTH_FULL = 8000, CONTOUR_SMOOTH_LIMIT = 20000\nconst CONTOUR_MIN_INK = 80\n/* Viewport-adaptive density (see src/client/20-contour.js): contourBuildCandidate,\n   contourCoverageScore and contourExtract all call these, so the mirrored names\n   have to come across or the worker throws at its first frame. The expressions are\n   identical to the kernel's. */\nconst CONTOUR_DENSITY_ANCHOR = 640\nconst contourMinSide = (w, h) => {\n  return Math.min(w, h)\n}\nconst contourDensityT = (w, h) => {\n  return Math.max(0, Math.min(1,\n    (contourMinSide(w, h) - 320) / (CONTOUR_DENSITY_ANCHOR - 320)))\n}\nconst contourLevelsFor = (w, h) => {\n  const t = contourDensityT(w, h)\n  return Math.max(6, Math.round(10 + t * (CONTOUR_LEVELS - 10)))\n}\nconst contourBumpsFor = (w, h) => {\n  const t = contourDensityT(w, h)\n  return Math.max(6, Math.round(10 + t * (22 - 10)))\n}\nlet contourSeed = 1, contourField = null, contourGeom = null, contourPaths = []\nlet contourLineCv = null, canvas = null, painter = null, stroke = 'rgba(0,0,0,0)', rasterizer = null\nconst contourStroke = () => stroke\nconst contourRng = (seed) => {\n      let a = seed >>> 0\n      return () => {\n        a = (a + 0x6D2B79F5) >>> 0\n        let t = Math.imul(a ^ (a >>> 15), 1 | a)\n        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t\n        return ((t ^ (t >>> 14)) >>> 0) / 4294967296\n      }\n    }\nconst contourStepFor = (w, h) => {\n      let step = CONTOUR_STEP\n      const cells = (s) => (Math.ceil(w / s) + 1) * (Math.ceil(h / s) + 1)\n      while (step < 40 && cells(step) > CONTOUR_MAX_CELLS) step += 1\n      return step\n    }\nconst contourOverlayTrail = (field, points, now) => {\n      const { cols, rows, step, F } = field\n      // A smooth Gaussian is added AFTER the ambient smoothing/EMA. It never\n      // enters previous, so it responds immediately and leaves no temporal ghost.\n      // 28 CSS px approximates the original 26 px kernel after spatial smoothing.\n      const sigma = 28, radius = sigma * Math.sqrt(2 * 6.76)\n      const inv = 1 / (2 * sigma * sigma)\n      for (let rank = 0; rank < points.length; rank++) {\n        const point = points[points.length - 1 - rank]\n        const age = now - point.t\n        if (age < 0 || age > 2700) continue\n        const quota = rank === 0 ? .9 : .6 * .2 * Math.pow(.8, rank - 1)\n        const amplitude = quota * Math.exp(-age / 900)\n        const i0 = Math.max(0, Math.floor((point.x - radius) / step))\n        const i1 = Math.min(cols - 1, Math.ceil((point.x + radius) / step))\n        const j0 = Math.max(0, Math.floor((point.y - radius) / step))\n        const j1 = Math.min(rows - 1, Math.ceil((point.y + radius) / step))\n        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {\n          const q = ((i * step - point.x) ** 2 + (j * step - point.y) ** 2) * inv\n          if (q >= 6.76) continue\n          const t = Math.max(0, (q - 4.8) / (6.76 - 4.8))\n          F[j * cols + i] += amplitude * Math.exp(-q) * (1 - t * t * (3 - 2 * t))\n        }\n      }\n    }\nconst contourBuild = (w, h) => {\n      /* ACCEPT-OR-REROLL. A random layout is not automatically a GOOD layout, and\n         this is the concrete lesson from making the seed per-load: the old fixed\n         seed had silently guaranteed a well-spread field, and once real randomness\n         arrived, some layouts left regions with no contour lines at all. Measured on\n         the 8x5 coverage grid (\"near-empty\" = under 0.6% ink):\n             independent uniform placement   5 failures in 12 seeds (up to 3 cells)\n             stratified placement alone      6 failures in 24 seeds (down to 0.00%)\n         Stratification fixes clumping but cannot fix the real mechanism: lines\n         appear only where the field CROSSES one of the 21 fixed levels, so a region\n         that is locally flat between two levels is blank no matter how the bumps\n         sit. Forcing a gradient steep enough to guarantee a crossing per cell would\n         take ~9.5 parallel lines across the width, which reads as stripes, not\n         terrain -- so distorting the field is the wrong lever.\n         Instead the candidate layout is CHECKED against the same invariant the test\n         asserts, and rejected if it fails. Each attempt is cheap (one field\n         evaluation on a coarse grid, no extraction, no drawing) and bounded, so the\n         worst case is a handful of evaluations at mount/resize time only.\n\n         The two halves are BOTH load-bearing, which was verified rather than\n         assumed -- with the validator in place but placement reverted to uniform,\n         4 of 8 loads exhausted the 12-attempt cap and shipped a fallback layout\n         (one run in four still rendered a blank cell). Stratification is what makes\n         an acceptable layout the common case: mean 2.5 candidates, max 6, never at\n         the cap. Validation is what makes it a guarantee. */\n      const attempts = 32\n      const step = contourStepFor(w, h)\n      let best = null\n      for (let attempt = 0; attempt < attempts; attempt++) {\n        const cand = contourBuildCandidate(w, h, attempt, step)\n        const score = contourCoverageScore(cand, w, h)\n        /* Prefer more crossing bands, then more ink in the thinnest region. The\n           tiebreak only matters if every attempt fails validation and the best of the\n           32 ships — measured at 0 of 200 seeds with the floor in place. */\n        if (best === null || score.worst > best.score.worst\n          || (score.worst === best.score.worst && score.ink > best.score.ink)) best = { cand, score }\n        // Comfortably above the 0.6%-ink failure line, in field terms: every cell\n        // must contain a spread of values wider than one level gap, so at least one\n        // level is guaranteed to cross it.\n        if (score.ok) break\n      }\n      contourField = best.cand.field\n      contourGeom = { w, h, cols: best.cand.cols, rows: best.cand.rows, step }\n    }\nconst contourBuildCandidate = (w, h, salt, step) => {\n      const cols = Math.ceil(w / step) + 1\n      const rows = Math.ceil(h / step) + 1\n      /* Bump count adapts to the viewport -- see the note on VIEWPORT-ADAPTIVE\n         DENSITY. At or above the 640px short side this is the shipped 22, and a\n         narrow frame gets fewer islands so they stay separated instead of\n         stacking into bullseyes. */\n      const K = contourBumpsFor(w, h)\n      const rnd = contourRng((contourSeed + salt * 0x9E3779B1) >>> 0)\n      const m = Math.min(w, h)\n      const bx = new Float32Array(K), by = new Float32Array(K)\n      const ba = new Float32Array(K), bs = new Float32Array(K)\n      const dx = new Float32Array(K), dy = new Float32Array(K)\n      /* STRATIFIED placement, not independent uniform draws.\n\n         Uniform sampling clumps: measured over 12 random seeds it left up to 3\n         near-empty cells. Jittered grid instead -- the viewport is cut into a\n         near-square lattice of at least K cells and each bump is placed at a random\n         point inside its own cell. That keeps placement random while making a large\n         empty patch geometrically impossible. Cells are ordered by a Fisher-Yates\n         shuffle so the bump INDEX carries no positional bias: index drives\n         amplitude, radius and drift below, and walking cells in raster order would\n         correlate \"left side of the screen\" with \"first sizes drawn\".\n         The lattice spans the same -0.1..1.1 over-scan as before, so islands are\n         still cut by the viewport edges rather than all sitting fully inside. */\n      const gx = Math.max(1, Math.round(Math.sqrt(K * (w / Math.max(1, h)))))\n      const gy = Math.max(1, Math.ceil(K / gx))\n      const cells = []\n      for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) cells.push(i + j * gx)\n      for (let i = cells.length - 1; i > 0; i--) {\n        const j = Math.floor(rnd() * (i + 1))\n        const t = cells[i]; cells[i] = cells[j]; cells[j] = t\n      }\n      const spanX = 1.2 * w, spanY = 1.2 * h\n      for (let k = 0; k < K; k++) {\n        const cell = cells[k % cells.length]\n        const ci = cell % gx\n        const cj = Math.floor(cell / gx)\n        // Random point inside this cell, in the over-scanned -0.1..1.1 space.\n        bx[k] = -0.1 * w + ((ci + rnd()) / gx) * spanX\n        by[k] = -0.1 * h + ((cj + rnd()) / gy) * spanY\n        // Mixed sign gives peaks AND basins; equal signs would read as one blob.\n        ba[k] = (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.9)\n        /* Radius: relative to the frame for the shipped look, but never below\n           CONTOUR_MIN_BUMPSAMPLES grid samples or the field aliases — see the note on\n           that constant. This floor is the fix for the tangled/piled-up lines. */\n        bs[k] = Math.max(step * CONTOUR_MIN_BUMPSAMPLES, (0.05 + rnd() * 0.09) * m)\n        dx[k] = rnd() * 2 - 1\n        dy[k] = rnd() * 2 - 1\n      }\n      /* Base undulation: three long, low-amplitude sine ridges spanning the whole\n         viewport. Reason this exists, from reviewing the first render: a sum of\n         gaussians decays to EXACTLY zero between islands, so the field there is\n         perfectly flat, no level ever crosses it, and the result had large blank\n         patches that exposed the construction. Real terrain has no such voids. The\n         ridges are far too gentle to create islands of their own — they just tilt\n         the whole sheet enough that contour lines keep running through the gaps,\n         which is what turns isolated bullseyes into one continuous landscape. */\n      const W2 = new Float32Array(9)\n      for (let i = 0; i < 3; i++) {\n        W2[i * 3] = (0.35 + rnd() * 0.5) * (Math.PI * 2) / Math.max(1, w)  // x freq\n        W2[i * 3 + 1] = (0.35 + rnd() * 0.5) * (Math.PI * 2) / Math.max(1, h) // y freq\n        W2[i * 3 + 2] = rnd() * Math.PI * 2                                 // phase\n      }\n      const hCount = (cols - 1) * rows\n      const eCount = hCount + cols * (rows - 1)\n      const field = {\n        cols, rows, step, K, bx, by, ba, bs, dx, dy, hCount, W2,\n        F: new Float32Array(cols * rows),\n        previous: new Float32Array(cols * rows),\n        hasPrevious: false,\n        smooth: new Float32Array(cols * rows),\n        // Exact row-block bounds include both rows and the shared right vertex.\n        // They reject empty regions without changing retained cells or path order.\n        blockCols: Math.ceil((cols - 1) / 16),\n        blockMin: new Float32Array(Math.ceil((cols - 1) / 16) * (rows - 1)),\n        blockMax: new Float32Array(Math.ceil((cols - 1) / 16) * (rows - 1)),\n        boundsReady: false,\n        ex: new Float32Array(eCount),\n        ey: new Float32Array(eCount),\n        es: new Int32Array(eCount).fill(-1),\n        n1: new Int32Array(eCount).fill(-1),\n        n2: new Int32Array(eCount).fill(-1),\n        seen: new Int32Array(eCount).fill(-1),\n        touched: new Int32Array(eCount),\n        seq: 0,\n      }\n      return { field, cols, rows }\n    }\nconst contourCoverageScore = (cand, w, h) => {\n      const f = cand.field\n      // Evaluate at phase 0: the accepted layout must be sound as first painted.\n      const prev = contourField\n      contourField = f\n      contourEvaluate(0)\n      contourField = prev\n      const { cols, rows, F } = f\n      const GX = 8, GY = 5\n      const span = CONTOUR_SPAN\n      /* Judge against the density this viewport will actually DRAW, not the\n         shipped constant: a narrow frame extracts fewer levels, so its per-quad\n         incidence count is proportionally smaller. Scoring it on CONTOUR_LEVELS\n         would demand 2x the ink of a 10-level sheet and push the re-roll loop to\n         its cap on every small window. */\n      const levelStep = (span * 2) / contourLevelsFor(w, h)\n      let worst = Infinity\n      let ok = true\n      let ink = Infinity\n      for (let gy = 0; gy < GY; gy++) {\n        for (let gx = 0; gx < GX; gx++) {\n          const i0 = Math.floor(gx * (cols - 1) / GX), i1 = Math.ceil((gx + 1) * (cols - 1) / GX)\n          const j0 = Math.floor(gy * (rows - 1) / GY), j1 = Math.ceil((gy + 1) * (rows - 1) / GY)\n          let mn = Infinity, mx = -Infinity\n          /* The ink proxy is accumulated over the QUADS of this region, in the same\n             walk that takes its min/max — see CONTOUR_MIN_INK. */\n          let regionInk = 0\n          for (let j = j0; j <= j1 && j < rows; j++) {\n            const row = j * cols\n            for (let i = i0; i <= i1 && i < cols; i++) {\n              const v = F[row + i]\n              if (v < mn) mn = v\n              if (v > mx) mx = v\n              if (j < j1 && j < rows - 1 && i < i1 && i < cols - 1) {\n                const a = v, b = F[row + i + 1]\n                const c = F[row + cols + i], d = F[row + cols + i + 1]\n                let qmn = a < b ? a : b, qmx = a > b ? a : b\n                if (c < qmn) qmn = c; if (c > qmx) qmx = c\n                if (d < qmn) qmn = d; if (d > qmx) qmx = d\n                if (qmn < -span) qmn = -span\n                if (qmx > span) qmx = span\n                if (qmx > qmn) regionInk += Math.floor(qmx / levelStep) - Math.ceil(qmn / levelStep) + 1\n              }\n            }\n          }\n          // Clamp to the drawn level range: values beyond +/-SPAN produce no lines.\n          const lo = Math.max(mn, -span), hi = Math.min(mx, span)\n          // How many level boundaries fall inside this cell's clamped range.\n          const crossings = hi <= lo ? 0\n            : Math.floor(hi / levelStep) - Math.ceil(lo / levelStep) + 1\n          if (crossings < worst) worst = crossings\n          if (crossings < CONTOUR_MIN_CROSSINGS) ok = false\n          if (regionInk < ink) ink = regionInk\n          if (regionInk < CONTOUR_MIN_INK) ok = false\n        }\n      }\n      return { ok, worst, ink }\n    }\nconst contourEvaluate = (phase) => {\n      const f = contourField\n      if (f !== null) f.boundsReady = false\n      if (f === null) return\n      const { cols, rows, step, K, bx, by, ba, bs, dx, dy, F, W2 } = f\n      /* Seed the sheet with the base undulation instead of zero, so the gaps\n         between islands still have a gradient for the levels to cross. Separable\n         evaluation: sin(a+b) is expanded so the y term is computed once per row\n         rather than once per cell, which keeps this pass cheap. */\n      const BASE = 0.62\n      for (let i = 0; i < 3; i++) {\n        const fx = W2[i * 3], fy = W2[i * 3 + 1], ph = W2[i * 3 + 2] + phase * 0.11\n        const amp = BASE / 3\n        for (let j = 0; j < rows; j++) {\n          const yb = fy * (j * step) + ph\n          const sy = Math.sin(yb), cy2 = Math.cos(yb)\n          const row = j * cols\n          for (let c2 = 0; c2 < cols; c2++) {\n            const xb = fx * (c2 * step)\n            // sin(xb + yb) without a per-cell sin() of the sum\n            const v = Math.sin(xb) * cy2 + Math.cos(xb) * sy\n            if (i === 0) F[row + c2] = amp * v\n            else F[row + c2] += amp * v\n          }\n        }\n      }\n      for (let k = 0; k < K; k++) {\n        const s = bs[k]\n        const amp = s * 0.55\n        const cx = bx[k] + Math.sin(phase * dx[k] + k * 1.7) * amp\n        const cy = by[k] + Math.cos(phase * dy[k] + k * 2.3) * amp\n        const a = ba[k]\n        const inv = 1 / (2 * s * s)\n        const rad = 2.6 * s\n        let i0 = Math.floor((cx - rad) / step)\n        let i1 = Math.ceil((cx + rad) / step)\n        let j0 = Math.floor((cy - rad) / step)\n        let j1 = Math.ceil((cy + rad) / step)\n        if (i0 < 0) i0 = 0\n        if (j0 < 0) j0 = 0\n        if (i1 > cols - 1) i1 = cols - 1\n        if (j1 > rows - 1) j1 = rows - 1\n        for (let j = j0; j <= j1; j++) {\n          const ddy = j * step - cy\n          const dy2 = ddy * ddy\n          const row = j * cols\n          for (let i = i0; i <= i1; i++) {\n            const ddx = i * step - cx\n            const q = (ddx * ddx + dy2) * inv\n            if (q < 6.76) {\n              let weight = Math.exp(-q)\n              if (q > 4.8) {\n                const t = (q - 4.8) / (6.76 - 4.8)\n                const fade = 1 - t * t * (3 - 2 * t)\n                weight *= fade\n              }\n              F[row + i] += a * weight\n            }\n          }\n        }\n      }\n      const smooth = f.smooth\n      for (let pass = 0; pass < 5; pass++) {\n        for (let j = 0; j < rows; j++) {\n          const row = j * cols\n          for (let i = 0; i < cols; i++) {\n            const left = F[row + Math.max(0, i - 1)]\n            const center = F[row + i]\n            const right = F[row + Math.min(cols - 1, i + 1)]\n            smooth[row + i] = (left + 2 * center + right) * 0.25\n          }\n        }\n        for (let j = 0; j < rows; j++) {\n          const row = j * cols\n          const up = Math.max(0, j - 1) * cols\n          const down = Math.min(rows - 1, j + 1) * cols\n          for (let i = 0; i < cols; i++) {\n            F[row + i] = (smooth[up + i] + 2 * smooth[row + i] + smooth[down + i]) * 0.25\n          }\n        }\n      }\n      /* Track the field continuously between animation samples. Marching squares\n         can change an entire path at once when a saddle crosses a level; blending\n         the sampled field keeps that topology change from appearing as a twitch. */\n      if (f.hasPrevious && f.previous !== undefined) {\n        for (let i = 0; i < F.length; i++) {\n          f.previous[i] = f.previous[i] * 0.65 + F[i] * 0.35\n          F[i] = f.previous[i]\n        }\n      } else if (f.previous !== undefined) {\n        f.previous.set(F)\n      }\n      f.hasPrevious = true\n    }\nconst contourExtractLevel = (L, out) => {\n      const f = contourField\n      const { cols, rows, step, F, ex, ey, es, n1, n2, seen, touched, hCount } = f\n      const st = ++f.seq\n      let tn = 0\n      const pt = (id, i0, j0, i1, j1) => {\n        if (es[id] === st) return id\n        const a = F[j0 * cols + i0]\n        const b = F[j1 * cols + i1]\n        let t = (L - a) / (b - a)\n        if (!(t >= 0)) t = 0\n        else if (t > 1) t = 1\n        ex[id] = (i0 + (i1 - i0) * t) * step\n        ey[id] = (j0 + (j1 - j0) * t) * step\n        es[id] = st\n        n1[id] = -1\n        n2[id] = -1\n        touched[tn++] = id\n        return id\n      }\n      const link = (a, b) => {\n        if (n1[a] < 0) n1[a] = b\n        else if (n2[a] < 0) n2[a] = b\n        if (n1[b] < 0) n1[b] = a\n        else if (n2[b] < 0) n2[b] = a\n      }\n      for (let j = 0; j < rows - 1; j++) {\n        const row = j * cols\n        for (let i = 0; i < cols - 1; i++) {\n          if (f.boundsReady && i % 16 === 0) {\n            const block = j * f.blockCols + Math.floor(i / 16)\n            if (L <= f.blockMin[block] || L > f.blockMax[block]) {\n              i = Math.min(i + 16, cols - 1) - 1\n              continue\n            }\n          }\n          const p0 = row + i\n          const p1 = p0 + 1\n          const p3 = p0 + cols\n          const p2 = p3 + 1\n          const v0 = F[p0], v1 = F[p1], v2 = F[p2], v3 = F[p3]\n          let mn = v0, mx = v0\n          if (v1 < mn) mn = v1; else if (v1 > mx) mx = v1\n          if (v2 < mn) mn = v2; else if (v2 > mx) mx = v2\n          if (v3 < mn) mn = v3; else if (v3 > mx) mx = v3\n          // Whole cell on one side of the level: nothing crosses it.\n          if (L <= mn || L > mx) continue\n          const idx = (v0 > L ? 1 : 0) | (v1 > L ? 2 : 0) | (v2 > L ? 4 : 0) | (v3 > L ? 8 : 0)\n          const T = () => pt(j * (cols - 1) + i, i, j, i + 1, j)\n          const B = () => pt((j + 1) * (cols - 1) + i, i, j + 1, i + 1, j + 1)\n          const Le = () => pt(hCount + j * cols + i, i, j, i, j + 1)\n          const Ri = () => pt(hCount + j * cols + i + 1, i + 1, j, i + 1, j + 1)\n          switch (idx) {\n            case 1: case 14: link(T(), Le()); break\n            case 2: case 13: link(T(), Ri()); break\n            case 3: case 12: link(Le(), Ri()); break\n            case 4: case 11: link(Ri(), B()); break\n            case 6: case 9: link(T(), B()); break\n            case 7: case 8: link(Le(), B()); break\n            // Ambiguous saddles use the bilinear asymptotic decider. The sign of\n            // a*c-b*d selects whether the diagonal high/low regions are connected;\n            // using the cell average alone is wrong when opposite corners differ in\n            // magnitude and produces the long V-shaped joins seen in the render.\n            case 5: {\n              const a = v0 - L, b = v1 - L, c = v2 - L, d = v3 - L\n              const saddle = a * c - b * d\n              if (saddle > 0) { link(T(), Ri()); link(Le(), B()) }\n              else { link(T(), Le()); link(Ri(), B()) }\n              break\n            }\n            case 10: {\n              const a = v0 - L, b = v1 - L, c = v2 - L, d = v3 - L\n              const saddle = a * c - b * d\n              if (saddle < 0) { link(T(), Le()); link(Ri(), B()) }\n              else { link(T(), Ri()); link(Le(), B()) }\n              break\n            }\n          }\n        }\n      }\n      const walk = (start) => {\n        const path = []\n        let cur = start\n        let prev = -1\n        for (;;) {\n          path.push(ex[cur], ey[cur])\n          seen[cur] = st\n          const a = n1[cur]\n          const b = n2[cur]\n          let nx = -1\n          if (a >= 0 && a !== prev && seen[a] !== st) nx = a\n          else if (b >= 0 && b !== prev && seen[b] !== st) nx = b\n          if (nx < 0) {\n            // Closed loop: step back onto the first point so the ring has no gap.\n            if ((a === start || b === start) && path.length > 4) path.push(ex[start], ey[start])\n            break\n          }\n          prev = cur\n          cur = nx\n        }\n        return path\n      }\n      /* Reject debris before it reaches the draw list. Judged on the path's\n         ON-CANVAS geometry, so an off-grid sliver with no visible pixels is\n         dropped even when its raw length looks respectable. See the note on\n         CONTOUR_MIN_LEN / CONTOUR_MIN_RING_BOX for the measurements behind both\n         thresholds. */\n      const W = contourGeom !== null ? contourGeom.w : 0\n      const H = contourGeom !== null ? contourGeom.h : 0\n      const keep = (p) => {\n        if (p.length < 8) return false\n        // Visible length, plus the bounding box of the part actually on screen.\n        let vis = 0\n        let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity\n        let seenIn = false\n        for (let k = 0; k < p.length; k += 2) {\n          const x = p[k], y = p[k + 1]\n          const inside = x >= 0 && x <= W && y >= 0 && y <= H\n          if (inside) {\n            seenIn = true\n            if (x < minx) minx = x\n            if (x > maxx) maxx = x\n            if (y < miny) miny = y\n            if (y > maxy) maxy = y\n          }\n          if (k >= 2) {\n            const px2 = p[k - 2], py2 = p[k - 1]\n            const prevIn = px2 >= 0 && px2 <= W && py2 >= 0 && py2 <= H\n            if (inside && prevIn) {\n              const dx = x - px2, dy = y - py2\n              vis += Math.sqrt(dx * dx + dy * dy)\n            }\n          }\n        }\n        if (!seenIn) return false            // entirely off-canvas: pure debris\n        if (vis < CONTOUR_KEEP_LEN) return false\n        /* A tiny CLOSED ring is an apex bullseye and reads as a dot. Open chains of\n           the same extent are left alone: they are the visible corner of a stroke\n           that continues off-canvas, and clipping one would punch a hole in a line\n           the user can see running to the edge. */\n        const gapx = p[0] - p[p.length - 2]\n        const gapy = p[1] - p[p.length - 1]\n        const closed = (gapx * gapx + gapy * gapy) < 4\n        if (closed && (maxx - minx) < CONTOUR_KEEP_RING\n          && (maxy - miny) < CONTOUR_KEEP_RING) return false\n        return true\n      }\n      /* TANGENCY NEEDLES. Where a level runs nearly TANGENT to the field, the true\n         isoline has a smooth, very high curvature tip. Marching squares interpolates\n         linearly on a 10px grid, so it cannot represent that tip: it emits a hairpin\n         that goes out and comes straight back, with a BASE (the gap between the\n         apex's two neighbours) far narrower than the 1px stroke. Measured on the real\n         output, worst case: apex 6.26px out from a base of 0.831px.\n\n         At that width the outbound and return strokes paint the SAME pixels, so the\n         pair does not read as a narrow valley — only the protruding whisker shows,\n         which is precisely the \"irregular sharp angle\" in issue #3. Smoothing cannot\n         help: the midpoint spline faithfully reproduces a feature that is genuinely\n         in the geometry, so it has to be removed here, at the source.\n\n         The whole hairpin is collapsed (see the note on the merge below). Both tests\n         are required and were measured over 24 frames (152.6k vertices, 1.18Mpx of\n         ink):\n           base < 2px   the stroke cannot resolve it (a 1px line is ~1px wide)\n           turn > 90    it doubles back rather than merely turning a corner\n         That is 0.7 vertices per frame and 0.0037% of total ink -- artifact removal,\n         not thinning. Real narrow features are untouched: turns over 90 degrees have\n         a median base of 4.03px, well clear of the cutoff, and the whole 8-12px base\n         band (29562 vertices) has a p99 turn of only 21.7 degrees. */\n      const deneedle = (p) => {\n        const n = p.length / 2\n        if (n < 4) return p\n        /* Scan first and return the ORIGINAL array when there is nothing to do, so\n           the overwhelmingly common path allocates nothing at 24fps. */\n        let found = false\n        for (let k = 1; k < n - 1; k++) {\n          const bx = p[(k + 1) * 2] - p[(k - 1) * 2]\n          const by = p[(k + 1) * 2 + 1] - p[(k - 1) * 2 + 1]\n          if (bx * bx + by * by >= 4) continue          // base >= 2px: keep\n          const ax = p[k * 2] - p[(k - 1) * 2]\n          const ay = p[k * 2 + 1] - p[(k - 1) * 2 + 1]\n          const cx = p[(k + 1) * 2] - p[k * 2]\n          const cy = p[(k + 1) * 2 + 1] - p[k * 2 + 1]\n          // turn > 90 degrees <=> the two segment vectors point against each other.\n          if (ax * cx + ay * cy < 0) { found = true; break }\n        }\n        if (!found) return p\n        const gx = p[0] - p[(n - 1) * 2]\n        const gy = p[1] - p[(n - 1) * 2 + 1]\n        const closed = (gx * gx + gy * gy) < 4\n        /* COLLAPSE THE WHOLE NEEDLE, not just its tip. Dropping the apex alone leaves\n           the base itself as a real segment, and that was measured to be worse than\n           the disease: a 0.831px stub inherits the reversal as TWO ~78-degree turns\n           (10.20 -> 0.83 -> 10.25px). The apex AND its far neighbour are therefore\n           both consumed, and the surviving previous vertex is pulled onto the base\n           midpoint -- a sub-pixel move (half of at most 2px) that no 1px stroke can\n           show, leaving one smooth vertex where the hairpin was.\n           Each test uses the SURVIVING previous vertex, so a run of needles collapses\n           progressively instead of each test being fooled by a neighbour that is\n           itself about to be consumed. */\n        const q = [p[0], p[1]]\n        let k = 1\n        while (k < n - 1) {\n          const px = q[q.length - 2], py = q[q.length - 1]\n          const bx = p[(k + 1) * 2] - px, by = p[(k + 1) * 2 + 1] - py\n          if (bx * bx + by * by < 4) {\n            const ax = p[k * 2] - px, ay = p[k * 2 + 1] - py\n            const cx = p[(k + 1) * 2] - p[k * 2], cy = p[(k + 1) * 2 + 1] - p[k * 2 + 1]\n            if (ax * cx + ay * cy < 0) {\n              if (k + 1 < n - 1) {\n                q[q.length - 2] = (px + p[(k + 1) * 2]) / 2\n                q[q.length - 1] = (py + p[(k + 1) * 2 + 1]) / 2\n                k += 2\n                continue\n              }\n              // The far neighbour is the final vertex, which must survive to keep an\n              // endpoint (or a ring's closure) intact: consume only the apex.\n              k += 1\n              continue\n            }\n          }\n          q.push(p[k * 2], p[k * 2 + 1])\n          k += 1\n        }\n        q.push(p[(n - 1) * 2], p[(n - 1) * 2 + 1])\n        /* A ring is closed by REPEATING its start vertex, and the merge above may have\n           nudged that start. Re-anchor the repeat so the ring stays exactly closed and\n           both keep() and the cyclic draw path still classify it as one. */\n        if (closed) {\n          q[q.length - 2] = q[0]\n          q[q.length - 1] = q[1]\n        }\n        return q\n      }\n      // Open chains first (they have a free end), then whatever remains is a loop.\n      // Doing it in this order stops a ring being entered mid-way and split in two.\n      for (let k = 0; k < tn; k++) {\n        const id = touched[k]\n        if (seen[id] !== st && n2[id] < 0) {\n          const p = deneedle(walk(id))\n          if (keep(p)) out.push(p)\n        }\n      }\n      for (let k = 0; k < tn; k++) {\n        const id = touched[k]\n        if (seen[id] !== st) {\n          const p = deneedle(walk(id))\n          if (keep(p)) out.push(p)\n        }\n      }\n    }\nconst contourExtract = (phase, trailPoints, trailNow) => {\n      if (contourField === null) return\n      contourEvaluate(phase)\n      if (trailPoints && trailPoints.length) contourOverlayTrail(contourField, trailPoints, trailNow)\n      const f = contourField\n      // One O(cells) range pass is shared by all 21 extraction levels. Scratch\n      // survives across frames; no resolution, smoothing or density is reduced.\n      for (let j = 0; j < f.rows - 1; j++) {\n        const row = j * f.cols\n        for (let block = 0; block < f.blockCols; block++) {\n          const begin = block * 16\n          const end = Math.min(begin + 16, f.cols - 1)\n          let min = Infinity, max = -Infinity\n          for (let i = begin; i <= end; i++) {\n            const a = f.F[row + i], b = f.F[row + f.cols + i]\n            if (a < min) min = a\n            if (a > max) max = a\n            if (b < min) min = b\n            if (b > max) max = b\n          }\n          const k = j * f.blockCols + block\n          f.blockMin[k] = min\n          f.blockMax[k] = max\n        }\n      }\n      f.boundsReady = true\n      contourPaths = []\n      const span = CONTOUR_SPAN\n      /* Level count follows the viewport: the same VIEWPORT-ADAPTIVE DENSITY\n         contourBuildCandidate() laid the bumps out with. At or above the 640px\n         short side this is exactly the shipped loop, so desktop output is\n         unchanged. */\n      const levels = contourLevelsFor(contourGeom.w, contourGeom.h)\n      const stepL = (span * 2) / levels\n      for (let n = 0; n <= levels; n++) {\n        contourExtractLevel(-span + n * stepL, contourPaths)\n      }\n    }\nconst contourDrawLines = () => {\n      if (contourLineCv === null || contourGeom === null) return\n      const ctx = contourLineCv.getContext('2d')\n      if (!ctx) return\n      const { w, h } = contourGeom\n      /* Geometry stays in CSS px; scale the context to the backing store that\n         contourSizeTo sized at (capped) devicePixelRatio, so strokes rasterise\n         at device resolution instead of being upsampled into blur on HiDPI\n         screens. Derived from the canvas itself, and skipped entirely at a 1x\n         store or when the context has no setTransform (the spliced-in test\n         harnesses), so a 1x render is byte-identical to before. */\n      const scale = (w > 0 && typeof contourLineCv.width === 'number' && contourLineCv.width > 0 && contourLineCv.width !== w)\n        ? contourLineCv.width / w : 1\n      if (scale !== 1 && typeof ctx.setTransform === 'function') ctx.setTransform(scale, 0, 0, scale, 0, 0)\n      ctx.clearRect(0, 0, w, h)\n      ctx.strokeStyle = contourStroke()\n      ctx.lineWidth = 1\n      ctx.lineJoin = 'round'\n      /* Marching squares emits one vertex per grid-cell edge. Three Chaikin passes\n         cut local corners before the clamped cubic B-spline rounds broad bends.\n         This reduces angularity without changing the field or adding another\n         extraction pass. Open endpoints remain fixed; closed rings wrap cyclically.\n\n         PASS COUNT IS SIZE-ADAPTIVE: see CONTOUR_SMOOTH_FULL. Every ordinary window\n         keeps three passes; a bigger sheet drops to two and then one. */\n      const smoothPath = (source) => {\n        const count = source.length / 2\n        if (count < 3) return source\n        const closed = (source[0] - source[source.length - 2]) ** 2\n          + (source[1] - source[source.length - 1]) ** 2 < 4\n        /* Flat scratch throughout: the previous shape built one [x, y] array per\n           point PER PASS — ~14 small arrays per source vertex, ~65k per sheet at\n           1440x900 — which is pure GC inside the animation frame on both painters. */\n        let points = closed ? source.slice(0, source.length - 2) : source.slice()\n        const passes = count <= CONTOUR_SMOOTH_FULL ? 3 : (count <= CONTOUR_SMOOTH_LIMIT ? 2 : 1)\n        for (let pass = 0; pass < passes; pass++) {\n          const n = points.length / 2\n          const limit = closed ? n : n - 1\n          const next = new Array(n * 4)\n          let w2 = 0\n          if (!closed) { next[w2++] = points[0]; next[w2++] = points[1] }\n          for (let k = 0; k < limit; k++) {\n            const a = k * 2\n            const b = ((k + 1) % n) * 2\n            const ax = points[a], ay = points[a + 1]\n            const bx = points[b], by = points[b + 1]\n            next[w2++] = ax * 0.75 + bx * 0.25\n            next[w2++] = ay * 0.75 + by * 0.25\n            next[w2++] = ax * 0.25 + bx * 0.75\n            next[w2++] = ay * 0.25 + by * 0.75\n          }\n          if (!closed) { next[w2++] = points[points.length - 2]; next[w2++] = points[points.length - 1] }\n          points = w2 === next.length ? next : next.slice(0, w2)\n        }\n        if (!closed) return points\n        // Re-anchor the repeated start vertex so the ring stays exactly closed.\n        const out = points.slice()\n        out.push(out[0], out[1])\n        return out\n      }\n      /* Chaikin removes local grid noise. A constrained Catmull-Rom cubic then\n         gives each join one shared tangent. The handle cap prevents overshoot at\n         narrow saddles while the larger tangent factor removes long rounded-polygon\n         bends that remain visible with midpoint quadratics. */\n      const drawSmoothPath = (source) => {\n        const count = source.length / 2\n        if (count < 3) {\n          ctx.moveTo(source[0], source[1])\n          for (let k = 2; k < source.length; k += 2) ctx.lineTo(source[k], source[k + 1])\n          return\n        }\n        const closed = (source[0] - source[source.length - 2]) ** 2\n          + (source[1] - source[source.length - 1]) ** 2 < 4\n        const limit = closed ? count - 1 : count\n        const at = (index) => {\n          const k = closed\n            ? (index + limit) % limit\n            : Math.max(0, Math.min(limit - 1, index))\n          return k * 2\n        }\n        /* Tangents from scalars, with squared lengths wherever the comparison allows\n           it. The previous shape allocated eight [x, y] arrays and ran up to six\n           Math.hypot per SEGMENT — tens of thousands of segments per frame, on both\n           the WebGL painter and the canvas fallback. Math.sqrt replaces hypot because\n           every argument here is a pixel delta, far from hypot's overflow range. */\n        const tangentAt = (index, out) => {\n          const i = at(index)\n          const p = at(index - 1)\n          const n = at(index + 1)\n          const cx = source[i], cy = source[i + 1]\n          const inX = cx - source[p], inY = cy - source[p + 1]\n          const outX = source[n] - cx, outY = source[n + 1] - cy\n          let tx, ty, cap\n          if (!closed && index === 0) {\n            tx = outX * 0.4\n            ty = outY * 0.4\n            cap = Math.sqrt(outX * outX + outY * outY) * 0.55\n          } else if (!closed && index === limit - 1) {\n            tx = inX * 0.4\n            ty = inY * 0.4\n            cap = Math.sqrt(inX * inX + inY * inY) * 0.55\n          } else {\n            tx = (source[n] - source[p]) * 0.32\n            ty = (source[n + 1] - source[p + 1]) * 0.32\n            cap = Math.sqrt(Math.min(inX * inX + inY * inY, outX * outX + outY * outY)) * 0.62\n          }\n          const len2 = tx * tx + ty * ty\n          if (len2 > cap * cap && len2 > 0) {\n            const s = cap / Math.sqrt(len2)\n            tx *= s\n            ty *= s\n          }\n          out[0] = tx\n          out[1] = ty\n        }\n        ctx.moveTo(source[0], source[1])\n        const segments = closed ? limit : limit - 1\n        const t0 = [0, 0]\n        const t1 = [0, 0]\n        for (let k = 0; k < segments; k++) {\n          const s = at(k)\n          const e = at(k + 1)\n          tangentAt(k, t0)\n          tangentAt(k + 1, t1)\n          ctx.bezierCurveTo(\n            source[s] + t0[0], source[s + 1] + t0[1],\n            source[e] - t1[0], source[e + 1] - t1[1],\n            source[e], source[e + 1],\n          )\n        }\n        /* Mark a ring as a RING. The cyclic tangents above already make the seam C1\n           and the final span already lands exactly on the start point, so this adds\n           no geometry — but without it the canvas treats the path as open and butts\n           two caps together at the seam instead of joining them, which is defect (2)\n           of issue #3. contour-cusps.test.js guards this. */\n        if (closed) ctx.closePath()\n      }\n      const isRing = (p) => {\n        const n = p.length - 2\n        return n >= 2 && (p[0] - p[n]) ** 2 + (p[1] - p[n + 1]) ** 2 < 4\n      }\n      /* ONE STROKE, RINGS FIRST — and the ORDER matters for the canvas fallback, not\n         for looks. `closePath()` on a real 2D context finalises the current subpath by\n         splicing it into the path accumulated so far, so its cost grows with\n         everything already in that path (measured on the canvas fallback: 18 calls per\n         sheet averaging 0.278 ms, max 1.2 ms, ~16% of the frame). Drawing the rings\n         while the path still holds only other rings bounds every splice to ring\n         geometry. Output is unchanged either way: canvas stroke coverage is a union,\n         and the WebGL painter blends with MAX (commutative), so subpath order cannot\n         affect the result. Stroking each path separately would also fix the cost but\n         double-composites overlapping strokes and visibly darkens every crossing —\n         the very \"piled-up lines\" look this avoids. */\n      ctx.beginPath()\n      for (let i = 0; i < contourPaths.length; i++) {\n        const p = contourPaths[i]\n        if (isRing(p)) drawSmoothPath(smoothPath(p))\n      }\n      for (let i = 0; i < contourPaths.length; i++) {\n        const p = contourPaths[i]\n        if (!isRing(p)) drawSmoothPath(smoothPath(p))\n      }\n      ctx.stroke()\n    }\n/* MIT; contributed by higekibaka. GPU stroke painter from Endfield Glass. */\nconst CURVE_TOLERANCE_PX = 0.04;\nconst STRIDE = 6;\nclass StrokeSegments {\n  data = new Float32Array(4096 * STRIDE);\n  used = 0;\n  tolerance = CURVE_TOLERANCE_PX;\n  x = 0;\n  y = 0;\n  startX = 0;\n  startY = 0;\n  first = 0;\n  reset() {\n    this.used = 0;\n    this.first = 0;\n  }\n  moveTo(x, y) {\n    this.x = this.startX = x;\n    this.y = this.startY = y;\n    this.first = this.used;\n  }\n  lineTo(x, y) {\n    if (x === this.x && y === this.y) return;\n    if (this.used + STRIDE > this.data.length) {\n      const next = new Float32Array(this.data.length * 2);\n      next.set(this.data);\n      this.data = next;\n    }\n    const i = this.used;\n    this.data[i] = this.x;\n    this.data[i + 1] = this.y;\n    this.data[i + 2] = x;\n    this.data[i + 3] = y;\n    this.data[i + 4] = i === this.first ? 1 : 0;\n    this.data[i + 5] = 1;\n    if (i > this.first) this.data[i - 1] = 0;\n    this.used += STRIDE;\n    this.x = x;\n    this.y = y;\n  }\n  closePath() {\n    this.lineTo(this.startX, this.startY);\n    if (this.used > this.first) {\n      this.data[this.first + 4] = 0;\n      this.data[this.used - 1] = 0;\n    }\n  }\n  bezierCurveTo(ax, ay, bx, by, x, y) {\n    this.cubic(this.x, this.y, ax, ay, bx, by, x, y, 0);\n  }\n  cubic(x0, y0, x1, y1, x2, y2, x3, y3, depth) {\n    const dx = x3 - x0, dy = y3 - y0, length2 = dx * dx + dy * dy;\n    const tolerance2 = this.tolerance * this.tolerance;\n    const t1 = length2 > 0 ? Math.max(0, Math.min(1, ((x1 - x0) * dx + (y1 - y0) * dy) / length2)) : 0;\n    const t2 = length2 > 0 ? Math.max(0, Math.min(1, ((x2 - x0) * dx + (y2 - y0) * dy) / length2)) : 0;\n    const e1x = x1 - x0 - t1 * dx, e1y = y1 - y0 - t1 * dy;\n    const e2x = x2 - x0 - t2 * dx, e2y = y2 - y0 - t2 * dy;\n    if (e1x * e1x + e1y * e1y <= tolerance2 && e2x * e2x + e2y * e2y <= tolerance2 || depth >= 16) {\n      this.lineTo(x3, y3);\n      return;\n    }\n    const a = (x0 + x1) / 2, b = (y0 + y1) / 2, c = (x1 + x2) / 2, d = (y1 + y2) / 2;\n    const e = (x2 + x3) / 2, f = (y2 + y3) / 2, g = (a + c) / 2, h = (b + d) / 2;\n    const i = (c + e) / 2, j = (d + f) / 2, k = (g + i) / 2, l = (h + j) / 2;\n    this.cubic(x0, y0, a, b, g, h, k, l, depth + 1);\n    this.cubic(k, l, i, j, e, f, x3, y3, depth + 1);\n  }\n}\nfunction parseStrokeColor(value) {\n  const m = value.match(/^rgba?\\(\\s*([\\d.]+)\\s*,\\s*([\\d.]+)\\s*,\\s*([\\d.]+)(?:\\s*,\\s*([\\d.]+))?\\s*\\)$/);\n  if (!m) return null;\n  const values = [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255, m[4] === void 0 ? 1 : Number(m[4])];\n  return values.every((v) => Number.isFinite(v) && v >= 0 && v <= 1) ? values : null;\n}\nconst VERTEX = `#version 300 es\nprecision highp float;\nlayout(location=0) in vec4 segment;\nlayout(location=1) in vec2 caps;\nuniform vec2 viewportSize;\nuniform vec2 scale;\nuniform float width;\nout vec2 local;\nflat out float segmentLength;\nflat out float radius;\nflat out vec2 endCaps;\nvoid main() {\n  vec2 a = segment.xy * scale, b = segment.zw * scale;\n  vec2 delta = b-a;\n  segmentLength = max(length(delta), 0.000001);\n  vec2 tangent = delta / segmentLength;\n  vec2 normal = vec2(-tangent.y, tangent.x);\n  radius = 0.5 * width * scale.x * scale.y * length(segment.zw-segment.xy) / segmentLength;\n  float margin = radius + 1.0;\n  // Two triangles per segment, generated without a second vertex buffer.\n  vec2 corners[6] = vec2[6](vec2(0,-1),vec2(1,-1),vec2(0,1),vec2(0,1),vec2(1,-1),vec2(1,1));\n  vec2 corner = corners[gl_VertexID];\n  local = vec2(mix(-margin, segmentLength+margin, corner.x), corner.y * margin);\n  vec2 pixel = a + tangent * local.x + normal * local.y;\n  gl_Position = vec4(pixel.x/viewportSize.x*2.0-1.0, 1.0-pixel.y/viewportSize.y*2.0, 0, 1);\n  endCaps = caps;\n}`;\nconst FRAGMENT = `#version 300 es\nprecision highp float;\nin vec2 local;\nflat in float segmentLength;\nflat in float radius;\nflat in vec2 endCaps;\nuniform vec4 color;\nout vec4 outputColor;\nvoid main() {\n  vec2 nearest = vec2(clamp(local.x, 0.0, segmentLength), 0);\n  float distance = length(local-nearest)-radius;\n  if (endCaps.x > 0.5) distance = max(distance, -local.x);\n  if (endCaps.y > 0.5) distance = max(distance, local.x-segmentLength);\n  float coverage = clamp(0.5-distance, 0.0, 1.0);\n  float alpha = color.a * coverage;\n  outputColor = vec4(color.rgb * alpha, alpha);\n}`;\nfunction createWebGLContourContext(canvas, onContextLost) {\n  const gl = canvas.getContext(\"webgl2\", {\n    alpha: true,\n    premultipliedAlpha: true,\n    antialias: false,\n    depth: false,\n    stencil: false,\n    preserveDrawingBuffer: false\n  });\n  if (!gl) return null;\n  let program = null;\n  let buffer = null;\n  let vao = null;\n  const shaders = [];\n  const events = canvas;\n  const lost = () => onContextLost?.();\n  const releaseContext = gl.getExtension(\"WEBGL_lose_context\");\n  const release = () => {\n    events.removeEventListener?.(\"webglcontextlost\", lost);\n    if (buffer) gl.deleteBuffer(buffer);\n    if (vao) gl.deleteVertexArray(vao);\n    if (program) gl.deleteProgram(program);\n    for (const shader of shaders) gl.deleteShader(shader);\n    buffer = null;\n    vao = null;\n    program = null;\n    shaders.length = 0;\n    releaseContext?.loseContext();\n  };\n  try {\n    const compile = (type, source) => {\n      const shader = gl.createShader(type);\n      if (!shader) throw new Error(\"WebGL shader allocation failed\");\n      shaders.push(shader);\n      gl.shaderSource(shader, source);\n      gl.compileShader(shader);\n      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(\"Contour shader: \" + gl.getShaderInfoLog(shader));\n      return shader;\n    };\n    const vs = compile(gl.VERTEX_SHADER, VERTEX), fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);\n    program = gl.createProgram();\n    buffer = gl.createBuffer();\n    vao = gl.createVertexArray();\n    if (!program || !buffer || !vao) throw new Error(\"WebGL allocation failed\");\n    gl.attachShader(program, vs);\n    gl.attachShader(program, fs);\n    gl.linkProgram(program);\n    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(\"Contour shader link: \" + gl.getProgramInfoLog(program));\n    gl.useProgram(program);\n    gl.bindVertexArray(vao);\n    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);\n    gl.enableVertexAttribArray(0);\n    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, STRIDE * 4, 0);\n    gl.vertexAttribDivisor(0, 1);\n    gl.enableVertexAttribArray(1);\n    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, STRIDE * 4, 16);\n    gl.vertexAttribDivisor(1, 1);\n    gl.disable(gl.DEPTH_TEST);\n    gl.disable(gl.CULL_FACE);\n    gl.disable(gl.DITHER);\n    gl.enable(gl.BLEND);\n    gl.blendEquation(gl.MAX);\n    gl.blendFunc(gl.ONE, gl.ONE);\n    const viewport = gl.getUniformLocation(program, \"viewportSize\");\n    const scaling = gl.getUniformLocation(program, \"scale\");\n    const color = gl.getUniformLocation(program, \"color\");\n    const width = gl.getUniformLocation(program, \"width\");\n    const segments = new StrokeSegments();\n    let sx = 1, sy = 1, capacity = 0, disposed = false;\n    const context = {\n      strokeStyle: \"rgba(16,17,16,0.16)\",\n      lineWidth: 1,\n      lineJoin: \"round\",\n      setTransform(a, b, c, d, e, f) {\n        if (b !== 0 || c !== 0 || e !== 0 || f !== 0 || a <= 0 || d <= 0) throw new Error(\"Unsupported contour transform\");\n        sx = a;\n        sy = d;\n        segments.tolerance = CURVE_TOLERANCE_PX / Math.max(sx, sy);\n      },\n      clearRect() {\n        if (disposed || gl.isContextLost()) throw new Error(\"Contour WebGL context lost\");\n        gl.viewport(0, 0, canvas.width, canvas.height);\n        gl.clearColor(0, 0, 0, 0);\n        gl.clear(gl.COLOR_BUFFER_BIT);\n      },\n      beginPath: () => segments.reset(),\n      moveTo: (x, y) => segments.moveTo(x, y),\n      lineTo: (x, y) => segments.lineTo(x, y),\n      bezierCurveTo: (a, b, c, d, e, f) => segments.bezierCurveTo(a, b, c, d, e, f),\n      closePath: () => segments.closePath(),\n      stroke() {\n        const rgba = parseStrokeColor(context.strokeStyle);\n        if (!rgba) throw new Error(\"Unsupported contour stroke color\");\n        if (segments.used === 0) {\n          gl.flush();\n          return;\n        }\n        gl.uniform2f(viewport, canvas.width, canvas.height);\n        gl.uniform2f(scaling, sx, sy);\n        gl.uniform4fv(color, rgba);\n        gl.uniform1f(width, context.lineWidth);\n        if (capacity < segments.data.byteLength) {\n          capacity = segments.data.byteLength;\n          gl.bufferData(gl.ARRAY_BUFFER, capacity, gl.STREAM_DRAW);\n        }\n        gl.bufferSubData(gl.ARRAY_BUFFER, 0, segments.data, 0, segments.used);\n        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, segments.used / STRIDE);\n        gl.flush();\n      },\n      dispose() {\n        if (disposed) return;\n        disposed = true;\n        segments.data = new Float32Array(0);\n        segments.used = 0;\n        release();\n      }\n    };\n    events.addEventListener?.(\"webglcontextlost\", lost);\n    return context;\n  } catch (error) {\n    release();\n    throw error;\n  }\n}\n\nself.onmessage = ({data}) => {\n  try {\n    if (data.type === 'init') {\n      if (canvas !== null) throw new Error('duplicate worker init')\n      canvas = data.canvas; contourSeed = data.seed\n      painter = createWebGLContourContext(canvas, () => self.postMessage({type:'error',message:'WebGL context lost'}))\n      rasterizer = painter ? 'worker-webgl2' : 'worker-canvas2d'\n      if (!painter) painter = canvas.getContext('2d', {willReadFrequently:true})\n      if (!painter) throw new Error('worker canvas unavailable')\n      contourLineCv = {getContext:()=>painter, get width(){return canvas.width},get height(){return canvas.height}}\n      self.postMessage({type:'initialized',rasterizer})\n    } else if (data.type === 'frame') {\n      if (!canvas || !painter) throw new Error('worker not initialized')\n      const {w,h,dpr,phase,geometry,color,seq}=data\n      if (![w,h,dpr,phase,seq].every(Number.isFinite) || w<1 || h<1 || dpr<=0 || dpr>2\n        || Math.round(w*dpr)*Math.round(h*dpr)>8000000 || !/^#[0-9a-f]{8}$/i.test(color)) throw new Error('invalid frame')\n      const resized = !contourGeom || contourGeom.w!==w || contourGeom.h!==h\n      if (resized) contourBuild(w,h)\n      const width=Math.round(w*dpr),height=Math.round(h*dpr)\n      if(canvas.width!==width)canvas.width=width\n      if(canvas.height!==height)canvas.height=height\n      const c=color.slice(1)\n      stroke=`rgba(${parseInt(c.slice(0,2),16)},${parseInt(c.slice(2,4),16)},${parseInt(c.slice(4,6),16)},${parseInt(c.slice(6,8),16)/255})`\n      if(geometry || resized)contourExtract(phase)\n      painter.setTransform(1,0,0,1,0,0)\n      contourDrawLines()\n      self.postMessage({type:'painted',seq,rasterizer})\n    } else if (data.type === 'dispose') {\n      if(painter && painter.dispose)painter.dispose()\n      contourField=null;contourPaths=[];painter=null;canvas=null\n      self.close()\n    }\n  } catch(error) { self.postMessage({type:'error',message:String(error.message || error)}) }\n}\nself.postMessage({type:'ready'})\n"
    /* END GENERATED CONTOUR WORKER */
    const onContourVisibility = () => {
      if (document.hidden && contourWorker) contourWorker.pending = null
      if (!document.hidden && contourWrap) contourRefresh(true)
      contourSwitchSig = ''
      contourApplySwitches()
    }
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', onContourVisibility)
      ctx.effect(() => () => document.removeEventListener('visibilitychange', onContourVisibility))
    }

    /* ---------- 输出滚动动画（流式跟随的柔性化） ----------
       DSH streams an answer by appending into the transcript and then PINNING the
       scrollport to the new floor with a direct assignment (useScrollFollow.jump):

           element.scrollTop = metrics.floor
           const landed = { ...metrics, top: element.scrollTop }
           this.following = this.nearBottom(landed)     // 25px threshold

       Measured against a fixture built from the shipped ChatView/ChatReading code:
       one growth step moves the port by exactly +60px with NO intermediate frame,
       so the transcript teleports a whole paragraph at a time. That is the
       「硬生生滚动」 this fragment removes.

       WHY NOT `scroll-behavior: smooth`. It is the obvious one-liner and it is
       UNSAFE here. Measured: under smooth, the read-back taken immediately after
       the app's own write returns the OLD position (403 where the target was
       4409), because only the animation's START is committed synchronously. The app
       feeds exactly that read-back into `nearBottom()`, so `floor - oldTop > 25`
       makes it conclude "the reader scrolled away" and DROP tail-following — the
       answer silently stops following itself. Every mechanism that changes what a
       `scrollTop` read returns after a write is therefore disqualified, however
       attractive it looks in CSS.

       WHAT THIS DOES INSTEAD. It never writes to the port. It listens for the
       port's `scroll` event and, for each STREAMING stride, compensates the
       transcript column with a transform:

           offset += (top_after - top_before)
           column.style.transform = 'translateY(' + offset + 'px)'

       which leaves the content exactly where it was on screen; the offset then
       decays to zero over the following frames, so the eye sees a glide where the
       app performed a jump. Measured with that write inside the `scroll` handler
       (51px stride every 40ms):

           worst on-screen step            51.0px -> 21.9px
           app scrollTop read-back error    0.000px   (follow intent survives)
           residual offset at rest          0, port still exactly at the floor

       21.9px is the FLOOR for any causal smoother, not a tuning shortfall: the
       transcript genuinely grows 51px every 40ms, so the content must cover that
       distance across the ~2.5 frames available, and ~20px per frame is exactly
       that. Spreading the movement across frames is the whole win.

       Why the `scroll` event rather than patching the `scrollTop` accessor — both
       measured with the identical loop: the event hook matches the patch for
       `scrollTop` writes (21.88 vs 21.87px) and BEATS it for
       `scrollTo({behavior:'instant'})` writes (21.88 vs 32.0px — the patch sees
       nothing at all), because Chrome dispatches `scroll` in the rendering steps
       before rAF and therefore before paint. It also catches every other way the
       position can move (wheel, anchors, browser scroll restoration) and survives
       React replacing the port, while shadowing no DOM accessor. The first version
       of this loop applied the transform on the NEXT animation frame instead; it
       measured `maxStep` equal to the raw stride (51px) — no animation at all — so
       the write has to happen inside the handler, never in a scheduled callback.

       Why a transform and not an interpolated `scrollTop`: the app re-pins to the
       floor on every growth step and classifies any movement it did not make as
       reader input, so writing intermediate positions would fight its state
       machine. A transform is invisible to it. Measured: translating the column
       does NOT inflate the port's scrollable overflow (scrollHeight stayed 3182
       through translateY 0/60/240 — the app's own `overflow: visible clip` chain
       contains it), so the app keeps measuring the floor it expects and the
       compensation can never feed back into its arithmetic.

       THE GATE — which strides are softened, and why geometry is enough. Only the
       streaming pin. A stride is softened when the port was ALREADY at the floor
       before it (within the app's own 25px tolerance, plus slack for a stride that
       arrives a frame late), moved DOWNWARD, and is no larger than `cap`.

       That test needs no upstream hook, and it is sufficient rather than merely
       convenient: a stride that starts at the floor and moves down can only be the
       app pinning newly grown content (or content that grew between frames, where
       animating it is exactly right). Everything else is excluded by construction —
       loading older history, restoring a session and jumping to a turn all begin
       away from the floor, upward movement never qualifies, and a reader's own
       wheel stride cannot start at the floor and move down because there is nothing
       left to scroll. The app's own `data-chat-following-tail` attribute exists and
       means the same thing, but it is deliberately NOT used: a hash-free attribute
       of ours plus plain geometry keeps working across an upstream rename, while an
       upstream contract would turn a rename into a silently dead feature.

       ON THE DECAY CONSTANT. In steady streaming the offset settles at the closed form

           lag = stride / (1 - e^(-interval / tau))

       and the per-frame step at `rate x dt`, so `tau` buys smoothing with lag and
       nothing else: a smaller tau is strictly snappier and strictly less smooth. That
       closed form is what the measured numbers match — at a 96px stride every 60ms
       with tau=70ms it predicts 167px and the suite measures 163px; at a realistic
       cadence (one 24px line every 250ms) it predicts 6.7px and the suite measures
       3.1px. `tau` must nonetheless stay well above one frame (~16.7ms), or the offset
       reaches zero before the next paint and the compensation silently becomes a
       no-op. `standard` (tau 70ms) is the default because it holds the newest line
       inside one line-height at any realistic rate; `soft`/`snappy` move that trade
       either way, and the level row exposes all three. The unbounded-lag variants the
       first draft carried measured a 135px catch-up frame once growth stopped — which
       is why `cap` rejects over-large strides outright instead of letting the offset
       grow.

       WHY THE TAIL IS ALLOWED TO SIT BELOW THE FLOOR. With the full stride
       compensated, the newest text starts `offset` px below the visible floor and
       slides up into place. That IS the smoothing — the alternative (compensating
       only part of the stride) hides less but also smooths less, at the same tau. The
       cost is real and rate-dependent, which is why it is asserted at two cadences
       rather than one: a fraction of one line at realistic rates, and ~110px at the
       deliberately brutal synthetic rate the other measurements use.

       MEASURING THE LAG IS ITSELF A TRAP (worth knowing before editing that test).
       The lag must be read as a POSITIVE distance between the tail and the port's
       bottom edge, from a baseline taken when no offset is on screen. Taking the
       baseline too early — the scroll event is delivered in the rendering steps, not
       synchronously with the write — leaves that pin's offset in the baseline and
       biases EVERY later sample low, to the point of reporting a negative lag (content
       above the fold, which is impossible). That happened here: a 9.6px-stale baseline
       made the metric read -12px. The test now waits two frames before draining and
       asserts `minLag >= -1` so the metric cannot lie in the safe-looking direction
       again.

       `transform` on the column creates a containing block for fixed descendants.
       Checked against the shipped bundles: the transcript subtree contains none
       (the two `position: fixed` rules in the chat/conversation bundles belong to
       portalled stat dialogs, rendered outside this tree, and the one JS
       `style.transform` write belongs to the turn rail's virtualizer, whose items
       are siblings of the column), and the sticky elements (composer seat, turn
       rail, group headers) are siblings rather than descendants, so they are
       unaffected. */

    const SCROLL_ANIM_KEY = 'dsh-theme-endfield-scroll-anim'
    const SCROLL_ANIM_LEVEL_KEY = 'dsh-theme-endfield-scroll-anim-level'
    const SCROLL_ANIM_LEVELS = ['soft', 'standard', 'snappy']
    /* Decay time constant (ms) and the per-stride ceiling (px) for each level.
       `tau` buys smoothing with lag, so the levels are the same curve at three
       speeds. `cap` is a SAFETY bound, not a shaping knob: a stride larger than it
       is a session restore or a turn jump, and is shown instantly.

       WHAT `cap` COSTS, stated honestly. A single streaming step can exceed it — a
       large code fence or a tool result landing in one commit is a few hundred px —
       and that step is then shown as a hard jump like any other. The caps are set
       where that starts to be the better trade: animating a 300px+ block means the
       block starts 300px+ below the fold and glides up for a third of a second,
       which is a bigger visual event than the jump it replaces. `soft` (420)
       therefore animates more than `standard` (300); raising these is a legitimate
       preference, which is why the level row exists. Measured at 400px: instant
       under `standard`, animated under `soft`.

       Deliberately NOT clamped: capping `offset` instead of rejecting the stride
       leaves the content short of where the app put it, and the shortfall shows up
       as an INSTANT jump in the very next frame. Measured on the probe: the
       clamped variants report `stepMax` equal to the raw stride (192px of 192px,
       i.e. no smoothing at all) while the unclamped curve reports 43.9px. */
    const SCROLL_ANIM_TUNING = {
      soft: { tau: 110, cap: 420 },
      standard: { tau: 70, cap: 300 },
      snappy: { tau: 45, cap: 200 },
    }
    /* How close to the floor the port had to be BEFORE the stride for that stride to
       count as a streaming follow: the app's own 25px tolerance plus slack, so a
       stride arriving one frame late still qualifies. A preserved reading position
       sits hundreds of px out and never does. */
    const SCROLL_ANIM_FOLLOW_SLACK = 40
    const isScrollAnimOn = () => prefsGet(SCROLL_ANIM_KEY) !== '0'
    const readScrollAnimLevel = () => {
      const raw = prefsGet(SCROLL_ANIM_LEVEL_KEY)
      return SCROLL_ANIM_LEVELS.indexOf(raw) === -1 ? 'standard' : raw
    }
    /** The tuning to use right now — re-read per frame, so the level row takes
        effect mid-animation rather than at the next scroll. */
    const scrollAnimTuning = () => SCROLL_ANIM_TUNING[readScrollAnimLevel()] || SCROLL_ANIM_TUNING.standard
    /* One entry per attached scrollport, not a single slot: the app can mount more
       than one ConversationRoot (the embedded variant), and each owns its own port. */
    const scrollAnimPorts = new Map()
    let scrollAnimRaf = null
    let scrollAnimFrameAt = 0
    let scrollAnimMotionQuery = null

    /* Everything that must hold for the feature to run at all. `prefersReducedMotion`
       is the contour sheet's own reader (declared earlier in this file's order), so
       the OS preference is read live and honoured identically by both surfaces; the
       hidden-tab test is the same one the contour loop uses, and here it also keeps
       a frozen rAF from leaving an offset stranded while the tab is away. */
    const scrollAnimActive = () => isEnabled() && isScrollAnimOn()
      && !prefersReducedMotion()
      && (typeof document === 'undefined' || !document.hidden)

    /** Mirror our state onto the port as a hash-free hook (tests and devtools read it). */
    const scrollAnimMark = (entry, state) => {
      if (entry.state === state) return
      entry.state = state
      if (state === null) entry.port.removeAttribute('data-endfield-scroll-anim')
      else entry.port.setAttribute('data-endfield-scroll-anim', state)
    }

    const scrollAnimClear = (entry) => {
      entry.offset = 0
      if (entry.column !== null) {
        if (entry.column.style.transform !== '') entry.column.style.transform = ''
        if (entry.column.style.willChange !== '') entry.column.style.willChange = ''
      }
      scrollAnimMark(entry, entry.attached ? 'idle' : null)
    }
    /* Write the transform, or clear it once the offset has decayed under the visible
       threshold. That epsilon is what makes the resting state REACHABLE rather than
       merely approached: an exponential decay is asymptotic and never arrives, so
       without it the page keeps a `translateY(0.09px)` — and its compositing layer —
       alive indefinitely. Measured before it existed: the offset stalled at 0.09px
       and the port stayed in the 'active' state with the transform never cleared.

       0.5 is a CSS pixel, not a device pixel: at any DPR ≥ 1 it is at most half a
       device pixel, and it is removed on the frame that reaches it, so the resting
       geometry is exactly the app's own rather than "small". */
    const SCROLL_ANIM_EPSILON = 0.5
    const scrollAnimPaint = (entry) => {
      if (entry.column === null) return false
      if (entry.offset <= SCROLL_ANIM_EPSILON) {
        entry.offset = 0
        if (entry.column.style.transform !== '') {
          entry.column.style.transform = ''
          entry.column.style.willChange = ''
        }
        scrollAnimMark(entry, 'idle')
        return false
      }
      if (entry.column.style.willChange !== 'transform') entry.column.style.willChange = 'transform'
      entry.column.style.transform = 'translateY(' + entry.offset.toFixed(2) + 'px)'
      scrollAnimMark(entry, 'active')
      return true
    }

    const scrollAnimStop = () => {
      if (scrollAnimRaf === null) return
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(scrollAnimRaf)
      scrollAnimRaf = null
      scrollAnimFrameAt = 0
    }
    const scrollAnimFrame = (now) => {
      scrollAnimRaf = null
      /* `dt` is clamped: a background tab or a long GC pause must not be repaid as
         one giant catch-up step, which would be exactly the visible jump this
         feature exists to remove. */
      const dt = Math.min(64, scrollAnimFrameAt === 0 ? 16 : now - scrollAnimFrameAt)
      scrollAnimFrameAt = now
      const decay = Math.exp(-dt / scrollAnimTuning().tau)
      let live = false
      for (const entry of scrollAnimPorts.values()) {
        if (entry.offset === 0) continue
        entry.offset *= decay
        if (scrollAnimPaint(entry)) live = true
      }
      if (live && typeof requestAnimationFrame === 'function') {
        scrollAnimRaf = requestAnimationFrame(scrollAnimFrame)
      } else {
        scrollAnimFrameAt = 0
      }
    }
    const scrollAnimRun = () => {
      if (scrollAnimRaf !== null) return
      if (typeof requestAnimationFrame !== 'function') return
      scrollAnimFrameAt = 0
      scrollAnimRaf = requestAnimationFrame(scrollAnimFrame)
    }

    /* The transcript column: the app's own `data-chat-flow` hook, which is hash-free
       and therefore survives an upstream rebuild. `querySelector` returns the
       OUTERMOST match in document order, which is the ChatView column; the nested
       `data-chat-flow` a process group carries is a descendant of it. */
    const scrollAnimColumnOf = (port) => {
      const found = port.querySelector('[data-chat-flow]')
      return found === null ? null : found
    }

    /* The reflow gate's anchor and the quantity it measures.

       WHAT IS ACTUALLY BEING COMPENSATED. The eye tracks existing content, and its
       on-screen displacement over one stride is

           visual = layoutDelta - delta          (layoutDelta = content-space movement)

       where `delta` is the app's pin and `layoutDelta` is how far the layout itself moved
       that content. For pure streaming appends `layoutDelta` is 0, so `visual == -delta`
       and compensating `+delta` reproduces the previous position exactly. For a
       disclosure EXPANSION the growth is above the tail, so the layout pushes it down by
       159px while the pin pulls it up by about the same amount: `visual ~= 0`, i.e. the
       content never moved and there is nothing to smooth. Measured on both shapes:

         stream, append at the end : delta=+32,  layoutDelta=0   -> visual=-32 (animate)
         expand, disclosure opens  : delta=+159, layoutDelta=159 -> visual=  0 (instant)

       So the compensation is `delta - layoutDelta`, not `delta`. That single expression
       covers both cases and, unlike a boolean, degrades gracefully when growth is partly
       above and partly below the fold.

       WHERE layoutDelta IS MEASURED, AND WHY IT IS TRANSFORM-FREE. `layoutDelta` is the
       change in the anchor's offset from the COLUMN's own top edge. Both rects include
       our transform, so subtracting them cancels it exactly — which matters, because a
       previous version measured the anchor against the PORT instead. The port does not
       move with the transform, so that version folded the change in our own offset
       between two strides into the measurement; the decay (tens of px per stride at
       tau=70ms) was then misread as a reflow, the animation was torn down mid-flight and
       the suite caught the result as a 156px step against a raw 96px stride.

       And the anchor is the LAST element child: that is the node streaming appends at, so
       its top edge is the one position a bottom-append cannot move. An earlier attempt
       walked to the DEEPEST last descendant, whose own geometry the expansion changes,
       and measured 0.5px against a 159px reflow — blind. */
    const scrollAnimAnchorOf = (column) => {
      if (column === null) return null
      return column.lastElementChild
    }
    const scrollAnimLayoutOf = (entry) => {
      const column = entry.column
      if (column === null || !column.isConnected) return null
      const anchor = scrollAnimAnchorOf(column)
      /* An EMPTY column has no content to measure: report null rather than falling back
         to the column itself, whose offset from its own top edge is identically 0. An
         earlier version did fall back and thereby pinned the baseline at 0 for the whole
         session, so the first big reflow read as `layoutDelta 0` and animated — the
         disclosure case this gate exists for. */
      if (anchor === null) return null
      return { node: anchor, rel: anchor.getBoundingClientRect().top - column.getBoundingClientRect().top }
    }

    /* The per-port handler. `lastTop`/`lastFloor` are OUR OWN reads of the port; this
       code never writes to it, which is the entire point of the design.

       THE REFLOW GATE — why a stride is not the same thing as a visual displacement.
       The compensation below is only correct when the stride is pure GROWTH at the
       bottom: content is appended, nothing above moves, and the app's pin therefore
       translates the eye by exactly `-delta`. So `offset += delta` reproduces the
       previous visual position and the offset can then decay into the new one.

       An EXPANSION (a reasoning/tool disclosure opening) breaks that premise: the
       layout itself gets taller ABOVE the fold, so the existing content is pushed down
       by the growth H before any scrolling happens. The app then pins to the new floor,
       which moves the port by `delta`, and the two partly cancel — the real visual
       displacement is `H - delta`, not `-delta`. Adding `delta` anyway OVERSHOOTS by
       the whole growth: the content is thrown down by H and then has to glide all the
       way back, which is exactly the spasm users report on expanding a thinking block.
       Measured on the disclosure case at the default level: OFF displaces the tail by
       39.5px for a single frame, ON by 159px followed by a 659ms slide home.

       So the handler MEASURES whether the layout above the fold moved, instead of
       assuming it did not. `getBoundingClientRect()` on a content anchor is the only
       honest source for that: `scrollHeight` alone cannot distinguish "appended at the
       bottom" (smoothable) from "pushed down everything above" (must stay instant),
       because both raise it.

       The anchor is a node deep in the transcript — NOT a child of the column, because
       the column carries our transform and re-reading it after a paint would fold our
       own offset into the measurement (a feedback loop). Comparing the same node's
       position ACROSS the stride, with the transform applied both times, cancels our
       own contribution exactly, so the difference is layout movement only. */
    const scrollAnimOnScroll = (entry) => {
      const port = entry.port
      const top = port.scrollTop
      const floor = Math.max(0, port.scrollHeight - port.clientHeight)
      const delta = top - entry.lastTop
      const wasAtFloor = entry.lastFloor - entry.lastTop <= SCROLL_ANIM_FOLLOW_SLACK
      /* Resolve the column before measuring: the anchor is read against the column's own
         top edge, so the column must be current. */
      if (entry.column === null || !entry.column.isConnected) {
        entry.column = scrollAnimColumnOf(port)
        entry.lastLayout = null
      }
      const layout = scrollAnimLayoutOf(entry)
      /* How far the layout moved existing content since the previous stride. Compared
         only when it is the SAME node: a replaced anchor is a new measurement, and
         differencing across two nodes would invent a reflow out of the swap. `null`
         (no content yet, or a fresh node) means "no baseline", treated as no reflow so
         the feature keeps working rather than latching off. */
      const layoutDelta = layout === null || entry.lastLayout === null || entry.lastLayout.node !== layout.node
        ? 0
        : layout.rel - entry.lastLayout.rel
      entry.lastTop = top
      entry.lastFloor = floor
      entry.lastLayout = layout
      if (!scrollAnimActive()) { scrollAnimClear(entry); return }
      /* Not a stream pin: upward movement, a reading position the app preserved, or a
         jump. Each must be shown immediately, exactly as the app performed it. */
      if (delta <= 0.5 || !wasAtFloor || delta > scrollAnimTuning().cap) {
        scrollAnimClear(entry)
        return
      }
      /* THE VISUAL DISPLACEMENT, which is what the eye tracks and what this feature
         exists to smooth: the pin minus however far the layout itself moved that
         content. Pure streaming appends leave `layoutDelta` at 0, so this equals the
         stride and animates; a disclosure expansion moves the layout by the same amount
         the pin does, so this is ~0 and the frame is shown instantly instead of being
         thrown 159px down and glided back. */
      const visual = delta - layoutDelta
      if (visual > scrollAnimTuning().cap) { scrollAnimClear(entry); return }
      if (visual <= SCROLL_ANIM_EPSILON) { scrollAnimClear(entry); return }
      if (entry.column === null) return
      entry.offset += visual
      scrollAnimPaint(entry)
      scrollAnimRun()
    }

    /* A reader gesture wins immediately: wheel, touch, pointer-down and ANY
       keydown with focus inside the scrollport all count — the tail snaps back to
       the app's own geometry instead of decaying. The list is deliberately broader
       than navigation keys: a lingering lag under a text selection (Ctrl+C) reads
       as broken rendering, not as smoothness. */
    const scrollAnimOnIntent = (entry) => { if (entry.offset !== 0) scrollAnimClear(entry) }

    const scrollAnimDetach = (entry) => {
      if (entry.attached && typeof entry.port.removeEventListener === 'function') {
        entry.attached = false
        entry.port.removeEventListener('scroll', entry.onScroll)
        entry.port.removeEventListener('wheel', entry.onIntent)
        entry.port.removeEventListener('touchstart', entry.onIntent)
        entry.port.removeEventListener('pointerdown', entry.onIntent)
        entry.port.removeEventListener('keydown', entry.onIntent)
      }
      entry.attached = false
      scrollAnimClear(entry)
      scrollAnimMark(entry, null)
    }
    const scrollAnimAttach = (port) => {
      if (scrollAnimPorts.has(port)) return
      const entry = {
        port,
        column: null,
        attached: false,
        state: null,
        offset: 0,
        lastTop: port.scrollTop,
        lastFloor: Math.max(0, port.scrollHeight - port.clientHeight),
        /* Anchor state for the reflow-aware compensation. Seeded on attach and again on
           every stride, so the measurement always has a same-node baseline. */
        lastLayout: null,
        onScroll: null,
        onIntent: null,
      }
      entry.onScroll = () => { scrollAnimOnScroll(entry) }
      entry.onIntent = () => { scrollAnimOnIntent(entry) }
      /* Passive everywhere: the handler only reads geometry and writes a transform,
         so it must never be able to hold up the app's own scrolling. */
      if (typeof port.addEventListener === 'function') {
        port.addEventListener('scroll', entry.onScroll, { passive: true })
        port.addEventListener('wheel', entry.onIntent, { passive: true })
        port.addEventListener('touchstart', entry.onIntent, { passive: true })
        port.addEventListener('pointerdown', entry.onIntent, { passive: true })
        port.addEventListener('keydown', entry.onIntent, { passive: true })
        entry.attached = true
      }
      entry.column = scrollAnimColumnOf(port)
      entry.lastLayout = scrollAnimLayoutOf(entry)
      scrollAnimPorts.set(port, entry)
      scrollAnimMark(entry, 'idle')
    }

    /* Idempotent reconcile: attach to every port that exists, drop every port that
       went away, and release everything while the switch, the master switch or the
       OS motion preference says no. Runs on mount, on every preference echo, and
       from the page observer's per-mutation hook, so a port that appears later
       (opening a session, or a second embedded conversation view) is picked up with
       no reload.

       NO early-return shortcut, deliberately. An earlier version short-circuited
       with an O(1) "are the ports we already own still connected?" check to avoid a
       querySelectorAll per mutation batch — but that makes a SECOND port unable to
       ever attach while the first one is healthy, which is a correctness bug bought
       with an imaginary saving. Measured on a 1934-node session-like DOM:
       querySelectorAll('[data-conversation-scroll]') costs 0.0003ms per call, which
       is the same order as the watermark observer's own accepted fast-path query
       (0.0002ms) and ~0.0007% of a 24fps frame budget. The scan is also strictly
       cheaper than the work the rest of this hook already does per mutation. */
    const syncScrollAnim = () => {
      if (typeof document === 'undefined') return
      ensureScrollAnimEnvWatch()
      const on = scrollAnimActive()
      if (!on && scrollAnimPorts.size === 0) { scrollAnimStop(); return }
      const live = document.querySelectorAll('[data-conversation-scroll]')
      for (const [port, entry] of Array.from(scrollAnimPorts.entries())) {
        if (!on || !port.isConnected || !Array.prototype.includes.call(live, port)) {
          scrollAnimDetach(entry)
          scrollAnimPorts.delete(port)
        }
      }
      if (!on) { scrollAnimStop(); return }
      for (const port of live) {
        if (!scrollAnimPorts.has(port)) scrollAnimAttach(port)
      }
      /* A column React replaced mid-animation would otherwise keep its transform
         forever if no further stride arrives to re-resolve it (the stride handler
         does re-resolve, but it only runs on a scroll). Detached nodes are not
         painted, so this is about not handing a stale offset back to a node the app
         might reuse — cheap, and it removes the whole class.

         The gate's baseline is dropped with it: a replaced column is a new layout, so
         comparing the new anchor's position against the old column's would report a
         large fake reflow and permanently disable the animation. */
      for (const entry of scrollAnimPorts.values()) {
        if (entry.column !== null && !entry.column.isConnected) {
          scrollAnimClear(entry)
          entry.lastLayout = null
        }
      }
    }
    /* Return to the app's exact geometry without animating: the OS motion preference
       flipping on, the tab going hidden (a frozen rAF would otherwise strand a large
       offset and decay it on return), teardown. */
    const scrollAnimSnap = () => {
      scrollAnimStop()
      for (const entry of scrollAnimPorts.values()) scrollAnimClear(entry)
    }
    const destroyScrollAnim = () => {
      scrollAnimStop()
      for (const [port, entry] of Array.from(scrollAnimPorts.entries())) {
        scrollAnimDetach(entry)
        scrollAnimPorts.delete(port)
      }
      /* The environment watchers go with the run too. destroyScrollAnim runs on
         every master-switch OFF (unmount) and on run dispose, while the fragment
         itself is evaluated once per apply() — a listener registered at fragment
         scope would survive destroy, and after a disable -> enable cycle without a
         page load the old closure's syncScrollAnim would attach a SECOND set of
         port listeners and a second rAF loop alongside the new run's, both writing
         the same columns' transforms. */
      if (scrollAnimEnvWatched) {
        scrollAnimEnvWatched = false
        if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
          document.removeEventListener('visibilitychange', onScrollAnimEnvironmentChange)
        }
        if (scrollAnimMotionQuery !== null && typeof scrollAnimMotionQuery.removeEventListener === 'function') {
          scrollAnimMotionQuery.removeEventListener('change', onScrollAnimEnvironmentChange)
        }
        scrollAnimMotionQuery = null
      }
    }
    const onScrollAnimEnvironmentChange = () => {
      if (!scrollAnimActive()) scrollAnimSnap()
      else syncScrollAnim()
    }
    /* Attached on the first sync (which every mount/reconcile path calls) and
       removed in destroyScrollAnim — NOT registered unconditionally at fragment
       scope, for the ghost-animator reason destroyScrollAnim documents. */
    let scrollAnimEnvWatched = false
    const ensureScrollAnimEnvWatch = () => {
      if (scrollAnimEnvWatched) return
      scrollAnimEnvWatched = true
      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', onScrollAnimEnvironmentChange)
      }
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        scrollAnimMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
        if (typeof scrollAnimMotionQuery.addEventListener === 'function') {
          scrollAnimMotionQuery.addEventListener('change', onScrollAnimEnvironmentChange)
        }
      }
    }
    // Let the page observer declared above re-attach as the app renders.
    scrollAnimSyncHook = syncScrollAnim

    /* ---------- boot loading screen (settings-toggleable, default OFF) ----------
       Recreates the Endfield launcher boot screen: a full-viewport black plate with
       an 8px signal-yellow progress rail down the left edge, a meter group (tick +
       percentage + status line) that rides the fill end, and the centred ENDFIELD
       wordmark. It plays once per page load, then fades out and removes itself.

       Default OFF as requested: a loading plate that covers the app is opt-in, and
       an off switch must cost nothing, so nothing is built or timed until enabled.

       Geometry is not guessed — it is measured off the reference frame (1340x731):
         rail width 8px, fill 57.5% of viewport height at the captured moment,
         meter left edge x=24, tick 4x15px, digits cap-height 28px (~39px Arial),
         status line 15px below the digits in #666.
       Those ratios are reproduced here as em/percentage values so they hold at any
       viewport size. */
    const LOADER_KEY = 'dsh-theme-endfield-loader'
    // Default OFF (=== '1' rather than !== '0'): opt-in, per the request.
    const isLoaderOn = () => prefsGet(LOADER_KEY) === '1'
    let loaderEl = null
    let loaderRaf = null
    let loaderTick = null
    let loaderFuse = null
    let loaderExitTimer = null
    let loaderPlateH = 0
    let loaderMeterH = 0
    // Last-resort hard kill. Deliberately NOT cleared by clearLoaderTimers(): the
    // completion flourish calls that to stop the progress clocks, and this timer has
    // to outlive it so a stalled flourish can still never leave the app covered.
    let loaderKill = null
    let loaderDone = false
    /* The DOMContentLoaded deferral runLoader can install while <body> is still
       missing; the run's dispose effect removes it (removeEventListener is a no-op
       once a { once } listener has fired). */
    let loaderDomReadyPending = null
    const clearLoaderTimers = () => {
      if (loaderRaf !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(loaderRaf)
      loaderRaf = null
      if (loaderTick !== null && typeof clearInterval === 'function') clearInterval(loaderTick)
      loaderTick = null
      if (loaderFuse !== null && typeof clearTimeout === 'function') clearTimeout(loaderFuse)
      loaderFuse = null
      if (loaderExitTimer !== null && typeof clearTimeout === 'function') clearTimeout(loaderExitTimer)
      loaderExitTimer = null
    }
    /** Remove the plate and release every timer/handle it owns. Idempotent. */
    const destroyLoader = () => {
      clearLoaderTimers()
      if (loaderKill !== null && typeof clearTimeout === 'function') clearTimeout(loaderKill)
      loaderKill = null
      if (loaderEl && loaderEl.parentNode) loaderEl.parentNode.removeChild(loaderEl)
      loaderEl = null
      loaderPlateH = 0
      loaderMeterH = 0
      contourResumeAfterLoader()
    }
    /* One boot animation. The progress value is derived from elapsed WALL-CLOCK time,
       never accumulated per frame, so it cannot drift.

       Two clocks drive the same `step`, deliberately:
         requestAnimationFrame — smooth, vsync-aligned updates while the tab paints;
         setInterval           — a coarse fallback that keeps advancing when rAF is
                                 throttled or suspended (background/occluded tab, an
                                 embedded webview, a headless renderer that stops
                                 painting after first paint).
       rAF alone is NOT safe here: when it stalls, a full-screen plate would stay on
       screen forever. Because progress is time-based and `step` is idempotent for a
       given instant, running from both clocks is harmless — whichever fires first
       just renders the current value.

       `loaderFuse` is the last line of defence: a single timeout that force-finishes
       the plate even if both clocks stop, so the app can never stay covered. */
    /* 启动加载动画音. The sound is played by the HOST (lib/audio.js) — the page
       only reports that the plate started, so volume, debounce, the custom-sound
       directory and the slot switch all stay in one place. `audioBootSent` makes
       this exactly once per page load, which is the loader's own contract: the
       预览 button re-runs the plate deliberately and must not re-ring a boot
       sound, and neither must a toggle-on. */
    let audioBootSent = false
    const playBootChime = () => {
      if (audioBootSent) return
      audioBootSent = true
      // Master switch, slot switch and volume are the host's call; the page only
      // avoids the round-trip when the feature is switched off outright.
      if (typeof isAudioOn === 'function' && !isAudioOn()) return
      try {
        previewSlot('boot').catch(() => { /* host bridge absent: boot stays silent */ })
      } catch (e) { /* keep going */ }
    }
    const runLoader = () => {
      // The plate is themed BY this theme: with the master switch off its
      // stylesheet is gone and the plate would render as stray unstyled text in
      // the page flow (the percentage and status rows are real DOM text), so an
      // off switch must not be able to start it — including the settings 预览
      // button and the toggle-on path, which both land here.
      if (!isEnabled()) return
      if (loaderDone || loaderEl !== null) return
      if (typeof document === 'undefined') return
      // The plate is a <body> child. If the client bundle is evaluated before the
      // body exists, defer to DOMContentLoaded instead of silently skipping the
      // animation (loaderDone stays false, so the retry is the real first run).
      if (!document.body) {
        if (typeof document.addEventListener === 'function') {
          /* Kept in a variable the run's dispose effect can remove: a bundle that
             evaluated pre-body and a run disposed before DOMContentLoaded must not
             wire the dead closure back into the page. */
          loaderDomReadyPending = () => { runLoader() }
          document.addEventListener('DOMContentLoaded', loaderDomReadyPending, { once: true })
        }
        return
      }
      loaderDone = true
      playBootChime()
      contourPauseForLoader()

      const el = document.createElement('div')
      el.setAttribute('data-endfield-loader', '')
      // Same translation-proofing as the watermark: every glyph the plate shows is
      // brand/UI chrome drawn from CSS `content` or set as textContent on elements
      // marked notranslate, so "translate this page" cannot rewrite ENDFIELD.
      el.setAttribute('translate', 'no')
      el.setAttribute('lang', 'en')
      el.setAttribute('aria-hidden', 'true')
      el.className = 'notranslate'
      /* Poster layout, following the supplied key-art reference (1184x685).
         The brand block is a LEFT-aligned stack that sits in the right third of
         the plate: kicker, END, FIELD, then a detail cluster and the tagline, all
         sharing one left rhythm line. No localized chip — the reference wordmark is
         latin-only, so every glyph here comes from CSS content() and the plate
         carries no translatable DOM text at all.
         The meter (tick + percent + status) RIDES THE FILL END: its top follows the
         rail's fill height, matching the launcher reference where the readout sits
         just under the leading edge of the yellow bar.
         `-wipe` is the completion flourish: once the rail reaches 100% it expands
         from the rail into a full-screen yellow sweep to the right, then the whole
         plate fades out. It is a separate layer so the sweep can cover the brand
         block and meter without disturbing their layout. */
      el.innerHTML =
        '<div data-endfield-loader-tex></div>' +
        '<div data-endfield-loader-track></div>' +
        '<div data-endfield-loader-fill></div>' +
        '<div data-endfield-loader-meter>' +
        '<span data-endfield-loader-tick></span>' +
        '<span data-endfield-loader-pct></span>' +
        '<span data-endfield-loader-status></span>' +
        '</div>' +
        '<div data-endfield-loader-brand>' +
        '<span data-endfield-loader-kicker></span>' +
        '<span data-endfield-loader-word data-endfield-loader-word1></span>' +
        '<span data-endfield-loader-word data-endfield-loader-word2></span>' +
        '<span data-endfield-loader-detail>' +
        '<span data-endfield-loader-chev></span>' +
        '<span data-endfield-loader-sub></span>' +
        '<span data-endfield-loader-seq></span>' +
        '<span data-endfield-loader-squares>' +
        '<i data-on></i><i data-on></i><i data-on></i><i></i><i></i><i></i>' +
        '<i data-on></i><i data-on></i><i></i><i></i><i></i><i></i>' +
        '</span>' +
        '</span>' +
        '<span data-endfield-loader-tag></span>' +
        '</div>' +
        '<div data-endfield-loader-wipe></div>'
      document.body.appendChild(el)
      loaderEl = el

      const fill = el.querySelector('[data-endfield-loader-fill]')
      const meter = el.querySelector('[data-endfield-loader-meter]')
      const pct = el.querySelector('[data-endfield-loader-pct]')
      const status = el.querySelector('[data-endfield-loader-status]')
      const DURATION = 1750
      const start = (typeof performance !== 'undefined' && typeof performance.now === 'function')
        ? performance.now()
        : Date.now()
      loaderPlateH = el.clientHeight || Math.ceil(el.getBoundingClientRect().height) || 0
      loaderMeterH = meter ? Math.ceil(meter.getBoundingClientRect().height) : 0
      const now = () => ((typeof performance !== 'undefined' && typeof performance.now === 'function') ? performance.now() : Date.now())
      /* Completion sequence, in order:
           WIPE_MS  the rail expands rightward into a full-screen yellow sweep;
           EXIT_MS  the whole plate (yellow included) fades to transparent.
         The fuse below must outlast WIPE_MS + EXIT_MS, or it would tear the plate
         down mid-flourish. */
      const WIPE_MS = 520
      const EXIT_MS = 620
      let finished = false
      /* Play the yellow sweep, then fade out, then remove. Guarded so the two clocks
         plus the fuse can all reach the end without stacking timers, restarting the
         sweep, or double-removing the node.

         Both phases are driven from JS on the same dual-clock/wall-clock basis as
         the progress ramp, NOT from a CSS transition. Measured reason: a CSS
         transition is not a reliable animation primitive in every renderer this
         plate can run in — in the verification renderer a transition declared this
         way emitted no transitionrun/start/end events at all and the computed width
         stayed pinned at its start value indefinitely, which would leave a 10px
         stub on screen instead of a sweep. Driving it here means the flourish
         advances wherever the progress ramp advances, and it stays measurable. */
      const finish = () => {
        if (finished) return
        finished = true
        // Stop the progress clocks but keep the plate: the flourish reuses these
        // handles, so clearLoaderTimers() must not be what tears the node down.
        clearLoaderTimers()
        if (!loaderEl) return
        const el = loaderEl
        const wipeEl = el.querySelector('[data-endfield-loader-wipe]')
        const hasRaf = typeof requestAnimationFrame === 'function'
        const hasTimeout = typeof window !== 'undefined' && typeof window.setTimeout === 'function'
        // Someone who asked for less motion gets the plate gone, not a flourish.
        const reduceMotion = typeof window !== 'undefined'
          && typeof window.matchMedia === 'function'
          && window.matchMedia('(prefers-reduced-motion: reduce)').matches
        if (reduceMotion || (!hasRaf && !hasTimeout)) { destroyLoader(); return }
        el.setAttribute('data-endfield-loader-wiping', '')
        // JS owns opacity from here, so the stylesheet transition must not fight it.
        el.style.transition = 'none'
        const t0 = now()
        const plateW = el.clientWidth || 0
        const RAIL = 10
        let exitMarked = false
        const flourish = () => {
          if (!loaderEl) return
          const elapsed = now() - t0
          // phase 1 — sweep out of the rail across the full width
          const wt = Math.min(1, elapsed / WIPE_MS)
          const eased = 1 - Math.pow(1 - wt, 3)
          if (wipeEl) {
            wipeEl.style.opacity = '1'
            wipeEl.style.width = (RAIL + eased * Math.max(0, plateW - RAIL)).toFixed(1) + 'px'
          }
          // phase 2 — fade the whole plate, yellow included
          const fadeMs = elapsed - WIPE_MS
          if (fadeMs > 0) {
            if (!exitMarked) { exitMarked = true; el.setAttribute('data-endfield-loader-exit', '') }
            el.style.opacity = Math.max(0, 1 - fadeMs / EXIT_MS).toFixed(3)
          }
          if (elapsed >= WIPE_MS + EXIT_MS) { destroyLoader(); return }
          loaderRaf = hasRaf ? requestAnimationFrame(flourish) : null
        }
        // First frame synchronously so the sweep never starts from a blank frame.
        flourish()
        if (typeof setInterval === 'function') loaderTick = setInterval(flourish, 30)
        if (hasTimeout) loaderExitTimer = window.setTimeout(destroyLoader, WIPE_MS + EXIT_MS + 400)
      }
      const step = () => {
        if (finished || !loaderEl) return
        const t = Math.min(1, (now() - start) / DURATION)
        // easeOutCubic: quick climb, gentle settle onto 100%.
        const eased = 1 - Math.pow(1 - t, 3)
        const value = Math.round(eased * 100)
        const shown = value + '%'
        if (fill) fill.style.height = (eased * 100).toFixed(2) + '%'
        if (pct && pct.textContent !== shown) pct.textContent = shown
        if (status) {
          const label = value < 45 ? 'Connecting...' : (value < 99 ? 'Updating...' : 'Ready')
          if (status.textContent !== label) status.textContent = label
        }
        /* Meter follows the fill's leading edge, driven by the SAME eased value so
           the bar and its readout can never disagree. Positioned in px and clamped:
           the group is ~90px tall, so a raw percentage would push it off the bottom
           of the screen as the fill nears 100%. GAP keeps the tick just below the
           leading edge (per the reference, the readout trails the edge). Measure
           after updating the text: the initial empty meter is much shorter than the
           completed percentage/status group and would otherwise make 100% overflow.
           Keep extra room below the line box because the percentage uses a compact
           line-height and its glyphs can paint below that box. */
        if (meter) {
          const SAFE_BOTTOM = 64
          if (value >= 100) {
            /* Anchor the completed readout from the bottom. At this point the
               percentage and status have their final font metrics, so bottom
               anchoring is more reliable than clamping a cached top position. */
            meter.style.setProperty('top', 'auto', 'important')
            meter.style.setProperty('bottom', SAFE_BOTTOM + 'px', 'important')
          } else {
            meter.style.removeProperty('bottom')
            meter.style.removeProperty('top')
            const plateRect = el.getBoundingClientRect()
            loaderMeterH = Math.ceil(meter.getBoundingClientRect().height)
            const GAP = 10
            const raw = eased * (plateRect.height || loaderPlateH) + GAP
            const maxTop = Math.max(0, (plateRect.height || loaderPlateH) - loaderMeterH - SAFE_BOTTOM)
            meter.style.top = Math.min(raw, maxTop).toFixed(1) + 'px'
            /* Use the rendered rectangle as the final authority. Font metrics and
               fractional viewport sizes can make the line box differ from the
               cached height, especially in a narrow window. Correct any remaining
               overflow instead of allowing the readout to be clipped. */
            const meterRect = meter.getBoundingClientRect()
            const allowedBottom = plateRect.bottom - SAFE_BOTTOM
            if (meterRect.bottom > allowedBottom) {
              const currentTop = parseFloat(meter.style.top) || 0
              meter.style.top = Math.max(0, currentTop - meterRect.bottom + allowedBottom).toFixed(1) + 'px'
            }
          }
        }
        if (t >= 1) {
          el.setAttribute('data-endfield-loader-complete', '')
          // Hold the completed frame for a beat so 100% is actually readable.
          if (typeof window !== 'undefined' && typeof window.setTimeout === 'function') {
            if (loaderExitTimer === null) loaderExitTimer = window.setTimeout(finish, 220)
          } else finish()
          return
        }
        loaderRaf = (typeof requestAnimationFrame === 'function') ? requestAnimationFrame(step) : null
      }
      // Paint the first frame synchronously: the plate must never flash at 0%/empty.
      step()
      // Clock 2: coarse fallback that survives rAF throttling.
      if (typeof setInterval === 'function') loaderTick = setInterval(step, 60)
      if (typeof window !== 'undefined' && typeof window.setTimeout === 'function') {
        // Fuse: if both progress clocks stall, force the completion sequence.
        loaderFuse = window.setTimeout(() => { finished = false; finish() }, DURATION + 1600)
        // Hard kill: covers the flourish itself stalling (a suspended tab can hold a
        // CSS transition indefinitely). Outlasts fuse + wipe + fade, then removes the
        // node unconditionally, so the app can never stay covered.
        loaderKill = window.setTimeout(destroyLoader, DURATION + 1600 + WIPE_MS + EXIT_MS + 400)
      } else if (loaderRaf === null && loaderTick === null) {
        destroyLoader()
      }
    }

    /* The first authoritative settings section can land AFTER apply() has run (the
       Host serves it over the wire), and until it does every prefsGet falls back
       to the schema default — for the loader that default is '0' ("default off"),
       so the boot-time call in apply() is a silent no-op and the plate never plays
       however the user has it stored. That is the whole "the startup animation
       stopped appearing" symptom, and it is invisible to any test whose fixture
       scope answers 'ready' from the first synchronous read.

       This closes the window. The store calls it once, on the first real section
       of the page load — which IS the "once per page load" moment the boot-time
       call is trying to hit — and the guards below keep every other case out:
         - a section that changes LATER (another window, a reverting host) never
           reaches here at all, because the store fires this hook only once;
         - a plate already played or mid-play is left alone;
         - a user who has answered this question in-session (the settings toggle)
           outranks a section that was still in flight when they answered it. What
           enforces that is prefsGetValue overlaying prefsLocalEdited, so
           isLoaderOn() already reads the session value; the prefsEdited check
           below merely pins the same intent at this call site instead of leaning
           on the overlay's internals. The plain 预览 button needs neither guard:
           runLoader() sets loaderDone the instant it starts. */
    onPrefsSettled = () => {
      if (loaderDone || loaderEl !== null) return
      if (prefsEdited.has('loader')) return
      if (!isEnabled()) return
      if (!isLoaderOn()) return
      runLoader()
    }

    /* ---------- 雷霆大字 (娱乐模式, default OFF) ----------
       A task-boundary announcement: when a turn starts, 「任务开始」 slams into the
       middle of the screen in heavy white type; when it ends, 「任务完成」 does the
       same. Each stays for exactly 3s and removes itself.

       WHERE THE SIGNAL COMES FROM. This is turn-level state, not tool-level, so it
       reads the ONE authoritative bit: ConversationSnapshot.running on the current
       session (@deepseek-ai/dsh-client-runtime — the same field the app's own
       turn-status label and stop button switch on). No DOM sniffing: the class
       hashes those surfaces carry are not a contract, and a spinner appearing is
       not the same event as a turn starting.

       Reached through ctx.get('sessions'), NOT inject: the theme must still mount
       when the sessions service is absent (the in-process settings tests supply a
       ctx with only theme/slots), and a missing service means "no announcements",
       not "no theme".

       EDGES, NOT LEVELS. Only a false->true / true->false transition announces. The
       first readable value of a session is recorded as a BASELINE and stays silent,
       which is what stops 「任务开始」 from firing merely because the user switched
       into a session that was already running. */
    const THUNDER_KEY = 'dsh-theme-endfield-thunder'
    /* The slam-in animation is its OWN switch, default OFF — same shape as
       等高线背景 → 动态等高线: the layer is one decision, animating it is another.
       With it off the word still appears instantly, holds 3s and leaves; only the
       scale punch and the fade are dropped. */
    const THUNDER_ANIM_KEY = 'dsh-theme-endfield-thunder-anim'
    /* 播报词：默认值仍是这两句，自定义字段留空即沿用它们——升级不会改变任何人
       的界面，清空输入框也就等于恢复默认。 */
    const THUNDER_START = '任务开始'
    const THUNDER_DONE = '任务完成'
    const THUNDER_START_TEXT_KEY = 'dsh-theme-endfield-thunder-start-text'
    const THUNDER_DONE_TEXT_KEY = 'dsh-theme-endfield-thunder-done-text'
    /* 大字下方的字母行——**跟着这张板走，但仍然不是可编辑字段**。
       它不写死成同一个串：开始与完成各有一个内置落款，播报词本身若是一串
       拉丁字母（用户把大字改成英文时），就取那串词做落款——上面写什么，下面
       就是它的大写字形，两行才像同一块板上的东西。
       为什么仍然不给输入框：这行用萨卡兹字形渲染，字形只与 A-Z / 0-9 一一对应，
       而游戏里这类串本身也多是装饰性直替。让用户直接填，等于把「这串字读作
       什么」这个项目自己都答不出的问题丢给别人；跟随大字则是可验证的——下面
       永远是上面的字形化，不是另一句需要翻译的话。 */
    const THUNDER_FOOTER_START = 'MISSION START'
    const THUNDER_FOOTER_DONE = 'MISSION COMPLETE'
    /* 落款比大字多一档余量：拉丁串转大写后最容易撞上的是窄屏换行，18 个字符位
       在最小字号下仍能放进 88vw（样式表里是同一条 nowrap 规则）。 */
    const THUNDER_FOOTER_LIMIT = 18
    const THUNDER_TEXT_LIMIT = 24
    const clampText = (value, limit) => Array.from(value).slice(0, limit).join('')
    /**
     * One announcement word, custom or shipped.
     *
     * Read at the moment the word is shown, never cached at apply() time: the
     * settings field writes the pref and the next task boundary uses it, with no
     * reload and no second source of truth for the default.
     *
     * @param key - the pref key holding the custom text.
     * @param fallback - the shipped word, used when the field is blank.
     */
    const thunderWord = (key, fallback) => {
      const raw = prefsGet(key)
      if (typeof raw !== 'string') return fallback
      const text = raw.trim()
      return text === '' ? fallback : clampText(text, THUNDER_TEXT_LIMIT)
    }
    const thunderStartWord = () => thunderWord(THUNDER_START_TEXT_KEY, THUNDER_START)
    const thunderDoneWord = () => thunderWord(THUNDER_DONE_TEXT_KEY, THUNDER_DONE)
    /**
     * The letter line that goes under one announcement word.
     *
     * A Latin word is used AS the footer — uppercased, punctuation dropped — so the
     * two lines always belong to each other: `DEPLOY` up top means `DEPLOY` below,
     * in Sarkaz glyphs. A Chinese word (the shipped default, and the common custom
     * case) cannot be transcribed — the font maps glyphs to A-Z/0-9 only — so it
     * falls back to the built-in caption for that kind of plate.
     *
     * The whole word must be printable ASCII, not merely contain some: 「开工 v2」
     * would otherwise produce a two-character footer that reads as a typo. Falling
     * back is the honest outcome there, and it keeps the rule one sentence long.
     *
     * @param word - the announcement word actually being shown.
     * @param fallback - the built-in caption for this kind of plate.
     */
    const thunderFooter = (word, fallback) => {
      if (typeof word !== 'string' || !/^[\x20-\x7E]+$/.test(word)) return fallback
      const latin = word.toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
      if (latin === '') return fallback
      return clampText(latin, THUNDER_FOOTER_LIMIT)
    }
    // Hold time, per the request: visible for 3s, then gone.
    const THUNDER_MS = 3000
    // Default OFF (=== '1' rather than !== '0'): opt-in, like the boot animation.
    const isThunderOn = () => prefsGet(THUNDER_KEY) === '1'
    // Default OFF for the same reason, and read independently of the parent switch.
    const isThunderAnimOn = () => prefsGet(THUNDER_ANIM_KEY) === '1'
    /* The OS preference still wins over an enabled animation switch, exactly as
       contourWantsAnim() does for the contour sheet. Checked live rather than
       cached, so changing the OS setting takes effect on the next announcement. */
    const thunderWantsAnim = () => isThunderAnimOn() && !prefersReducedMotion()
    let thunderEl = null
    let thunderTimer = null
    // Detaches the click-to-dismiss listener; null when none is armed.
    let thunderDismiss = () => {}
    /** Remove the plate and release its timer and listener. Idempotent. */
    const destroyThunder = () => {
      if (thunderTimer !== null && typeof clearTimeout === 'function') clearTimeout(thunderTimer)
      thunderTimer = null
      /* Detach BEFORE removing the node, and reset the handle first so the listener
         calling back into here cannot re-enter this line. */
      const detach = thunderDismiss
      thunderDismiss = () => {}
      detach()
      if (thunderEl && thunderEl.parentNode) thunderEl.parentNode.removeChild(thunderEl)
      thunderEl = null
    }
    /* Announce one word. A second call inside the 3s window REPLACES the first
       (turn/end immediately followed by a queued turn/start is a real sequence), so
       the node is rebuilt rather than reused — that restarts the CSS animation,
       which merely re-setting textContent would not.

       `caption` is the fallback letter line, not the final one: the plate derives its
       footer from the word it is about to draw (see thunderFooter), so a caller only
       has to say which KIND of plate this is. */
    const showThunder = (text, caption) => {
      if (!isEnabled() || !isThunderOn()) return
      if (typeof document === 'undefined' || !document.body) return
      destroyThunder()
      const el = document.createElement('div')
      el.setAttribute('data-endfield-thunder', '')
      // Pure decoration over content the user is already reading: never announced,
      // never hit-tested (pointer-events:none lives in the stylesheet).
      el.setAttribute('aria-hidden', 'true')
      /* No animation: the word appears at full size and full opacity, holds, then is
         removed by the timer below. Two independent reasons land on this same static
         path — the animation switch being off (the default) and the OS asking for
         reduced motion — so both go through thunderWantsAnim(). */
      if (!thunderWantsAnim()) el.setAttribute('data-endfield-thunder-still', '')
      const word = document.createElement('span')
      word.setAttribute('data-endfield-thunder-word', '')
      word.textContent = text
      el.appendChild(word)
      /* 底部字母行：装饰签名，内容由大字派生（见 thunderFooter）。独立节点而不是
         并进 word.textContent，否则它会继承大字那条 clamp(44px, 13vw, 176px)，
         变成第二行铺满屏幕的字。 */
      const line = document.createElement('span')
      line.setAttribute('data-endfield-thunder-footer', '')
      line.textContent = thunderFooter(text, caption)
      el.appendChild(line)
      document.body.appendChild(el)
      thunderEl = el
      /* CLICK ANYWHERE TO DISMISS EARLY, without waiting out the 3s.

         Listening on the DOCUMENT rather than on the plate is the whole point. The
         plate is pointer-events:none on purpose (it is a caption laid over text the
         user may be mid-sentence in, not a modal), and making it clickable would turn
         it into a full-screen click-eater for 3 seconds: the dismissing click would
         be swallowed instead of reaching whatever the user actually aimed at. With a
         document listener the click BOTH dismisses the word and lands normally, so
         clicking blank space costs nothing and clicking a control still works.

         pointerdown, not click, for two reasons: it covers mouse/touch/pen in one
         event, and it fires on press so the word disappears the instant the user
         acts. It also cannot self-dismiss when 预览 triggers this from a button's
         click handler — that interaction's pointerdown has already been dispatched
         before this listener exists, and a later click event does not re-fire it.

         Capture phase so an app handler calling stopPropagation cannot make the word
         undismissable. */
      if (typeof document.addEventListener === 'function' && typeof document.removeEventListener === 'function') {
        const onPointerDown = () => { destroyThunder() }
        document.addEventListener('pointerdown', onPointerDown, true)
        thunderDismiss = () => { document.removeEventListener('pointerdown', onPointerDown, true) }
      }
      // No timer available (a stripped test host) must not leave the plate up.
      if (typeof setTimeout === 'function') thunderTimer = setTimeout(destroyThunder, THUNDER_MS)
      else destroyThunder()
    }

    /* Resolved LAZILY, never cached at apply() time. The web boot mounts every
       plugin row concurrently (`Promise.all` over the manifest in dsh-web-frontend)
       and this theme declares no `inject`, so apply() can legitimately run before
       dsh-client-runtime has provided `sessions`. A one-shot `const sessions =
       ctx.get('sessions')` here would capture undefined for the whole session and
       the feature would be permanently dead depending on load order — the exact
       kind of race that only shows up on a slow or cold page load.

       Declaring inject: ['sessions'] is the other valid fix, but it would put the
       WHOLE THEME into cordis' pending state until that service appears, which
       would delay the token/stylesheet mount that everything else here depends on.
       A theme must paint even if the announcement feature never gets its service,
       so the lookup is deferred instead and re-tried on the retry timer below. */
    const getSessions = () => {
      const s = ctx.get('sessions')
      return (s === undefined || s === null) ? undefined : s
    }
    let thunderUnsubList = null
    let thunderUnsubSession = null
    let thunderRebindTimer = null
    /* Retry budget for thunderRebind, bounded like every other retry in this
       file (rebindPrefs 40, settle watch 20): a permanently absent sessions
       service must not leave a 120 ms poll running for the life of the page. The
       budget is two-phase — 100 fast tries (~12s) for the ordinary cold boot, then
       a slow phase (one service probe every 5s, bounded) for the runtime that
       arrives later than that, e.g. on a slow mirror. Once a service IS seen the
       counter resets, so a later service loss gets a fresh budget. */
    let thunderRebindAttempts = 0
    /* Two-phase shape of the budget above: ~12s of fast tries, then up to twenty
       more minutes of one cheap ctx.get probe every 5s. */
    const THUNDER_REBIND_FAST_LIMIT = 100
    const THUNDER_REBIND_SLOW_MS = 5000
    const THUNDER_REBIND_SLOW_END = 340
    let thunderWatchedId = null
    // null = nothing readable observed yet, so the next value is a baseline.
    let thunderLastRunning = null
    /** The running bit of one session face, or null when it cannot be read. */
    const thunderReadRunning = (face) => {
      try {
        const snap = face.getSnapshot()
        if (snap === null || typeof snap !== 'object') return null
        return snap.running === true
      } catch (e) {
        return null
      }
    }
    const thunderDetach = () => {
      if (thunderUnsubSession !== null) {
        try { thunderUnsubSession() } catch (e) { /* already torn down */ }
        thunderUnsubSession = null
      }
      thunderWatchedId = null
      thunderLastRunning = null
    }
    /** Subscribe to selection changes once; idempotent. */
    const thunderSubscribeList = (sessions) => {
      if (thunderUnsubList !== null) return
      let unsub = null
      try { unsub = sessions.list.subscribe(() => { thunderRebind() }) } catch (e) { unsub = null }
      thunderUnsubList = (typeof unsub === 'function') ? unsub : null
    }
    /* WHICH session the user is looking at.
       The list snapshot used to carry a `current` session id, and this file read it.
       Newer Controllers deliberately moved view selection out of themselves — the
       list state is { ids, byId, phase, projectionsBySession } and the contract says
       outright that "view selection remains outside the Controller" — so `current`
       is simply gone there. The old read therefore resolved to undefined, the watch
       bailed out, and the announcement went permanently silent: the whole feature
       looked switched on in settings while nothing ever fired.
       The runtime's own answer is the `mainView` retention count. The workspace main
       view retains whatever it displays with
       `sessions.retain(target, { source: 'mainView' })`, and every shipped package
       that needs "the current session" resolves it with exactly this scan
       (ui-session, ui-layout, ui-workspace, ui-settings-general, ui-cordis,
       ui-agent-preset, ui-open-in-app). Selection changes reach us as ordinary list
       publishes — the Controller copies the retention record onto the row
       (`publishRetention` -> `list.set`), so switching sessions re-runs this scan
       through the subscription below, with no polling of our own.
       `snap.current` is kept as a fallback so a host that still publishes it keeps
       working; both shapes are covered by test/thunder-edges.test.js. */
    const thunderCurrentId = (snap) => {
      const byId = snap.byId
      if (byId !== null && typeof byId === 'object') {
        const ids = Object.keys(byId)
        for (let i = 0; i < ids.length; i += 1) {
          const row = byId[ids[i]]
          if (row === null || typeof row !== 'object') continue
          const kept = row.retainedBy
          if (kept !== null && typeof kept === 'object' && (kept.mainView ?? 0) > 0) return ids[i]
        }
      }
      const legacy = snap.current
      return (typeof legacy === 'string' || typeof legacy === 'number') ? legacy : undefined
    }
    /* Follow the CURRENT session. `sessions.list` publishes the selection, and the
       runtime's own list subscriber (registered at construction, so it runs first)
       stages the session that makes binding() resolve. A miss here is therefore
       ordinary timing rather than an error, so it retries on a short timer instead
       of giving up — that single deferred retry is also what covers the very first
       reconcile during boot, before any session is staged. */
    const thunderRebind = () => {
      const sessions = getSessions()
      if (thunderRebindTimer !== null && typeof clearTimeout === 'function') clearTimeout(thunderRebindTimer)
      thunderRebindTimer = null
      /* Service not there yet: keep retrying rather than giving up for good, since
         the only reason to be here is that the feature is switched on — fast tries
         first, then a slow probe cadence, both bounded (see the budget note). */
      if (sessions === undefined) {
        if (thunderRebindAttempts >= THUNDER_REBIND_SLOW_END) {
          dbg('thunder rebind gave up: no sessions service after', thunderRebindAttempts, 'tries')
          return
        }
        thunderRebindAttempts += 1
        if (typeof setTimeout === 'function') {
          thunderRebindTimer = setTimeout(thunderRebind,
            thunderRebindAttempts > THUNDER_REBIND_FAST_LIMIT ? THUNDER_REBIND_SLOW_MS : 120)
        }
        return
      }
      thunderRebindAttempts = 0
      // The list subscription may have been skipped earlier (no service then), so
      // attach it as soon as one exists.
      thunderSubscribeList(sessions)
      let snap = null
      try {
        snap = sessions.list.getSnapshot()
      } catch (e) {
        // Unreadable list: leave the previous watch exactly as it is. A flaky read
        // must not be mistaken for "the user left this session".
        return
      }
      const id = (snap === null || typeof snap !== 'object') ? undefined : thunderCurrentId(snap)
      if (id === undefined || id === null) {
        /* Nothing on screen to announce. This is a WAITING state rather than a
           failure, and the difference matters: the old code treated it as final, so
           a list that had no current session at boot never recovered. The main view
           retains its session when it gets one, that retention lands in the list, and
           the subscription attached above comes straight back here — so we simply
           wait, keeping no timer. The one case that needs the timer is a list
           subscription that could not be attached at all, because then no future
           publish can ever reach us. */
        thunderDetach()
        if (thunderUnsubList === null) {
          if (thunderRebindAttempts >= 100) {
            dbg('thunder rebind gave up: no current session and no list subscription')
            return
          }
          thunderRebindAttempts += 1
          if (typeof setTimeout === 'function') thunderRebindTimer = setTimeout(thunderRebind, 120)
        }
        return
      }
      /* Already watching this one: skip the detach/resubscribe churn. `sessions.list`
         publishes for every unrelated reason (a title change, a job row, a sidebar
         refresh), and rebinding on each one would tear down and re-add the same
         subscription constantly.

         Deliberately NOT claimed as an edge-correctness guard: the reseed would be
         synchronous, so `running` cannot change inside the gap and the baseline
         would land on the value it already held. Verified by removing this line —
         the edge assertions still pass. It is a cost guard, and it is honest about
         being one. */
      if (id === thunderWatchedId && thunderUnsubSession !== null) return
      thunderDetach()
      let face = null
      try {
        const binding = sessions.binding(id)
        if (binding !== undefined && binding !== null) face = binding.session
      } catch (e) {
        face = null
      }
      if (face === null || typeof face.subscribe !== 'function' || typeof face.getSnapshot !== 'function') {
        if (thunderRebindAttempts >= 100) {
          dbg('thunder rebind gave up: session face never became bindable for', id)
          return
        }
        thunderRebindAttempts += 1
        if (typeof setTimeout === 'function') thunderRebindTimer = setTimeout(thunderRebind, 120)
        return
      }
      thunderRebindAttempts = 0
      thunderWatchedId = id
      thunderLastRunning = thunderReadRunning(face)
      let unsub = null
      try {
        unsub = face.subscribe(() => {
          const next = thunderReadRunning(face)
          if (next === null || next === thunderLastRunning) return
          const prev = thunderLastRunning
          thunderLastRunning = next
          // First readable value is the baseline, not an edge — see the note above.
          if (prev === null) return
          showThunder(next ? thunderStartWord() : thunderDoneWord(),
            next ? THUNDER_FOOTER_START : THUNDER_FOOTER_DONE)
        })
      } catch (e) {
        unsub = null
      }
      thunderUnsubSession = (typeof unsub === 'function') ? unsub : null
      if (thunderUnsubSession === null) thunderWatchedId = null
    }
    const thunderStopWatch = () => {
      if (thunderRebindTimer !== null && typeof clearTimeout === 'function') clearTimeout(thunderRebindTimer)
      thunderRebindTimer = null
      thunderRebindAttempts = 0
      if (thunderUnsubList !== null) {
        try { thunderUnsubList() } catch (e) { /* already torn down */ }
        thunderUnsubList = null
      }
      thunderDetach()
    }
    /* Switched off costs nothing: no subscription, no timer, no plate. This mirrors
       the contour layer's rule — an off switch must not leave a listener behind that
       wakes on every streamed token just to return early. */
    const syncThunder = () => {
      if (!(isEnabled() && isThunderOn())) {
        thunderStopWatch()
        destroyThunder()
        return
      }
      // thunderRebind() resolves the service itself and re-arms its own retry, so
      // there is nothing to check here — being switched on is the whole condition.
      thunderRebind()
    }

    /* ---------- 需要你回应 watcher ----------
       A coarse poll rather than a MutationObserver. The reason is the failure mode
       rather than the cost: an observer watching a container that the app later
       replaces (or an anchor that renders before `document.body` exists) stops
       delivering and cannot tell anyone, while a poll that asks "is a confirmation
       box on screen?" keeps working through any re-render, and its only symptom is
       up to `AUDIO_ATTENTION_POLL_MS` of latency — imperceptible for a chime.

       The edge is "a box is on screen after a moment where none was". A box that
       stays open does not re-report, so a forgotten dialog cannot beep forever; and
       a re-render that briefly drops the node and puts it back would re-report, so
       the poll is deliberately slower than a React remount. Whatever still slips
       through lands on the host's per-slot debounce, which is the backstop for
       every path. */
    /* Detection is edge-triggered on a MutationObserver, with a slow poll as the
       backstop. The first version polled alone at 400ms, which stacked its
       worst-case latency on top of the ~200-400ms it takes the host to cold-start
       the player process — the user measured the total as "a bit delayed". The
       observer cuts the first term to roughly one animation frame; the poll stays
       because an observer bound to a container the app later replaces would stop
       delivering silently, and a poll cannot. Its period is deliberately longer
       than a React remount, so a re-render that briefly drops and re-adds the node
       cannot register as two separate boxes. */
    const AUDIO_ATTENTION_POLL_MS = 1000
    /* The app mutates the DOM continuously while a turn streams, so a mutation
       cannot run the query on its own frame: it only schedules one. Coalescing on
       the next frame keeps the check off the render path and collapses a burst of
       mutations into a single look. */
    let audioAttentionTimer = null
    let audioAttentionObserver = null
    let audioAttentionFrame = null
    let audioAttentionKind = null
    /* Attach the observer exactly once per watch, retrying until <body> exists:
       a first sync that ran pre-body used to start the interval with no observer
       and every later sync short-circuited on the running timer, leaving that page
       load on the 1s poll forever. The tick is the retry point. */
    const audioAttentionEnsureObserver = () => {
      if (audioAttentionObserver !== null) return
      if (typeof MutationObserver !== 'function' || typeof document === 'undefined' || !document.body) return
      audioAttentionObserver = new MutationObserver(audioAttentionSchedule)
      try {
        audioAttentionObserver.observe(document.body, { childList: true, subtree: true })
      } catch (e) {
        audioAttentionObserver = null
      }
    }
    const audioAttentionTick = () => {
      try {
        audioAttentionEnsureObserver()
        const kind = detectPendingInteraction()
        if (kind === null) {
          audioAttentionKind = null
          return
        }
        if (kind === audioAttentionKind) return
        audioAttentionKind = kind
        if (!isAudioOn()) return
        reportAttention(kind)
      } catch (e) { /* never let the watcher break the page */ }
    }
    /** Collapse a burst of mutations into one look on the next frame. */
    const audioAttentionSchedule = () => {
      if (audioAttentionFrame !== null) return
      if (typeof requestAnimationFrame !== 'function') {
        audioAttentionTick()
        return
      }
      audioAttentionFrame = requestAnimationFrame(() => {
        audioAttentionFrame = null
        audioAttentionTick()
      })
    }
    const syncAudioAttentionWatch = () => {
      const wanted = isEnabled() && isAudioOn()
      if (wanted && audioAttentionTimer === null && typeof setInterval === 'function') {
        audioAttentionKind = null
        audioAttentionTimer = setInterval(audioAttentionTick, AUDIO_ATTENTION_POLL_MS)
        audioAttentionEnsureObserver()
        audioAttentionTick()
      } else if (!wanted && audioAttentionTimer !== null) {
        stopAudioAttentionWatch()
      }
    }
    const stopAudioAttentionWatch = () => {
      if (audioAttentionTimer !== null && typeof clearInterval === 'function') clearInterval(audioAttentionTimer)
      audioAttentionTimer = null
      if (audioAttentionObserver !== null) {
        try { audioAttentionObserver.disconnect() } catch (e) { /* already gone */ }
        audioAttentionObserver = null
      }
      if (audioAttentionFrame !== null) {
        if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(audioAttentionFrame)
        audioAttentionFrame = null
      }
      audioAttentionKind = null
    }
    // Exposed so the watcher test can drive the mutation path (the observer's own
    // callback in a browser) without a real MutationObserver.
    module.exports.__attentionCheck = audioAttentionTick
    module.exports.__attentionSchedule = audioAttentionSchedule

    /* ---------- 顶部余额胶囊 ----------
       A fixed capsule at the top center of the frame showing the account
       balance AND the API's peak/off-peak pricing window, styled after the
       Endfield HUD plate: dark pill, currency + big tnum number, a small
       countdown to the next window edge, the elapsed-window percentage pushed
       to the right, and the accent-yellow round badge.

       WHY A HOST ROUTE. Only Host consumers can obtain the request credential
       the account service needs, so the page cannot query the balance itself —
       it polls /theme-endfield/balance (index.js registerBalanceBridge) and
       renders whatever arrives. A failed or empty answer keeps the last known
       numbers on screen instead of flashing an error state; a 60s poll keeps a
       drifted display within a minute of the truth at the cost of one cheap
       local request.

       WHY THE PRICING WINDOW IS COMPUTED LOCALLY. No host service exposes the
       schedule (deepseekAccount carries balance only), and the published rule
       is fixed wall-clock: Beijing time Mon-Fri 9:00-12:00 and 14:00-18:00 are
       PEAK (高峰), everything else — evenings, nights, weekends, statutory
       holidays — is OFF-PEAK (低谷) at half price. The holiday half of that
       sentence needs a calendar, so this file carries one transcribed from the
       State Council notices (BALANCE_HOLIDAY_NOTICES) instead of guessing; the
       capsule says "已过/剩余", not "what you will pay". A 1s tick keeps the
       countdown honest to the second.

       WHY RAW DOM, NOT A SLOT COMPONENT. Every other floating surface in this
       theme (thunder plate, watermark) is a plain fixed element owned by
       lifecycle code this file already has — mount/unmount/sync/reconcile —
       and a slot registration would hand the frame's React tree a component
       that must survive re-roots this theme does not control. The capsule is
       static once painted (only text nodes change), so raw DOM loses nothing.
       It is NOT clickable and NOT interactive: pointer-events:none, like the
       thunder plate, so it can never eat a click aimed at the header behind it. */
    const BALANCE_KEY = 'balanceCapsule'
    const isBalanceCapsuleOn = () => prefsGet(BALANCE_KEY) === '1'
    /* What the credits mode's RIGHT-hand percentage slot reads: 已用xx% (the
       plugin's own badge reading) or 剩余xx%. Anything other than 'used' reads as
       'remaining' — the preference is a two-literal choice, stored as exactly one
       of them, and 'remaining' is the default the field ships with. */
    const CREDIT_DISPLAY_KEY = 'creditDisplay'
    const readCreditDisplay = () => (prefsGet(CREDIT_DISPLAY_KEY) === 'used' ? 'used' : 'remaining')
    let balanceEl = null
    let balanceTimer = null
    let balancePollTimer = null
    let balanceBusy = false
    /* ---------- 防遮挡（sidebar 展开 / 鼠标靠近）运行时状态 ----------
       balanceShadeEl 是被监听的布局列（左侧 `_sidebarCol`，靠边停靠时换成
       `_rightbarCol`），null 表示尚未发现或胶囊不在 DOM。观察器只在胶囊存在时
       挂着，destroy 时一并断开。鼠标判定用「指针在胶囊中线 160px 竖带内且不
       高于胶囊顶」——低频 mousemove 上用矩形测试，比逐帧 closest() 便宜。 */
    let balanceSidebarRo = null
    let balanceSidebarMo = null
    let balanceShadeEl = null
    let balanceSidebarOpen = false
    let balanceHoverHide = false
    let balanceHideRaf = 0
    // Non-zero while the brand pose is up: the wall-clock moment it was raised.
    let balanceBootAt = 0
    // Set by the first completed fetch, answer or not.
    let balanceBootAnswered = false
    /* Channel-credit state. `provider` is the provider the LAST successful
       directory read named (null = DeepSeek / unknown -> wallet display);
       `creditsBusy` guards the usage.badge round-trip the way balanceBusy
       guards the wallet fetch; `creditsUnsub` detaches the model-directory
       subscription on destroy. */
    let creditProvider = null
    let creditProviderResolved = false
    let creditsBusy = false
    let creditsUnsub = null
    let creditsRebindTimer = null
    let creditsRebindAttempts = 0
    /* Rate limiting the usage.badge calls. Two refresh paths feed creditsApply
       — the shared 60s poll and every model-directory publish — and without a
       client-side floor both would fire an RPC each time. The host badge cache
       (TTL 120s) would absorb some of it, but the plugin's own badge polls at
       the same endpoint too, so the theme keeps its own 5-minute floor: a
       credit number is a slowly-moving quantity and the capsule is a glance.
       A channel SWITCH bypasses the floor (the number must follow the switch
       immediately); a failed fetch retries after 30s instead of the full
       floor, because failure answers are cached by the host for only 15s. */
    const CREDITS_MIN_INTERVAL_MS = 5 * 60 * 1000
    const CREDITS_FAILURE_RETRY_MS = 30000
    let creditLastFetchAt = 0
    // The directory store currently subscribed; a new session hands us a new
    // store, which is what re-arms the watch in creditsRefresh.
    let creditsWatchedStore = null

    /* Whether the brand pose plays at all. Reduced motion gets the settled
       capsule immediately — the animation is decoration, the balance is not. */
    const isBalanceBootAnimated = () =>
      typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

    /* ---------- 防遮挡：状态合成与观察器 ----------
       胶囊的隐藏态由两个独立原因合成（sidebar 展开有占位条常驻、指针靠近是
       瞬时的），各自带设置页开关：balanceShadeApply() 在落盘前把两个原因
       与各自开关相与，balanceShadeReason() 仍保留「原始原因合成」语义。
       会话与遮挡无关，重新渲染会话时布局列节点可能被 React 重挂——所以
       sidebarCol 缩放突变时由 ResizeObserver 自己重找目标（isConnected 守卫）。 */
    const BALANCE_SIDEBAR_PROBE_ATTR = 'data-endfield-balance-sidebar-probe'
    /* 每次判定都重读偏好（isBalanceSidebarHideOn / isBalanceHoverHideOn）：
       设置页的开关是低频写入、判定是低频事件（列宽变化 / mousemove），重读
       让开关即时生效而无需重建胶囊。开关刚关掉时残留的隐藏态由开关处理器
       里的 balanceShadeApply() 同帧清除。 */
    const balanceShadeReason = () => (balanceSidebarOpen || balanceHoverHide ? true : false)
    const balanceShadeApply = () => {
      if (balanceEl === null) return
      const wantHide = (isBalanceSidebarHideOn() && balanceSidebarOpen)
        || (isBalanceHoverHideOn() && balanceHoverHide)
      if (wantHide) balanceEl.setAttribute('data-endfield-balance-shade', '')
      else balanceEl.removeAttribute('data-endfield-balance-shade')
    }
    /* 在整份 DOM 里找当前布局的侧栏列。两个后缀在客户端 UI 里唯一属于布局
       frame（`_centerCol`/`_sidebarCol`/`_rightbarCol`），位置选择决定盯哪根：
       居中盯左栏（DSH 左栏是常驻 push 布局），靠右盯右栏。 */
    const balanceSidebarSelector = () => {
      const pos = readBalanceCapsulePosition()
      return pos === 'right'
        ? '[class$="_rightbarCol"], [class*="_rightbarCol "]'
        : '[class$="_sidebarCol"], [class*="_sidebarCol "]'
    }
    const balanceFindSidebarCol = () => {
      if (typeof document === 'undefined' || !document.querySelector) return null
      try {
        const nodes = document.querySelectorAll(balanceSidebarSelector())
        for (let i = 0; i < nodes.length; i++) {
          const node = nodes[i]
          if (node && typeof node.isConnected === 'boolean' ? node.isConnected : true) return node
        }
      } catch (e) { /* selector 引擎不可用时不遮挡判定退化为关闭 */ }
      return null
    }
    /* 列宽是否越过「展开」阈值。收起后的占位列仍有渲染宽度（骨架/图标条），
       所以不能用 >0 判定：只在展开宽度明显大于收起条时才算遮挡。 */
    const BALANCE_SIDEBAR_OPEN_PX = 96
    const balanceShadeSync = () => {
      if (balanceEl === null) return
      let open = false
      if (balanceShadeEl !== null && balanceShadeEl.isConnected !== false) {
        const rect = balanceShadeEl.getBoundingClientRect()
        open = rect.width >= BALANCE_SIDEBAR_OPEN_PX
      }
      if (open !== balanceSidebarOpen) {
        balanceSidebarOpen = open
        balanceShadeApply()
      }
    }
    const balanceWatchSidebar = () => {
      const col = balanceFindSidebarCol()
      if (col === balanceShadeEl) return
      if (balanceSidebarRo !== null) {
        try { balanceSidebarRo.disconnect() } catch (e) { /* already gone */ }
        balanceSidebarRo = null
      }
      if (balanceSidebarMo !== null) {
        try { balanceSidebarMo.disconnect() } catch (e) { /* already gone */ }
        balanceSidebarMo = null
      }
      balanceShadeEl = col
      balanceSidebarOpen = false
      if (col !== null && typeof ResizeObserver === 'function') {
        balanceSidebarRo = new ResizeObserver(() => {
          /* React 重挂列节点后旧引用会脱链——重启监听指向新节点。 */
          if (balanceShadeEl !== null && balanceShadeEl.isConnected === false) {
            balanceWatchSidebar()
            return
          }
          balanceShadeSync()
        })
        try { balanceSidebarRo.observe(col) } catch (e) { balanceSidebarRo = null }
      }
      /* 布局列是惰性挂载的：首帧 querySelector 可能扑空，用 MutationObserver
         盯 body 的子树变化，一旦列出现就换上 ResizeObserver。 */
      if (col === null && balanceEl !== null && typeof MutationObserver === 'function' && typeof document !== 'undefined' && document.body) {
        balanceSidebarMo = new MutationObserver(() => {
          if (balanceEl === null) return
          if (balanceFindSidebarCol() !== null) balanceWatchSidebar()
        })
        try { balanceSidebarMo.observe(document.body, { childList: true, subtree: true }) } catch (e) { balanceSidebarMo = null }
      }
      balanceShadeSync()
    }
    /* 鼠标靠近自动隐藏。pointer-events:none 让胶囊吃不到自己的事件，所以判定
       挂在 window 的 mousemove 上，并用一个共享 rect 的几何测试（中线 ±160px、
       顶向上 8px、底向下 12px 的呼吸余量）。节流到 rAF 一次；离开判定还带
       240ms 的滞回，防止指针在边缘抖动时胶囊闪烁。 */
    const BALANCE_HOVER_HALF_W = 160
    const BALANCE_HOVER_TOP = -8
    const BALANCE_HOVER_BOTTOM = 12
    const BALANCE_HOVER_HYSTERESIS_MS = 240
    let balanceHoverUntil = 0
    const balanceHoverSync = (now) => {
      const hide = now < balanceHoverUntil
      if (hide !== balanceHoverHide) {
        balanceHoverHide = hide
        balanceShadeApply()
      }
    }
    const balanceOnMouseMove = (ev) => {
      if (balanceEl === null) return
      const clientX = ev && typeof ev.clientX === 'number' ? ev.clientX : null
      const clientY = ev && typeof ev.clientY === 'number' ? ev.clientY : null
      if (clientX === null || clientY === null) return
      const rect = balanceEl.getBoundingClientRect()
      if (rect.width <= 0) return
      const inside = clientX >= rect.left + rect.width / 2 - BALANCE_HOVER_HALF_W
        && clientX <= rect.left + rect.width / 2 + BALANCE_HOVER_HALF_W
        && clientY >= rect.top + BALANCE_HOVER_TOP
        && clientY <= rect.bottom + BALANCE_HOVER_BOTTOM
      const now = Date.now()
      if (inside) balanceHoverUntil = now + BALANCE_HOVER_HYSTERESIS_MS
      if (balanceHideRaf !== 0 || typeof cancelAnimationFrame !== 'function') {
        balanceHoverSync(now)
        return
      }
      balanceHideRaf = requestAnimationFrame(() => {
        balanceHideRaf = 0
        balanceHoverSync(Date.now())
      })
    }

    const destroyBalanceCapsule = () => {
      if (balanceTimer !== null && typeof clearInterval === 'function') {
        clearInterval(balanceTimer)
        balanceTimer = null
      }
      if (balancePollTimer !== null && typeof clearInterval === 'function') {
        clearInterval(balancePollTimer)
        balancePollTimer = null
      }
      // Detach the model-directory watch, too: a stale subscriber would keep
      // firing creditsRefresh into a capsule that no longer exists.
      if (typeof creditsUnsub === 'function') {
        try { creditsUnsub() } catch (e) { /* store already gone */ }
      }
      creditsUnsub = null
      if (creditsRebindTimer !== null && typeof clearTimeout === 'function') {
        clearTimeout(creditsRebindTimer)
        creditsRebindTimer = null
      }
      creditProvider = null
      creditProviderResolved = false
      creditsRebindAttempts = 0
      creditsWatchedStore = null
      /* The per-provider fetch stamps go too. They are the throttle's memory, and
         a destroy (preview remount, channel teardown) is a fresh load as far as
         the capsule is concerned: keeping the stamps would throttle the first
         post-remount fetch on the pre-destroy timestamp and leave the channel
         read stuck on '--' for up to the whole 5-minute floor — which is exactly
         the recovery the preview's collapse is supposed to perform, and which the
         unthrottled wallet path already gets. */
      for (const stampKey of Object.keys(creditLastFetch)) delete creditLastFetch[stampKey]
      if (balanceSidebarRo !== null) {
        try { balanceSidebarRo.disconnect() } catch (e) { /* already gone */ }
        balanceSidebarRo = null
      }
      if (balanceSidebarMo !== null) {
        try { balanceSidebarMo.disconnect() } catch (e) { /* already gone */ }
        balanceSidebarMo = null
      }
      balanceShadeEl = null
      balanceSidebarOpen = false
      balanceHoverHide = false
      balanceHoverUntil = 0
      if (balanceHideRaf !== 0 && typeof cancelAnimationFrame === 'function') {
        try { cancelAnimationFrame(balanceHideRaf) } catch (e) { /* already gone */ }
      }
      balanceHideRaf = 0
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        try { window.removeEventListener('mousemove', balanceOnMouseMove) } catch (e) { /* not attached */ }
      }
      if (balanceEl !== null && balanceEl.parentNode) {
        try { balanceEl.parentNode.removeChild(balanceEl) } catch (e) { /* already gone */ }
      }
      balanceEl = null
      balanceBootAt = 0
      balanceBootAnswered = false
    }

    /* One wallet pair -> the capsule's three text values. The balance arrives as
       strings ("12.34"), so the integer part is sliced out of the text rather
       than parsed: parsing would round a partial yuan amount into a lie about
       the user's money, and the screenshot style wants the big integer anyway.
       The fraction is capped at TWO digits — the source can carry more (or the
       bonus split can produce long tails), and a capsule is a glanceable read,
       not a ledger: it shows 29.35, not 29.354285714285714. */
    const balancePickWallet = (wallets) => {
      if (!Array.isArray(wallets) || wallets.length === 0) return null
      const preferred = wallets.find((w) => w && w.currency === 'CNY') || wallets[0]
      const raw = String((preferred && preferred.balance) || '0')
      const num = Number.parseFloat(raw)
      if (!Number.isFinite(num)) return null
      const [intPart, fracPart = ''] = raw.split('.')
      return {
        currency: (preferred && preferred.currency) || '',
        int: intPart || '0',
        frac: fracPart.slice(0, 2),
      }
    }

    const balancePaint = (data) => {
      if (balanceEl === null || typeof document === 'undefined') return
      const setText = (attr, text) => {
        const node = balanceEl.querySelector('[' + attr + ']')
        if (node) node.textContent = text
      }
      setText('data-endfield-balance-int', data.int)
      setText('data-endfield-balance-frac', data.frac === '' ? '' : '.' + data.frac)
      setText('data-endfield-balance-currency', data.currency === 'USD' ? '$' : '¥')
    }

    /* ---------- 渠道额度渲染 (dsh-codearts-auth / jet-hub) ----------
       Two display modes share one capsule. The wallet read above is the
       DeepSeek mode; when the session's model directory names a jet-hub
       provider, the money group swaps to that channel's remaining credits.

       Numbers mirror the plugin's own badge formatting: credits are integers
       or two decimals, token-quantity units compact past 1e3/1e6 (12.34K /
       1.20M), and the unit tag reads 积分 or Token. A FAILED answer paints --
       rather than 0 — a zero would read as "out of quota" and that is a lie
       the user may act on. The badge response carries `provider` back; a
       stale reply for a channel the user already left is dropped, which is
       the only thing keeping a channel switch and an in-flight fetch from
       crossing wires. */
    const creditFormatTokens = (value) => {
      const abs = Math.abs(value)
      if (abs >= 1e6) return (value / 1e6).toFixed(2) + 'M'
      if (abs >= 1e3) return (value / 1e3).toFixed(2) + 'K'
      return String(Math.round(value))
    }
    const creditFormatValue = (value, unit) =>
      (unit === 'token' ? creditFormatTokens(value)
        : (Number.isInteger(value) ? String(value) : value.toFixed(2)))
    const creditUnitLabel = (unit) => (unit === 'token' ? 'Token' : '积分')

    /* The unit tag rides the packages (the account total carries none); any
       package's unit answers for the row. 'credits' normalizes to 'credit' so
       one spelling owns the 积分 branch. */
    const creditPickUnit = (packages) => {
      if (Array.isArray(packages)) {
        for (const pkg of packages) {
          if (pkg && pkg.unit) return (pkg.unit === 'credits' ? 'credit' : pkg.unit)
        }
      }
      return 'credit'
    }

    /* RpcCreditsBalanceAccount[] -> one glanceable number PLUS the consumption
       ratio the right-hand dial shows in credits mode. usage.badge answers one
       row per enabled account; the read is the FIRST account without an
       error. Active packages carry remaining/total/used, so they are summed
       into { total (剩余), quotaTotal (总额度), used (已用), unit } — the
       account-level balance.total is only the fallback when no usable package
       exists, and it carries no quota, so the dial reads no consumption from
       it (an invented percentage would be a lie). */
    const creditPickAccount = (accounts) => {
      if (!Array.isArray(accounts)) return null
      for (const account of accounts) {
        if (!account || typeof account !== 'object' || account.error) continue
        const bal = account.balance
        if (!bal || typeof bal !== 'object') continue
        if (Array.isArray(bal.packages) && bal.packages.length > 0) {
          let total = 0
          let quotaTotal = 0
          let used = 0
          let any = false
          let unit = 'credit'
          for (const pkg of bal.packages) {
            if (!pkg || pkg.active !== true || !Number.isFinite(pkg.remaining)) continue
            any = true
            unit = pkg.unit === 'credits' ? 'credit' : pkg.unit
            total += pkg.remaining
            if (Number.isFinite(pkg.total)) quotaTotal += pkg.total
            if (Number.isFinite(pkg.used)) used += pkg.used
          }
          if (any) return { total, quotaTotal, used, unit }
        }
        if (Number.isFinite(bal.total)) {
          return { total: bal.total, quotaTotal: 0, used: 0, unit: creditPickUnit(bal.packages) }
        }
      }
      return null
    }

    const creditPaint = (paint) => {
      if (balanceEl === null || typeof document === 'undefined') return
      const setText = (attr, text) => {
        const node = balanceEl.querySelector('[' + attr + ']')
        if (node) node.textContent = text
      }
      setText('data-endfield-credit-int', paint.int)
      setText('data-endfield-credit-unit', paint.unitText)
      setText('data-endfield-credit-channel', paint.channel)
      // Consumption read for the right-hand slot in credits mode. The dial's
      // share rides the same --endfield-balance-sweep custom property the
      // pricing clock uses, so mode switches never re-layout the pill: the
      // value just changes meaning. No quota (quotaTotal 0) keeps the sweep
      // empty rather than inventing a percentage.
      setText('data-endfield-credit-pct', paint.pctText || '')
      // The ring sweep follows the slot's meaning: 已用xx% sweeps the consumed
      // share, 剩余xx% sweeps the remaining share — dial and readout always
      // tell the same story. (The wallet pricing clock early-returns in
      // credits mode, so this property is ours to write here.)
      if (typeof balanceEl.style?.setProperty === 'function') {
        balanceEl.style.setProperty(
          '--endfield-balance-sweep',
          (Number.isFinite(paint.sweepPct) ? paint.sweepPct * 3.6 : 0) + 'deg',
        )
      }
      // The two modes are mutually exclusive DOM states driven by one attribute
      // the stylesheet keys off — no inline style writes, no per-poll churn.
      balanceEl.setAttribute('data-endfield-credit-mode', paint.mode)
    }

    /* The capsule paints ONE mode at a time. 'wallet' keeps the DeepSeek
       money group; 'credits' swaps in the channel read; while a jet-hub
       provider is live but has not answered yet the capsule shows the channel
       name with -- rather than yesterday's wallet number under a different
       channel's name. Consumption reads need a quota: without one the pct
       slot stays empty and the dial sweep is zeroed, never guessed. */
    const creditPaintIdle = () => {
      if (creditProvider === null) {
        creditPaint({ mode: 'wallet', int: '', unitText: '', channel: '', pctText: '', usedPct: NaN, sweepPct: NaN })
        return
      }
      creditPaint({
        mode: 'credits',
        int: '--',
        unitText: '',
        channel: JET_HUB_PROVIDER_LABELS[creditProvider] || creditProvider,
        pctText: '',
        usedPct: NaN,
        sweepPct: NaN,
      })
    }

    /* Fetch the badge for `provider` and paint it, unless the user has switched
       channels in the meantime (the reply's provider echo guards the race the
       same way the plugin's own badge does). The consumption share for the
       right-hand dial is used/quota of the SAME account the number comes from;
       with no quota the pct slot stays empty and the sweep zeroes.
       RATE LIMIT. `force` (a channel switch) always fetches; the throttled
       path keeps a per-provider floor of CREDITS_MIN_INTERVAL_MS measured from
       the last COMPLETED fetch of that provider, so the 60s poll and the
       directory-publish path collapse onto one actual RPC per interval. The
       state is per-provider because switching A -> B -> A within one floor
       must still answer the second A visit with a fetch (its own stamp is old
       and the painted numbers belong to B). Failures re-arm at the shorter
       CREDITS_FAILURE_RETRY_MS — the host caches failure answers for only 15s,
       so a longer floor would just add silence after a transient error. */
    const creditLastFetch = {}
    const creditsApply = async (provider, force) => {
      if (creditsBusy) return
      let connection = null
      try { connection = ctx.get('connection') } catch (e) { connection = null }
      if (!connection || !connection.rpc || typeof connection.rpc.call !== 'function') return
      if (force !== true) {
        const last = creditLastFetch[provider] || 0
        if (Date.now() - last < CREDITS_MIN_INTERVAL_MS) return
      }
      creditsBusy = true
      let failed = false
      try {
        const payload = force === true ? { provider, force: true } : { provider }
        const reply = await connection.rpc.call(JET_HUB_RPC_SCOPE, JET_HUB_RPC_CHANNEL, {
          method: 'usage.badge',
          payload,
        })
        // Stale reply: the channel moved on while this was in flight.
        if (creditProvider !== provider) return
        if (!reply || reply.ok !== true) throw new Error('usage.badge not ok')
        const value = reply.value && typeof reply.value === 'object' ? reply.value : reply
        if (value.provider !== provider) return
        creditLastFetch[provider] = Date.now()
        const picked = creditPickAccount(value.accounts)
        // Consumption: 已用 / 总额度, from the summed active packages. Both
        // bounds must be sane or the dial refuses to speak (0 quota, more used
        // than granted, negative anything -> no invented percentage).
        let usedPct = NaN
        if (picked && picked.quotaTotal > 0 && picked.used >= 0
          && picked.used <= picked.quotaTotal) {
          usedPct = Math.min(100, Math.round((picked.used / picked.quotaTotal) * 100))
        }
        // Remaining share for the right-hand slot's 剩余xx% read: the same
        // sanity bounds, mirrored — the share of quota still left.
        let remainingPct = NaN
        if (usedPct === usedPct) remainingPct = 100 - usedPct
        // The RIGHT-hand slot is what the user chooses: 已用xx% (the plugin's
        // own badge reading) or 剩余xx% (remaining share of the quota). Both
        // come from the SAME summed account; the lead figure on the left
        // always stays the remaining balance. The dial sweeps the SAME share
        // the slot reads, so ring and number never disagree. 'remaining'
        // needs a quota too — a share of nothing is not a number — so without
        // one the slot stays empty and the sweep zeroes either way.
        const displayUsed = readCreditDisplay() === 'used'
        creditPaint({
          mode: 'credits',
          int: picked ? creditFormatValue(picked.total, picked.unit) : '--',
          unitText: picked ? creditUnitLabel(picked.unit) : '',
          channel: JET_HUB_PROVIDER_LABELS[provider] || provider,
          pctText: Number.isFinite(displayUsed ? usedPct : remainingPct)
            ? (displayUsed ? '已用' : '剩余') + (displayUsed ? usedPct : remainingPct) + '%'
            : '',
          usedPct,
          sweepPct: displayUsed ? usedPct : remainingPct,
        })
      } catch (e) {
        failed = true
        // Plugin absent, not logged in, or channel down: -- is the honest read.
        if (creditProvider === provider) {
          creditPaint({
            mode: 'credits',
            int: '--',
            unitText: '',
            channel: JET_HUB_PROVIDER_LABELS[provider] || provider,
            pctText: '',
            usedPct: NaN,
            sweepPct: NaN,
          })
        }
      } finally {
        if (failed) {
          // Re-arm early after a failure: the host only caches the failure
          // answer for 15s, so the next poll (or publish) should be allowed
          // to retry instead of sitting out the whole floor.
          creditLastFetch[provider] = Date.now() - CREDITS_MIN_INTERVAL_MS + CREDITS_FAILURE_RETRY_MS
        }
        creditsBusy = false
      }
    }

    /* Which jet-hub provider the CURRENT session is on, if any. Same lazy
       resolution contract as thunder: the theme declares no inject, so every
       service arrives late and each read must re-get it. The model directory
       is resolved per session id (directoryFor), loaded once (a directory that
       has never been loaded carries no `current`), and subscribed so a channel
       switch mid-session repaints the capsule without waiting for the poll. */
    const creditsRefresh = async (force) => {
      if (balanceEl === null) return
      let sessions = null
      try { sessions = ctx.get('sessions') } catch (e) { sessions = null }
      if (!sessions || !sessions.list || typeof sessions.list.getSnapshot !== 'function') return
      let snap = null
      try { snap = sessions.list.getSnapshot() } catch (e) { snap = null }
      const id = snap ? thunderCurrentId(snap) : undefined
      if (id === undefined || id === null) {
        if (creditProvider !== null) { creditProvider = null; creditPaintIdle() }
        return
      }
      let directories = null
      try { directories = ctx.get('modelDirectories') } catch (e) { directories = null }
      if (!directories || typeof directories.directoryFor !== 'function') return
      let directory = null
      try { directory = directories.directoryFor(id) } catch (e) { directory = null }
      if (!directory || !directory.store) return
      // Watch each directory's store exactly once: a session switch hands us a
      // new directory object, which is what re-arms the subscription here.
      if (creditsWatchedStore !== directory.store) {
        if (typeof creditsUnsub === 'function') { try { creditsUnsub() } catch (e) { /* gone */ } }
        creditsUnsub = null
        creditsWatchedStore = directory.store
        if (typeof directory.store.subscribe === 'function') {
          try {
            creditsUnsub = directory.store.subscribe(() => { creditsRebind() })
          } catch (e) { creditsUnsub = null }
        }
      }
      if (typeof directory.load === 'function') {
        try { await directory.load() } catch (e) { /* unreadable: fall through to snapshot */ }
      }
      let state = null
      try { state = directory.store.getSnapshot() } catch (e) { state = null }
      const provider = state && state.current ? state.current.provider : undefined
      const next = (typeof provider === 'string' && JET_HUB_PROVIDER_LABELS[provider] !== undefined)
        ? provider
        : null
      const previous = creditProvider
      if (next !== previous || (next !== null && !creditProviderResolved)) {
        creditProvider = next
        creditProviderResolved = next !== null
        creditPaintIdle()
      }
      /* A switch (the resolved provider differs from the painted one) forces the
         fetch so the read follows the channel immediately; an ordinary publish
         resolving the SAME provider keeps the per-provider rate floor, exactly as
         the creditsRebind note promises. Both the 60s poll and the debounced
         store-subscription path pass force=false and rely on this detector. */
      if (next !== null) await creditsApply(next, force === true || next !== previous)
    }

    /* Store events land here; a channel flip re-reads the directory and
       repaints. Debounced so a burst of publishes collapses into one read.
       The read passes force=false: creditsRefresh itself is the switch
       detector — if the provider the delayed read resolves differs from the
       one painted, the fetch is forced; ordinary publishes (balance churn,
       model-list updates) keep the throttle. */
    const creditsRebind = () => {
      if (balanceEl === null) return
      if (creditsRebindTimer !== null && typeof clearTimeout === 'function') clearTimeout(creditsRebindTimer)
      creditsRebindTimer = null
      if (typeof setTimeout !== 'function') { creditsRefresh(false); return }
      creditsRebindTimer = setTimeout(() => {
        creditsRebindTimer = null
        creditsRefresh(false)
      }, 150)
    }

    /* First resolve races the boot pose; a bounded retry covers the model
       service arriving late, mirroring the thunder budget. */
    const creditsStart = () => {
      creditsRebindAttempts = 0
      const attempt = () => {
        if (balanceEl === null) return
        let sessions = null
        try { sessions = ctx.get('sessions') } catch (e) { sessions = null }
        if (sessions === undefined || sessions === null) {
          creditsRebindAttempts += 1
          if (creditsRebindAttempts <= 100 && typeof setTimeout === 'function') {
            creditsRebindTimer = setTimeout(attempt, 120)
          }
          return
        }
        creditsRefresh()
      }
      attempt()
    }

    /* ---------- 峰谷定价窗口（本地计算） ----------
       The published rule (api-docs.deepseek.com pricing): Beijing time Mon-Fri
       9:00-12:00 and 14:00-18:00 are PEAK; everything else — nights, weekends,
       statutory holidays — is OFF-PEAK at half price. Two cases the summary
       rule leaves open are settled by DeepSeek's own 「API 峰谷时间补充说明」
       (2026-09-19): a Chinese statutory holiday is off-peak ALL DAY, and a
       调休 make-up workday that lands on a weekend is still billed as a weekend,
       i.e. off-peak all day as well. The second ruling is why the weekend test
       below needs no exception list — every 调休 day in the notices is a
       Saturday or Sunday (check.js enforces exactly that), so "weekend =>
       valley" already bills them off-peak.

       Everything is computed against UTC+8 directly (a fixed offset zone, no
       DST), so the result is exact regardless of the viewer's machine zone:
       shifting a Date by +8h and reading its UTC fields yields the Beijing
       wall clock.

       The window is the longest run of CONSECUTIVE EQUAL-PRICE blocks, not the
       calendar day. Midnight is not a price edge, so Friday's evening valley
       runs on through the weekend into Monday 09:00, and a 7-day national
       holiday reads as ONE valley rather than resetting every midnight. Peak
       blocks stay 3h/4h, so a peak read is identical to the old day-scoped one.

       Returns { peak, holiday, elapsedMs, totalMs, remainingMs, elapsedPct } —
       elapsed/total drive the 「低谷已过33%」 read, remainingMs the
       「剩余42:29:37」 countdown, peak the 高峰/低谷 label and holiday the name
       of the statutory holiday the day sits in ('' otherwise). Only the brand
       pose names the holiday: the settled row must not grow a character, or it
       would push the pill past the width its breakpoint was derived from. */

    /* Statutory-holiday calendar, transcribed from the State Council's yearly
       放假安排 notice. `from`/`to` are INCLUSIVE Beijing dates (MM-DD); `makeup`
       lists the weekend days worked to make the span and is kept as evidence
       for the ruling above (the code bills them as weekends, like any other
       Saturday). A year WITHOUT an entry falls back to the plain weekday/weekend
       rule — an unlisted holiday would be billed as peak — so check.js fails
       when the CURRENT Beijing year is missing, which is the reminder to add the
       next notice (published each November). Pure data, no logic: safe to
       evaluate on its own by the guard. */
    const BALANCE_HOLIDAY_NOTICES = {
      2026: {
        notice: '国办发明电〔2025〕7号',
        spans: [
          { name: '元旦', from: '01-01', to: '01-03', makeup: ['01-04'] },
          { name: '春节', from: '02-15', to: '02-23', makeup: ['02-14', '02-28'] },
          { name: '清明节', from: '04-04', to: '04-06', makeup: [] },
          { name: '劳动节', from: '05-01', to: '05-05', makeup: ['05-09'] },
          { name: '端午节', from: '06-19', to: '06-21', makeup: [] },
          { name: '中秋节', from: '09-25', to: '09-27', makeup: [] },
          { name: '国庆节', from: '10-01', to: '10-07', makeup: ['09-20', '10-10'] },
        ],
      },
      2027: {
        notice: '国办发明电〔2026〕10号',
        spans: [
          { name: '元旦', from: '01-01', to: '01-03', makeup: [] },
          { name: '春节', from: '02-05', to: '02-13', makeup: ['01-31', '02-14'] },
          { name: '清明节', from: '04-03', to: '04-05', makeup: [] },
          { name: '劳动节', from: '05-01', to: '05-05', makeup: ['05-08'] },
          { name: '端午节', from: '06-09', to: '06-09', makeup: [] },
          { name: '中秋节', from: '09-15', to: '09-15', makeup: [] },
          { name: '国庆节', from: '10-01', to: '10-07', makeup: ['09-26', '10-09'] },
        ],
      },
    }

    /* 'YYYY-MM-DD' -> holiday name, expanded once from the spans above. */
    const BALANCE_HOLIDAY_DATES = new Map()
    const balanceBeijingKey = (ms) => {
      const d = new Date(ms + 8 * 3600 * 1000) // Beijing wall clock, read as UTC
      const mo = d.getUTCMonth() + 1
      const day = d.getUTCDate()
      return d.getUTCFullYear() + '-' + (mo < 10 ? '0' : '') + mo + '-' + (day < 10 ? '0' : '') + day
    }
    for (const year of Object.keys(BALANCE_HOLIDAY_NOTICES)) {
      for (const span of BALANCE_HOLIDAY_NOTICES[year].spans) {
        const from = span.from.split('-').map(Number)
        const to = span.to.split('-').map(Number)
        const last = Date.UTC(Number(year), to[0] - 1, to[1])
        for (let at = Date.UTC(Number(year), from[0] - 1, from[1]); at <= last; at += 24 * 3600 * 1000) {
          BALANCE_HOLIDAY_DATES.set(balanceBeijingKey(at), span.name)
        }
      }
    }

    /* Statutory holiday covering the Beijing day of `ms`, '' on ordinary days. */
    const balanceHolidayName = (ms) => BALANCE_HOLIDAY_DATES.get(balanceBeijingKey(ms)) || ''

    /* True when the WHOLE Beijing day containing `ms` is off-peak: a weekend
       (including the 调休 workdays that fall on one) or a statutory holiday. */
    const balanceDayIsOffPeak = (ms) => {
      const weekday = new Date(ms + 8 * 3600 * 1000).getUTCDay()
      return weekday === 0 || weekday === 6 || BALANCE_HOLIDAY_DATES.has(balanceBeijingKey(ms))
    }

    const BALANCE_PEAK_WINDOWS = [[9 * 60, 12 * 60], [14 * 60, 18 * 60]] // minutes-of-day
    /* One ordinary weekday as valley/peak blocks, derived from the peak windows
       above so the two can never disagree: valley, peak, valley, peak, valley. */
    const balanceWeekdayBlocks = () => {
      const blocks = []
      let at = 0
      for (const win of BALANCE_PEAK_WINDOWS) {
        if (win[0] > at) blocks.push([at, win[0], false])
        blocks.push([win[0], win[1], true])
        at = win[1]
      }
      if (at < 24 * 60) blocks.push([at, 24 * 60, false])
      return blocks
    }
    const BALANCE_WEEKDAY_BLOCKS = balanceWeekdayBlocks()
    const BALANCE_OFF_PEAK_DAY_BLOCKS = [[0, 24 * 60, false]]
    /* Ceiling on the equal-price walk. A 9-day 春节 plus its weekends is ~20
       blocks, so this is unreachable in practice; it only stops a broken table
       from walking for a whole second inside a 1s tick. */
    const BALANCE_WINDOW_WALK_CAP = 4096
    const balancePricingWindow = (now) => {
      const t = now.getTime()
      const shift = new Date(t + 8 * 3600 * 1000)
      const minute = shift.getUTCHours() * 60 + shift.getUTCMinutes()
      const secOfDay = minute * 60 + shift.getUTCSeconds()
      const dayMs = 24 * 3600 * 1000
      const dayStart = t - secOfDay * 1000 // Beijing midnight, absolute time
      const blocksAt = (dayOffset) =>
        (balanceDayIsOffPeak(dayStart + dayOffset * dayMs)
          ? BALANCE_OFF_PEAK_DAY_BLOCKS
          : BALANCE_WEEKDAY_BLOCKS)
      const blocks = blocksAt(0)
      let slot = 0
      for (let i = 0; i < blocks.length; i += 1) {
        if (minute >= blocks[i][0] && minute < blocks[i][1]) {
          slot = i
          break
        }
      }
      const peak = blocks[slot][2]
      let windowStart = dayStart + blocks[slot][0] * 60 * 1000
      let windowEnd = dayStart + blocks[slot][1] * 60 * 1000
      if (!peak) {
        /* Walk the flat block sequence outwards from today's block while the
           neighbour stays a valley; the first peak block is the edge. Midnight
           needs no special case because it is not a price edge, which is what
           makes a weekend (or a whole national holiday) one contiguous valley. */
        let day = 0
        let i = slot
        for (let step = 0; step < BALANCE_WINDOW_WALK_CAP; step += 1) {
          if (i > 0) {
            i -= 1
          } else {
            day -= 1
            i = blocksAt(day).length - 1
          }
          const back = blocksAt(day)[i]
          if (back[2]) break
          windowStart = dayStart + day * dayMs + back[0] * 60 * 1000
        }
        day = 0
        i = slot
        for (let step = 0; step < BALANCE_WINDOW_WALK_CAP; step += 1) {
          if (i + 1 < blocksAt(day).length) {
            i += 1
          } else {
            day += 1
            i = 0
          }
          const next = blocksAt(day)[i]
          if (next[2]) break
          windowEnd = dayStart + day * dayMs + next[1] * 60 * 1000
        }
      }
      const elapsedMs = Math.max(0, t - windowStart)
      const totalMs = Math.max(1, windowEnd - windowStart)
      return {
        peak,
        holiday: peak ? '' : balanceHolidayName(dayStart),
        elapsedMs,
        totalMs,
        remainingMs: Math.max(0, windowEnd - t),
        elapsedPct: Math.min(100, Math.round((elapsedMs / totalMs) * 100)),
      }
    }

    /* hh:mm:ss with hours unclamped — a weekend valley legitimately runs past
       a day boundary in feel, and the reference screenshot shows exactly that
       shape ("剩余42:29:37"). */
    const balanceFormatCountdown = (ms) => {
      const total = Math.max(0, Math.floor(ms / 1000))
      const h = Math.floor(total / 3600)
      const m = Math.floor((total % 3600) / 60)
      const s = total % 60
      const pad = (n) => (n < 10 ? '0' + String(n) : String(n))
      return String(h) + ':' + pad(m) + ':' + pad(s)
    }

    /* Re-derive the window from wall clock and repaint the pricing half. Runs
       every tick; before the first balance answer arrives the money half still
       shows its 待机 (¥--) seed, so the capsule never renders an empty slot.
       The dial is driven by ONE custom property: the ring's conic-gradient reads
       --endfield-balance-sweep, so progress never re-lays-out the pill. */
    const balancePaintWindow = () => {
      if (balanceEl === null || typeof document === 'undefined') return
      // Credits mode owns the right-hand dial (consumption share) and has no
      // pricing window: the peak/off-peak clock is a DeepSeek API concept, so
      // a jet-hub channel must not have the next tick overwrite the sweep or
      // resurrect the countdown text. The 1s interval keeps running for the
      // wallet mode's collapse bookkeeping; this early return is the whole
      // mode handoff.
      if (creditProvider !== null) {
        if (balanceBootAt !== 0) {
          const waited = Date.now() - balanceBootAt
          const ready = balanceBootAnswered || waited >= BALANCE_BOOT_MAX_MS
          if (waited >= BALANCE_BOOT_MIN_MS && ready && loaderEl === null) {
            balanceBootAt = 0
            balanceEl.removeAttribute('data-endfield-balance-boot')
          }
        }
        return
      }
      let win
      try {
        win = balancePricingWindow(new Date())
      } catch (e) {
        return
      }
      const setText = (attr, text) => {
        const node = balanceEl.querySelector('[' + attr + ']')
        if (node) node.textContent = text
      }
      const phase = balanceEl.querySelector('[data-endfield-balance-phase]')
      if (phase) {
        phase.textContent = win.peak ? '高峰' : '低谷'
        phase.setAttribute('data-endfield-balance-phase-peak', win.peak ? '1' : '0')
      }
      setText('data-endfield-balance-remain', balanceFormatCountdown(win.remainingMs))
      setText('data-endfield-balance-pct', (win.peak ? '高峰已过' : '低谷已过') + win.elapsedPct + '%')
      // The brand pose names the window it opens onto, so the panel never claims
      // 低谷 while the clock has already crossed into 高峰.
      const brandTitle = balanceEl.querySelector('[data-endfield-balance-brand-title]')
      if (brandTitle) {
        // The pose names the window it opens onto; on a statutory holiday it
        // names the holiday, because 低谷 alone would read as an ordinary night.
        const label = win.peak
          ? 'DeepSeek 当前高峰'
          : 'DeepSeek ' + (win.holiday === '' ? '当前低谷' : win.holiday + '低谷')
        if (brandTitle.textContent !== label) brandTitle.textContent = label
      }
      if (typeof balanceEl.style?.setProperty === 'function') {
        balanceEl.style.setProperty('--endfield-balance-sweep', win.elapsedPct * 3.6 + 'deg')
      }
      /* Collapse the brand pose: held for at least MIN so the brand is readable,
         released by the first answer, capped by MAX when the host never replies,
         and never released while the boot plate is up — the two overlays sit at
         the same point on screen and would cross-fade over each other. No
         radius write-back any more: the stadium is DRAWN by the pill's own
         gradient layers (see the stylesheet), which no border-radius or
         zero-radius pass can strand. */
      if (balanceBootAt !== 0) {
        const waited = Date.now() - balanceBootAt
        const ready = balanceBootAnswered || waited >= BALANCE_BOOT_MAX_MS
        if (waited >= BALANCE_BOOT_MIN_MS && ready && loaderEl === null) {
          balanceBootAt = 0
          balanceEl.removeAttribute('data-endfield-balance-boot')
        }
      }
    }

    const balanceFetch = async () => {
      if (balanceBusy || typeof fetch !== 'function') return
      balanceBusy = true
      try {
        const res = await fetch(BALANCE_URL, { method: 'GET' })
        const payload = await res.json().catch(() => null)
        // A wallet answer never overwrites the channel read: while a jet-hub
        // provider is live the money group belongs to it, so the DeepSeek
        // poll only refreshes the numbers the wallet mode will show when the
        // user switches back.
        if (payload && payload.ok && creditProvider === null) {
          const wallet = balancePickWallet(payload.wallets)
          if (wallet) balancePaint(wallet)
        }
      } catch (e) { /* keep last known values; the next poll retries */ } finally {
        balanceBusy = false
        // "Answered" covers a failed request too: the brand pose is a waiting
        // room, not a promise that money is on the way.
        balanceBootAnswered = true
      }
    }

    /* `forceBoot` replays the opening pose for the settings 预览 button. It is
       the one caller allowed to override the OS reduced-motion preference: the
       user asked for this animation by name, and without the override the button
       would look broken to exactly the people who turn motion down. */
    const showBalanceCapsule = (forceBoot) => {
      if (!isEnabled() || !isBalanceCapsuleOn()) return
      if (typeof document === 'undefined' || !document.body) return
      if (balanceEl !== null) return
      const el = document.createElement('div')
      el.setAttribute('data-endfield-balance', '')
        /* The pill's silhouette is DRAWN by its background gradients (see the
           stylesheet section): two end discs + a band, correct in every renderer.
           border-radius must therefore be ZERO, pinned inline with priority: the
           host roots corner-shape at superellipse(1.5) (Chrome 139+), and the
           squircle it draws for any radius — even a correctly clamped 999px —
           is exactly what stranded this capsule twice (measured: a settled
           32px pill with ~14px caps while the dial's gradient ring in the same
           screenshot was a perfect circle). With no clip box, nothing can shave
           the drawn caps; the zero-radius pass and any host !important both lose
           to an inline !important. Guarded because a jsdom-ish host hands back a
           createElement() node whose style object carries no setProperty. */
      const bootAnimated = forceBoot === true || isBalanceBootAnimated()
      if (el.style && typeof el.style.setProperty === 'function') {
        el.style.setProperty('border-radius', '0', 'important')
      }
      // Informational overlay over navigation: never announced, never hit-tested.
      el.setAttribute('aria-hidden', 'true')
      el.innerHTML =
        '<span data-endfield-balance-icon></span>' +
        '<span data-endfield-balance-money>' +
        '<span data-endfield-balance-currency>¥</span>' +
        '<span data-endfield-balance-int>--</span>' +
        '<span data-endfield-balance-frac></span>' +
        '</span>' +
        // The channel read lives in its own group and swaps with the wallet via
        // the pill's data-endfield-credit-mode attribute (wallet | credits).
        '<span data-endfield-credit-money>' +
        '<span data-endfield-credit-channel></span>' +
        '<span data-endfield-credit-int>--</span>' +
        '<span data-endfield-credit-unit></span>' +
        '</span>' +
        // The pricing countdown is the wallet mode's middle read only — peak/
        // off-peak windows are a DeepSeek API concept, so the credits mode
        // hides the whole run via the same mode attribute.
        '<span data-endfield-balance-window>' +
        '<span data-endfield-balance-phase>低谷</span>' +
        // The 「时段剩余hh:mm:ss」 tail is its own group so a phone can drop
        // the countdown while the 高峰/低谷 label survives: the static glue
        // text has no node of its own and could not be hidden any other way.
        '<span data-endfield-balance-remain-run>' +
        '时段剩余' +
        '<span data-endfield-balance-remain></span>' +
        '</span>' +
        '</span>' +
        // The right-hand slot carries one read per mode: the elapsed pricing
        // share (wallet) or the channel's consumption share (credits). Two
        // exclusive nodes, swapped by the same attribute.
        '<span data-endfield-balance-pct></span>' +
        '<span data-endfield-credit-pct></span>' +
        '<span data-endfield-balance-badge>' +
        '<span data-endfield-balance-ring></span>' +
        '<span data-endfield-balance-clock></span>' +
        '</span>' +
        // The brand pose lives in the same box, absolutely placed over the row:
        // it is inert when the attribute is off (opacity 0, pointer-events none).
        '<span data-endfield-balance-brand>' +
        '<span data-endfield-balance-brand-mark></span>' +
        '<span data-endfield-balance-brand-copy>' +
        '<span data-endfield-balance-brand-kicker>/// DEEPSEEK API</span>' +
        '<span data-endfield-balance-brand-title>DeepSeek 当前低谷</span>' +
        '</span>' +
        '</span>'
      document.body.appendChild(el)
      balanceEl = el
      balanceBootAnswered = false
      /* 停靠位：CSS 在 [data-endfield-balance-position='left'|'right'] 上换
         top/left 定位；居中是基规则，不需要属性。位置偏好变化走
         syncBalanceCapsule -> showBalanceCapsule（destroy 重建），所以这里
         一次性写入即可，运行期不会漂移。 */
      const bootPosition = readBalanceCapsulePosition()
      if (bootPosition !== 'center') el.setAttribute('data-endfield-balance-position', bootPosition)
      /* 防遮挡接线（33 片段定义观察器）：先清一次隐藏态，再挂侧栏监听与
         window mousemove —— 挂载失败（stub 环境）时两个判定保持关闭。 */
      balanceSidebarOpen = false
      balanceHoverHide = false
      balanceWatchSidebar()
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        try { window.addEventListener('mousemove', balanceOnMouseMove) } catch (e) { /* stub */ }
      }
      if (bootAnimated) {
        // Raised before the first paint, so the pill never flashes the settled
        // row on its way into the pose.
        el.setAttribute('data-endfield-balance-boot', '')
        balanceBootAt = Date.now()
      } else {
        balanceBootAt = 0
      }
      // Wallet mode is the seed: an absent model service or a DeepSeek session
      // must never leave the channel group blanking the money read.
      el.setAttribute('data-endfield-credit-mode', 'wallet')
      creditPaintIdle()
      balanceFetch()
      creditsStart()
      balancePaintWindow()
      if (typeof setInterval === 'function') {
        balanceTimer = setInterval(balancePaintWindow, BALANCE_TICK_MS)
        // One poll heartbeat drives both reads: the wallet fetch and a channel
        // re-resolve. The credit half is throttled inside creditsApply
        // (CREDITS_MIN_INTERVAL_MS since that provider's last completed
        // fetch), so the 60s heartbeat itself costs one cheap local lookup
        // and an actual usage.badge RPC only every five minutes per provider.
        balancePollTimer = setInterval(() => {
          balanceFetch()
          creditsRefresh(false)
        }, BALANCE_POLL_MS)
      }
    }

    /* True when a live pill carries a docking attribute that no longer matches
       the preference (a centered pill mounts with NO attribute). Kept out of
       syncBalanceCapsule so the mount call stays that function's only job. */
    const balancePositionChanged = () => {
      if (balanceEl === null) return false
      const want = readBalanceCapsulePosition()
      return balanceEl.getAttribute('data-endfield-balance-position') !== (want === 'center' ? null : want)
    }

    const syncBalanceCapsule = () => {
      if (!(isEnabled() && isBalanceCapsuleOn())) {
        destroyBalanceCapsule()
        return
      }
      // Rebuild when the dock changed; a plain sync stays motion-aware.
      if (balancePositionChanged()) destroyBalanceCapsule()
      showBalanceCapsule()
    }

    let disposeToken = () => {}
    let disposeStyles = () => {}
    let mounted = false
    const mount = () => {
      if (mounted) return
      mounted = true
      disposeToken = theme.overrideTokens('edge-intelligence-theme', {
      '--dsw-alias-bg-base': {
        light: '#e8e8e2',
        dark: '#101110',
      },
      '--dsw-alias-bg-layer-1': {
        light: '#f2f2ec',
        dark: '#181a18',
      },
      '--dsw-alias-bg-layer-2': {
        light: '#dcddd6',
        dark: '#1e201d',
      },
      '--dsw-alias-bg-overlay': {
        light: '#f2f2ec',
        dark: '#1c1e1c',
      },
      '--dsw-alias-border-l1': {
        light: '#d8d9d5',
        dark: '#343633',
      },
      '--dsw-alias-border-l2': {
        light: '#b6b8b3',
        dark: '#4a4d49',
      },
      '--dsw-alias-brand-primary': {
        light: '#101110',
        /* The one ACCENT-carrying token in this layer, so it is the one that must
           not be a literal. A token value may itself be a var() reference: the app
           writes these as inline properties on <body>, the palette variables are
           declared on <body> too, so the reference resolves on the same element and
           re-resolves when the palette class flips — no re-registration of this
           layer, no JS repaint. Verified by test/palette-switch.test.js, which
           caught exactly this token still reading #fff500 after a flip. */
        dark: 'var(--edge-accent)',
      },
      '--dsw-alias-label-primary': {
        light: '#101110',
        dark: '#f5f5f0',
      },
      '--dsw-alias-label-secondary': {
        light: '#4a4c48',
        dark: '#898d89',
      },
      '--dsw-alias-state-error-primary': {
        light: '#ff3b30',
        dark: '#ff6b61',
      },
      '--dsw-alias-state-success-primary': {
        light: '#2f9e44',
        dark: '#4fbf5c',
      },
      '--dsw-alias-state-warn-primary': {
        light: '#d9822b',
        dark: '#ffb700',
      },
      '--dsw-specific-sidebar-fill': {
        light: '#e8e8e2',
        dark: '#101110',
      },
      /* ---------- menus stay OPAQUE (0.2's translucent menu material) ----------
         Every 0.2 menu is drawn by the shared MenuSurface primitive (shipped by
         @deepseek-ai/dsh-client-ui-primitives, consumed by dsh-client-ui-commands,
         dsh-client-ui-input-trigger, dsh-client-ui-model-selection, …): one
         [data-menu-material="translucent"] box whose ONLY paint is a z-index:-1 child

             .<hash>_material { position:absolute; inset:0; z-index:-1;
               border-radius:inherit;
               background: var(--dsw-menu-surface-fill);
               backdrop-filter: var(--dsw-menu-backdrop-filter); }

         with the two variables coming from the design platform:

             body { --dsw-menu-surface-fill:#f8f9fa94;      (light, 58% alpha)
                    --dsw-specific-menu:var(--dsw-menu-surface-fill); }
             body[data-ds-dark-theme] { --dsw-menu-surface-fill:#43454a73; }  (45%)
             [data-menu-material] { --dsw-menu-backdrop-filter:blur(40px) saturate(150%) }

         So the shipped menu surface is a TRANSLUCENT fill that leans on a 40px
         backdrop blur for its separation — and it is the only surface in the app the
         theme left alone.

         Reported symptom: the slash-command menu read as having NO background at all,
         with the transcript legible straight through it. There is no theme rule to
         blame (the theme paints no menu and sets no backdrop-filter outside glass),
         which fits the mechanism: the blur does not composite in this window (Chromium
         cannot blur a transparent window, which is why the same component ships a
         separate opaque `data-menu-backing` element for macOS only), so the 45% fill
         lands on top of the contour sheet a couple of RGB steps away from the page
         colour — a panel that is technically painted and visually absent.

         The fix is one token, not a selector: the theme already owns an opaque
         popover colour (--dsw-alias-bg-overlay, the app's own "Overlay and popover
         background"), so the menu surface is pinned to it. Every MenuSurface inherits
         it, and so does --dsw-specific-menu, which is defined as
         var(--dsw-menu-surface-fill). A token cannot be renamed out from under us the
         way a hashed class name can.

         The blur is deliberately LEFT IN PLACE: an opaque fill paints over whatever
         the backdrop filter produced, so the platform keeps its own compositing path
         (and its macOS backing element) while the user sees a solid panel. Removing it
         would mean adding a rule that must match a hashed class, for no visual gain.

         Guarded by test/menu-surface.test.js: it renders this exact markup over a
         striped backdrop, proves the shipped default really is translucent (the
         fixture is not vacuous), then runs the real client.js and requires EVERY pixel
         inside the menu to be the opaque overlay colour. check.js pins the token name
         and its value, and selftest.js injects the shipped translucent literal back to
         prove the guard bites. */
      '--dsw-menu-surface-fill': {
        light: 'var(--dsw-alias-bg-overlay)',
        dark: 'var(--dsw-alias-bg-overlay)',
      },
      /* Turn-status label ("Deep diving…") on DSH 0.2, where it stopped being
         gradient text. The label moved from
         @deepseek-ai/dsh-client-ui-conversation (gradient text: background-image
         plus background-clip:text, recoloured by the two rules further down) to
         @deepseek-ai/dsh-client-ui-chat, whose whole rule is

             .<hash>_running {
               --dsw-alias-label-shimmer: var(--dsw-alias-label-deep-diving-shimmer);
               color: var(--dsw-alias-label-deep-diving);
             }

         over a masked-sweep overlay. There is no gradient left to repaint, so the
         label is retinted through the two tokens it actually reads — the same
         seam this layer already uses for every other colour:
             -deep-diving          rests the glyphs
             -deep-diving-shimmer  is what the mask reveals as the sweep
         Both are declared by @deepseek-ai/dsh-client-ui-theme on <body> and
         consumed ONLY by that one chat rule (verified against the shipped 0.2
         bundles), so retinting them here cannot bleed into another surface.
         Values reuse the measured --edge-status-* stops, so the contrast work
         documented on the turn-status rules below still applies unchanged: light
         dips to #6b5d00 / #3f3600, dark lifts to #fff500 / #a08a00, and the
         武陵青 palette swaps both pairs by redefining --edge-status-* on body. */
      '--dsw-alias-label-deep-diving': {
        light: 'var(--edge-status-light)',
        dark: 'var(--edge-status-dark)',
      },
      '--dsw-alias-label-deep-diving-shimmer': {
        light: 'var(--edge-status-light-mid)',
        dark: 'var(--edge-status-dark-mid)',
      },
    })

    disposeStyles = insertCss(`
      /* 萨卡兹字形：内嵌的 EndfieldByButan.ttf（罗醭坦，CC BY-NC 4.0，非商用）。

         为什么是 base64 而不是 assets 里的 ttf 或一条宿主路由：本插件的交付物
         只有 client.js 一个文件（见 src/client/manifest.js 的开头），字体放外部
         就得再挂一条静态路由，而路由在 webServer 缺席时不存在——那时底部字母行
         会悄悄退回系统字体，属于「看起来像坏了」。内联 19KB 换来零依赖、零请求、
         单文件不变。原字体仍留在 assets/fonts/ 作为出处与可复现来源，
         test/sarkaz-font.test.js 用 SHA-256 钉住两者一致。

         字体只覆盖 A-Z a-z 0-9 与部分标点（U+0020–U+007E 为主）：汉字、č/š/ğ
         这类带变音符的拼写没有字形，会按 font-family 回退到系统字体，这是刻意的
         ——装饰行里混排中文时不该整行变空白。

         本文件由 scripts/build-font.js 生成，不要手改：改字体后跑 npm run font:build。 */
      @font-face {
        font-family: "Endfield Sarkaz";
        font-style: normal;
        /* 字体只有 Regular：声明 400 并让使用处不做合成加粗，否则字形会被撑变形。 */
        font-weight: 400;
        /* 内联数据不会有网络等待，block 只是保证「先有字形再画」，
           避免 3 秒的播报窗口里先闪一帧拉丁字母。 */
        font-display: block;
        src: url("data:font/ttf;base64,AAEAAAAOAIAAAwBgT1MvMkPIIv8AAADsAAAAYGNtYXCXx5FVAAABTAAAAURjdnQgFqgOOwAAKbQAAAA4ZnBnbWIu+3sAACnsAAAODGdhc3AAAAAQAAAprAAAAAhnbHlm4ZsDdwAAApAAABvcaGVhZCmgRBYAAB5sAAAANmhoZWENpwjKAAAepAAAACRobXR4/9EeeAAAHsgAAAOsbG9jYeke8GoAACJ0AAAB2G1heHAB3w5lAAAkTAAAACBuYW1lJltBqwAAJGwAAAH2cG9zdJrbJ/0AACZkAAADSHByZXDrSMqdAAA3+AAAAKcABASMAZAABQAABZoFMwAAATMFmgUzAAADmgBmAhIAAAIABQAAAAAAAACAAABDQAAASgAAAAAAAAAASEwgIAHAACD7AgZU/k0AZAa7AawAAAABAAAAAAO+BZoAAAAgAAAAAAACAAAAAwAAABQAAwABAAAAFAAEATAAAABGAEAABQAGAH4AoACsAK0A/wExAwQDCAMKAwwDJyAUIBogHiAiICYgOiBEIKQgpyCsIRYhIiICIgYiDyISIhUiGiIeIisiSCJl+wL//wAAACAAoAChAK0ArgExAwADBwMKAwwDJyATIBggHCAgICYgOSBEIKMgpyCsIRYhIiICIgYiDyIRIhUiGSIeIisiSCJk+wH////hAAD/vwAA/77/jf2//b39vP27/aHgtuCz4LLgseCu4Jzgk+A14DPgL9/G37ve3N7Z3tHe0N7CAADext663p7egwXoAAEAAABEAAAAQgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAASAAAAAAAAAAAAAAAAAAEADgB1AOMAAgC0AAAE5wWaAAMABwAqQCcAAAADAgADZwACAQECVwACAgFfBAEBAgFPAAAHBgUEAAMAAxEFBhcrMxEhESUhESG0BDP8gQLL/TUFmvpmtAQyAAAAAgBkAGQBkAV4AAIACABCQAwGBQICAQFMAAECAUtLsA1QWEARAAACAgBxAAICAV8AAQEQAk4bQBAAAAIAhgACAgFfAAEBEAJOWbUTEREDBxkrARUjESERBxEjASzIASxkyAEsyAUU/nBk/agAAQBkA2sCvAV4AAIAFUASAQEASgEBAAB2AAAAAgACAgcWKxMJAWQBLAEsA2sCDf3zAAAAAAEAZANrArwFeAACABVAEgEBAEoBAQAAdgAAAAIAAgIHFisTCQFkASwBLANrAg398wAAAAABAGQAAAXcBXgAAgARQA4CAQBJAAAAEABOEAEHFysTIRFkBXgFePqIAAAAAAEAZAAABdwFeAACABdAFAEBAEkBAQAAEABOAAAAAgACAgcWKwkBEQXc+ogFePqIBXgAAAACAGQAyARMBLAAAwALADdANAADBQOFAAUCBYUEAQIBAoUGAQEAAAFYBgEBAQBgAAABAFAAAAsKCQgHBgUEAAMAAxEHBxcrAREhESUhESERIREhBEz8GAEs/tQD6P7U/nAB9P7UASxkAlj9qAEsAAAAAgBkAfQETAV4AAMABwAhQB4AAgEDAQIDgAADA4QAAQEAXwAAABABThERERAEBxorEyERIQUhESFkA+j8GAEsAZD+cAV4/nBk/nAAAAEAZAAAAyACvAACABdAFAEBAEoBAQAAEQBOAAAAAgACAgcWKzMBEWQCvAK8/UQAAAIAZAAABEwDhAADAAcAHUAaAAAAAQIAAWcAAgIDXwADAxEDThERERAEBxorASERIQUhESEBkAGQ/nD+1APo/BgDhP5wZP5wAAEAZAAABdwFeAADABNAEAAAABBNAAEBEQFOERACBxgrEyERIWQFePqIBXj6iAAAAAEAZAAABdwFeAADABNAEAAAABBNAAEBEQFOERACBxgrEyERIWQFePqIBXj6iAAAAAIAZAAABdwFeAADAA8AJkAjAAMAA4UAAAAQTQQBAgIBYAABAREBTgUECwkEDwUPERAFBxgrEyERIQEyNjU0JiMiBhUUFmQFePqIAryRzc2Rkc3NBXj6iAK8zZGRzc2Rkc0AAAABAGQAAAXcBXgABQAdQBoCAQEAAUwDAQBKAAAAEE0AAQERAU4TEAIHGCsTIREBESFkArwCvPqIBXj9RAK8+ogAAgBkAAAF3AV4AAIABgAlQCIBAQFKAAICAV8AAQEQTQMBAAARAE4AAAYFBAMAAgACBAcWKzMBEQEhESFkBXj6iAK8/UQFePqIBXj9RAAAAAACAGQAAAXcBXgAAgAFAB9AHAMBAgFKAAEAAYUCAQAAEQBOAAAFBAACAAIDBxYrMwERAREhZAV4/UT9RAV4+ogFeP1EAAEAZAAABdwFeAAFABlAFgAAABBNAAEBAmAAAgIRAk4RERADBxkrEyEBIREhZAV4/UQCvPqIBXj9RP1EAAMAZAAABdwFeAACAAUACQAhQB4FAgICAUsBAQAAEE0AAgIDYAADAxEDThESEhAEBxorEyEJASEBKQERIWQCvP1EArwCvP1E/UQFePqIBXj9RAK8/UT9RAAEAGQAAAXcBXgAAwAGAAkADAAzQDALBAIBAUsIAQBJBgQCAgIQTQUDAgEBAGAAAAARAE4KCgcHCgwKDAcJBwkSERAHBxkrKQERKQERIQkBEQkBEQXc/UQCvP1EArz9RP1EArz9RAK8Arz9RP1EArwCvP1EArwAAAACAGQAAAXcBXgAAgAGABtAGAIBAgABTAEBAAAQTQACAhECThESEAMHGSsTIQkBIREhZAK8/UQCvAK8/UQFeP1EArz6iAAAAAACAGQAAAXcBXgAAwAHACJAHwQCAgEAAUwFAQBKAwEBSQAAABBNAAEBEQFOFRACBxgrEyERCQIRIWQCvP1EArwCvP1EBXj9RP1EArwCvPqIAAEAZAAABdwFeAAFABlAFgACAgBfAAAAEE0AAQERAU4RERADBxkrEyERIQEhZAV4+ogCvP1EBXj6iAK8AAEAZADIBEwEsAADAAazAgABMisJAwJYAfT+DP4MBLD+DP4MAfQAAAABAGQAyARMBLAABQAeQBsAAAEAhQABAgIBVwABAQJgAAIBAlARERADBxkrASERIREhBEz+cP2oA+gEsP2o/nAAAQBkAMgETASwAAsAIEAdAgEAAQEAWQIBAAABYQABAAFRAQAHBQALAQsDBxYrATIAFRQAIyIANTQAAljPASX+28/P/tsBJQSw/tvPz/7bASXPzwElAAAAAAEAZADIBEwEsAAFAB5AGwAAAQCFAAECAgFXAAEBAmAAAgECUBEREAMHGSsTIREhESFkAZACWPwYBLD9qP5wAAACAGQAZAUUBXgACgANAF5AEgEBAgELBgUEBAMCAkwHAQIBS0uwDVBYQBcEAQIBAwECcgADA4QAAQEAXwAAABABThtAGAQBAgEDAQIDgAADA4QAAQEAXwAAABABTllADQAADQwACgAKFRIFBxgrEycRIREBEQE1IRUBESHIZASw/gwBLPzgAyD+1APoZAEs/aj+DAGQASzIyP2o/tQAAAAAAgBkAAAF3AV4AAIABgAZQBYAAgIBXwABARBNAAAAEQBOERERAwcZKwkBIQEhASEDIAGQ/OD+1AV4/tT84AK8/UQFeP1EAAAAAgBkAAAFFAV4AAMABwAsQCkFAQMDAl8AAgIQTQQBAQEAXwAAABEATgQEAAAEBwQHBgUAAwADEQYHFysJASERNREhAQHQA0T7UASw/LwCiv12AopkAor9dgAAAAADAGQAAAUUBXgAAwAHAAsAPUA6AAQBBQEEBYAHAQUCAQUCfgABAQBfAAAAEE0AAgIDYAYBAwMRA04ICAQECAsICwoJBAcEBxIREAgHGSsTIREhGQEhEQERIRFkBLD7UASw+1AB9AV4/nD8GAGQ/nAB9AGQ/nAAAAADAGQAAAakBXgAAgAFAAgAGkAXBQICAEkBAQACAIYAAgIQAk4TEhADBxkrEyEJASEJAiFkAyD+cAGQAyD+cP5w/nADIAK8/UQCvP1EArwCvAAAAAACAGQAAAUUBXgAAwAHAB9AHAABAQBfAAAAEE0AAgIDXwADAxEDThERERAEBxorEyERIRUhESFkBLD7UAH0/gwFePx8ZP5wAAACAGQAAAUUBXgAAwAHAB9AHAACAgNfAAMDEE0AAQEAXwAAABEAThERERAEBxorKQEBITUjASEFFPtQAZADIMj8GASwAZBkA4QAAAAAAgBkAAAFFAV4AAMABwAfQBwAAgIDXwADAxBNAAEBAF8AAAARAE4REREQBAcaKykBESkCASEFFP4MAfT+DP1EAfQCvAGQA+gAAgBkAAAGpAV4AAIABgAqQCcBAQBJAwEAAgCGBAECAgFfAAEBEAJOAwMAAAMGAwYFBAACAAIFBxYrAQsBJwEhAQRp5eU5/f4GQP3+AZD+cAGQZAOE/HwAAAIAZAAAAyAFeAALAA4ALEApDQEBAAFMAAEBAGEDAQAAEE0EAQICEQJODAwBAAwODA4HBQALAQsFBxYrATIWFRQGIyImNTQ2AwERAcKRzc2Rkc3NzQK8BXjNkZHNzZGRzfqIA4T8fAAAAwBkAAAF3AV4AAsADwATADtAOAAFAAMABQOAAAMBAAMBfgAEAgSGAAEBAGEGAQAAEE0AAgIRAk4BABMSERAPDg0MBwUACwELBwcWKwEyFhUUBiMiJjU0NhMhASEBIQEhAyB8sLB8fLCwGP7U/tQBLAH0ASwBLP7UBXiwfHywsHx8sPqIA4T8fAOEAAACAGQAAAOEBXgAAgAFABlAFgIBAQABTAAAABBNAAEBEQFOExACBxgrEyEBMQEhZAMg/nABkPzgBXj9RP1EAAAAAgBkAAAFFAV4AAMABwAfQBwAAQEAXwAAABBNAAICA18AAwMRA04REREQBAcaKxMhESEVIREhZASw+1AEsPtQBXj8GGT+1AAAAwBkAAAGGAV4AAsAFwAjADhANQgBBAQFYQAFBRBNAwEBAQBhBwIGAwAAEQBOGRgNDAEAHx0YIxkjExEMFw0XBwUACwELCQcWKyEiJjU0NjMyFhUUBiEiJjU0NjMyFhUUBgEiJjU0NjMyFhUUBgGQfLCwfHywsALgfLCwfHywsP3WfLCwfHywsLB8fLCwfHywsHx8sLB8fLADILB8fLCwfHywAAACAGQAAAXcBXgACwAPACRAIQABAQBhAwQCAAAQTQACAhECTgEADw4NDAcFAAsBCwUHFisBMhYVFAYjIiY1NDYBIREhBQ5WeHhWVXl5ASP6iAOEBXh4VlV5eVVWePqIBXgAAAAAAwBkAAAETAV4AAMABwALAGFLsAtQWEAVBQECBAEDAQIDZwAAABBNAAEBEQFOG0uwEFBYQBcAAAAQTQQBAwMCXwUBAgISTQABAREBThtAFQUBAgQBAwECA2cAAAAQTQABAREBTllZQAkRERERERAGBxwrASERIQEzESMhIxEzAV4B9P4MAibIyP2oyMgFePqIBBr9RAK8AAACAGQAAAMgBXgAAwAHACRAIQQBAwABAAMBgAIBAAAQTQABAREBTgQEBAcEBxIREAUHGSsTIREhARMzA2QBLP7UASzIyMgFePqIArwCvP1EAAEAZAAAAyAFeAAFAB9AHAAAAAJfAwECAhBNAAEBEQFOAAAABQAFEREEBxgrAREjEyEDAyDzj/5wyAV4/nD8GAV4AAAAAgBkAAAFFAV4AAQACAAtQCoDAQABAUwAAAABXwQBAQEQTQADAwJfAAICEQJOAAAIBwYFAAQABBEFBxcrAREhEQkBIREhBRT7UAGQAyD8GAPoBXj8fAH0AZD6iAGQAAAAAQBkAAAFFAV4AAgAKEAlBAEBAgFMAAECAAIBAIAAAgIQTQAAAANgAAMDEQNOERIREAQHGisTITUhEQEhASHIASz+cAGQAyD+1PzgAZBkAfQBkPqIAAAAAAEAZAAABRQFeAAJAFZLsAlQWEAdAAMEAAEDcgAAAARfBQEEBBBNAAEBAmAAAgIRAk4bQB4AAwQABAMAgAAAAARfBQEEBBBNAAEBAmAAAgIRAk5ZQA0AAAAJAAkRERERBgcaKwERIRUhESERIREFFP4MAfT7UAH0BXj84GT+DAMgAlgAAAMAZAAABRQFeAADAAgADAAtQCoLAQMBAUwKAQNJAAEBAF8FBAIDAAAQTQADAxEDTgkJCQwJDBERERAGBxorATMRIwEhESAxAREBEQJYyMgBLAGQ/nD+cP5wBXj9RAK8+ogFePqIAZAD6AAAAAEAZAAAA4QFeAACABdAFAEBAEoBAQAAEQBOAAAAAgACAgcWKzMJAWQBkAGQBXj6iAAAAAACAGQAAAV4BXgAAwAHABdAFAIBAAAQTQMBAQERAU4REREQBAcaKxMhEyEBIRMhZAH0yP4MAZAB9Mj+DAV4+ogFePqIAAMAZAAABRQFeAADAAcADQAyQC8ABQUEXwAEBBBNBwMGAwEBAF8CAQAAEQBOBAQAAAwKCQgEBwQHBgUAAwADEQgHFysJASEBIwEhCQEhARchAQP9ARf+1P7pKv7p/tQBFwFBAiv+6wH90gEBAor9dgKK/XYCigLu/XgCAlYAAAAAAgBkAAAFFAV4AAMACAAlQCIIAQIDAUwAAgIDXwADAxBNAAEBAF8AAAARAE4REREQBAcaKykBESE1IREhAQUU/nABkPtQAyABkAGQZAOE/nAAAAAAAgBk//8GcwV4AAIABQAZQBYCAQEAAUwAAAAQTQABAREBThMQAgcYKxMhCQIhZARM/doBwgIm+7QFePw9Ag38PgAAAAABAGQAAAXcBXgAAgARQA4CAQBJAAAAEABOEAEHFysTIRFkBXgFePqIAAAAAAEAZAAABdwFeAACABdAFAEBAEkBAQAAEABOAAAAAgACAgcWKwkBEQXc+ogFePqIBXgAAAACAEYAAAQuA+gAAgAGABxAGQACAQABAgCAAAEBEk0AAAARAE4REREDBxkrCQEhAyEDIQI6AR79xNYD6Nb9xAH0/gwD6P4MAAACAEYAAAOgA+gAAwAHADFALgUBAwIBAgMBgAQBAQACAQB+AAICEk0AAAARAE4EBAAABAcEBwYFAAMAAxEGBxcrCQEhETURIQEBSgJV/KcDWf2rAdD+MAHQSAHQ/jAAAAADAEYAAAOgA+gAAwAHAAsAP0A8AAQBBQEEBYAHAQUCAQUCfgACAwECA34AAQEAXwAAABJNBgEDAxEDTggIBAQICwgLCgkEBwQHEhEQCAcZKxMhESEZASERAREhEUYDWfynA1n8pwFlA+j+4v02AR7+4gFlAR7+4gADAEYAAAS9A+gAAgAFAAgAGkAXBQICAEkBAQACAIYAAgISAk4TEhADBxkrEyEJASEJAiFGAjv+4wEdAjz+4v7i/uMCOwH0/gwB9P4MAfQB9AAAAAACAEYAAAOgA+gAAwAHACJAHwACAQMBAgOAAAEBAF8AAAASTQADAxEDThERERAEBxorEyERIRUhESFGA1n8pwFl/psD6P19R/7iAAAAAgBGAAADoAPoAAMABwAkQCEAAgMBAwIBgAABAAMBAH4AAwMSTQAAABEAThERERAEBxorKQEBITUjASEDn/ynAR4CO4/9NgNZAR5HAoMAAAACAEYAAAOgA+gAAwAHAENLsAlQWEAXAAIDAQACcgADAxJNAAEBAGAAAAARAE4bQBgAAgMBAwIBgAADAxJNAAEBAGAAAAARAE5ZthERERAEBxorKQERKQIBIQOf/psBZf6b/gwBZQH0AR4CygACAEYAAAS9A+gAAgAGACpAJwEBAEkDAQACAIYEAQICAV8AAQESAk4DAwAAAwYDBgUEAAIAAgUHFisBCwEnASEBAyWkoyn+kQR3/pEBHv7iAR5HAoP9fQAAAgBGAAACOgPoAAsADgAsQCkNAQEAAUwAAQEAYQMBAAASTQQBAgIRAk4MDAEADA4MDgcFAAsBCwUHFisBMhYVFAYjIiY1NDYDAREBQGiSkmhokpKSAfQD6JJoaJKSaGiS/BgCg/19AAADAEYAAAQvA+gACwAPABMAO0A4AAUAAwAFA4AAAwEAAwF+AAQCBIYAAQEAYQYBAAASTQACAhECTgEAExIREA8ODQwHBQALAQsHBxYrATIWFRQGIyImNTQ2EyMDMwEzEyMCOll9fVlZfX0S19bWAWXX1tYD6H5YWX5+WVh+/BgCg/19AoMAAAAAAgBGAAACggPoAAIABQAZQBYCAQEAAUwAAAASTQABAREBThMQAgcYKxMhATEBIUYCO/7jAR39xQPo/gz+DAAAAAIARgAAA6AD6AADAAcAIkAfAAIBAwECA4AAAQEAXwAAABJNAAMDEQNOEREREAQHGisTIREhFSEVIUYDWfynA1n8pwPo/TZI1gAAAAADAEYAAARZA+gACwAXACMAOEA1CAEEBAVhAAUFEk0DAQEBAGEHAgYDAAARAE4ZGA0MAQAfHRgjGSMTEQwXDRcHBQALAQsJBxYrISImNTQ2MzIWFRQGISImNTQ2MzIWFRQGASImNTQ2MzIWFRQGARxYfn5YWX5+Ag5Zfn5ZWH5+/nRYfn5YWX5+flhZfn5ZWH5+WFl+fllYfgI7fllYfn5YWX4AAAIARgAABC4D6AALAA8AJEAhAAEBAGEDBAIAABJNAAICEQJOAQAPDg0MBwUACwELBQcWKwEyFhUUBiMiJjU0NhMhESEDmz1WVj09VlbQ/BgCgwPoVj09VlY9PVb8GAPoAAMARgAAAxED6AADAAcACwAhQB4FAQIEAQMBAgNnAAAAEk0AAQERAU4RERERERAGBxwrEyERIQEzESMhIxEz+QFl/psBiI+P/lSPjwPo/BgC7v4MAfQAAAACAEYAAAI6A+gAAwAHACRAIQQBAwABAAMBgAIBAAASTQABAREBTgQEBAcEBxIREAUHGSsTMxEjGwEzA0bW1taPj48D6PwYAfQB9P4MAAAAAAEARgAAAjoD6AAFACJAHwAAAgECAAGAAwECAhJNAAEBEQFOAAAABQAFEREEBxgrAREjEyEDAjqtZv7ijwPo/uL9NgPoAAAAAAIARgAAA6AD6AAEAAgALUAqAwEAAQFMAAAAAV8EAQEBEk0AAwMCXwACAhECTgAACAcGBQAEAAQRBQcXKwERIREJASERIQOf/KcBHgI7/TYCygPo/X0BZQEe/BgBHgAAAAEARgAAA6AD6AAIACpAJwQBAQIBTAABAgACAQCAAAADAgADfgACAhJNAAMDEQNOERIREAQHGisTMzUhEQEhAyGN1/7iAR4CO9b9xAEeRwFlAR78GAAAAAABAEYAAAOgA+gACQAyQC8AAwQABAMAgAAAAQQAAX4AAQIEAQJ+BQEEBBJNAAICEQJOAAAACQAJEREREQYHGisBESEVIREhESERA5/+mwFl/KcBZQPo/cVI/psCOwGtAAADAEYAAAOgA+gAAwAIAAwALUAqCwEDAQFMCgEDSQABAQBfBQQCAwAAEk0AAwMRA04JCQkMCQwREREQBgcaKwEzESMTIREgMQERAREBq4+P1gEe/uL+4/7iA+j+DAH0/BgD6PwYAR4CygAAAAABAEYAAAKCA+gAAgAXQBQBAQBKAQEAABEATgAAAAIAAgIHFiszCQFGAR4BHQPo/BgAAAAAAgBGAAAD5wPoAAMABwAXQBQCAQAAEk0DAQEBEQFOEREREAQHGisTIRMhASETIUYBZY/+mwEeAWWP/poD6PwYA+j8GAADAEYAAAOgA+gAAwAHAA0AMkAvAAUFBF8ABAQSTQcDBgMBAQBfAgEAABEATgQEAAAMCgkIBAcEBwYFAAMAAxEIBxcrARMjAyMDIxsBIQMXIRMC2MfWxx/H1sfmAYzGAf5ytgHQ/jAB0P4wAdACGP4xAQGqAAIARgAAA6AD6AADAAgAJUAiCAECAwFMAAICA18AAwMSTQABAQBfAAAAEQBOEREREAQHGispAREhNSERIQEDn/7iAR78pwI7AR4BHkcCg/7iAAAAAAIARv//BJoD6AACAAUAGUAWAgEBAAFMAAAAEk0AAQERAU4TEAIHGCsTIQkCIUYDEv53AUEBifzuA+j9UAF3/VEAAAAAAQBkA2sCvAV4AAIAFUASAQEASgEBAAB2AAAAAgACAgcWKxMJAWQBLAEsA2sCDf3zAAAAAAEAZANrArwFeAACABVAEgEBAEoBAQAAdgAAAAIAAgIHFisTCQFkASwBLANrAg398wAAAAABAGQDawK8BXgAAgAVQBIBAQBKAQEAAHYAAAACAAICBxYrEwkBZAEsASwDawIN/fMAAAAAAQBkA2sCvAV4AAIAFUASAQEASgEBAAB2AAAAAgACAgcWKxMJAWQBLAEsA2sCDf3zAAAAAAEAAAABAAD6qVlhXw889QAPCAAAAAAA4clPygAAAADhyqm2AEYAAAakBZoAAAAHAAIAAAAAAAAAAQAABrv+VAAACUIARgBGBqQAAwAAAAAAAAAAAAAAAAAAAOsFmwC0AfwAAAH0AGQDIABkBTgAAAP2AAAGSgAABpMAAAMgAGQGQABkBkAAZASwAGQEsABkA4QAZASwAGQGQABkBkAAZAZAAGQGQABkBkAAZAZAAGQGQABkBkAAZAZAAGQGQABkBkAAZAZAAGQEsABkAi0AAASwAGQEsABkBLAAZAV4AGQH4wAABkAAZAV4AGQFeABkBwgAZAV4AGQFeABkBXgAZAcIAGQDhABkBkAAZAPoAGQFeABkBnwAZAZAAGQEsABkA4QAZAOEAGQFeABkBXgAZAV4AGQFeABkA+gAZAXcAGQFeABkBXgAZAbWAGQGQABkAjkAAAZAAGQD9gAABAAAAAQAAAAEdABGA+UARgPlAEYFAwBGA+UARgPlAEYD5QBGBQMARgKAAEYEdABGAscARgPlAEYEnwBGBHQARgNWAEYCgABGAoAARgPlAEYD5QBGA+UARgPlAEYCxwBGBC0ARgPlAEYD5QBGBN8ARgP2AAAD9gAAA/YAAAP2AAACoAAABHMAAAP2AAAD9gAAA/YAAAP2AAAD9gAABAAAAAaKAAACiAAAA7AAAAP2AAAGigAABAAAAAKiAAAD9gAAA/YAAAP2AAAEAAAABJwAAAQAAAAB/AAABAAAAAP2AAAF8gAAA7AAAAasAAAJQgAABqwAAALsAAAGBAAABgQAAAYEAAAGBAAABgQAAAYEAAAIKgAABXcAAAR/AAAEfwAABH8AAAR/AAACkQAAApEAAAKRAAACkQAABe4AAAYSAAAGTgAABk4AAAZOAAAGTgAABk4AAAP2AAAGTgAABd0AAAXdAAAF3QAABd0AAATRAAAEYAAABOMAAAOaAAADmgAAA5oAAAOaAAADmgAAA5oAAAWrAAADiQAAA40AAAONAAADjQAAA40AAAICAAACAgAAAgIAAAICAAAEcwAABFQAAAPyAAAD8gAAA/IAAAPyAAAD8gAAA/YAAAPyAAAEIwAABCMAAAQjAAAEIwAAA2QAAAPyAAADZAAAAgIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEVAAACAAAAAMgAGQDIABkAi0AAAMgAGQDIABkA44AAAP2AAAD9gAABAAAAAgAAAACdwAAAncAAAFWAAAD9gAAA/YAAAfsAAAD9gAACN8AAAXZAAAD9gAABDkAAAXrAAAEtgAAA/YAAAP2AAAD9gAAApkAAAP2AAAD9gAAA/YAAAQxAAAEOQAAAAAAKgAqAGAAegB6AHoAegB6AJQAqgDEAPwBIgE6AV4BdgGOAcAB4AIIAioCSAJ0ArAC1AL8AxoDLgMuA04DegOaA+oD6gQOBDwEeASiBMYE7AUQBTwFcAW2BdYF+gZMBn4GygbyBxQHRAdwB7IH6AgCCCQIZAiOCLAIxgjGCOAI4AjgCOAJBAk0CXAJmgnACegKHgpKCn4KwgriCwgLWguKC7YL3gwCDDIMXgyODMQM3g0ADToNZA2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDYYNhg2GDaANug26DdQN7g3uDe4N7g3uDe4N7g3uDe4N7g3uDe4N7g3uDe4N7g3uDe4N7g3uDe4N7g3uDe4N7g3uDe4N7gABAAAA6wAkAAQAAAAAAAIAEgAzAI0AAABQDgwAAAAAAAAABwBaAAMAAQQJAAEAHgAAAAMAAQQJAAIADgAeAAMAAQQJAAMAOgAsAAMAAQQJAAQAHgBmAAMAAQQJAAUAegCEAAMAAQQJAAYAHgD+AAMAAQQJAAoAgAEcAEUAbgBkAGYAaQBlAGwAZABCAHkAQgB1AHQAYQBuAFIAZQBnAHUAbABhAHIARQBuAGQAZgBpAGUAbABkAEIAeQBCAHUAdABhAG4AOgBWAGUAcgBzAGkAbwBuACAAMQAuADAAMAAwAEUAbgBkAGYAaQBlAGwAZABCAHkAQgB1AHQAYQBuAFYAZQByAHMAaQBvAG4AIAAxAC4AMAAwADAAOwBKAGEAbgB1AGEAcgB5ACAAMQA1ACwAIAAyADAAMgA0ADsARgBvAG4AdABDAHIAZQBhAHQAbwByACAAMQA1AC4AMAAuADAALgAyADkANQA1ACAANgA0AC0AYgBpAHQARQBuAGQAZgBpAGUAbABkAEIAeQBCAHUAdABhAG4AVABoAGkAcwAgAGYAbwBuAHQAIAB3AGEAcwAgAGMAcgBlAGEAdABlAGQAIAB1AHMAaQBuAGcAIABGAG8AbgB0AEMAcgBlAGEAdABvAHIAIAAxADUALgAwACAAZgByAG8AbQAgAEgAaQBnAGgALQBMAG8AZwBpAGMALgBjAG8AbQAAAAIAAAAAAAD/JwCWAAAAAAAAAAAAAAAAAAAAAAAAAAAA6wAAAAMABAAFAAYABwAIAAkACgALAAwADQAOAA8BAgARABIAEwAUABUAFgAXABgAGQAaABsAHAAdAB4AHwAgACEAIgAjACQAJQAmACcAKAApACoAKwAsAC0ALgAvADAAMQAyADMANAA1ADYANwA4ADkAOgA7ADwAPQA+AD8AQABBAEIAQwBEAEUARgBHAEgASQBKAEsATABNAE4ATwBQAFEAUgBTAFQAVQBWAFcAWABZAFoAWwBcAF0AXgBfAGAAYQCjAIQAhQC9AJYA6ACGAI4AiwCdAQMApACKANoAgwCTAPIA8wCNAJcAiADDAN4A8QCeAQQA9QD0APYAogCtAMkAxwCuAGIAYwCQAGQAywBlAMgAygDPAMwAzQDOAOkAZgDTANAA0QCvAGcA8ACRANYA1ADVAGgA6wDtAIkAagBpAGsAbQBsAG4AoABvAHEAcAByAHMAdQB0AHYAdwDqAHgAegB5AHsAfQB8ALgAoQB/AH4AgACBAOwA7gC6AQUBBgEHAQgBCQEKAQsBDAENAQ4BDwCyALMAtgC3AMQAtAC1AMUAggDCAIcAqwC+AL8AvAEQAREBEgETARQAjAEVARYBFwEYAO8BGQCSAJwBGgEbARwAwADBC2h5cGhlbm1pbnVzDWd1aWxsZW1ldGxlZnQOZ3VpbGxlbWV0cmlnaHQIaWRvdGxlc3MJZ3JhdmVjb21iCWFjdXRlY29tYg5jaXJjdW1mbGV4Y29tYgl0aWxkZWNvbWIKbWFjcm9uY29tYg1kb3RhY2NlbnRjb21iDGRpZXJlc2lzY29tYghyaW5nY29tYgljYXJvbmNvbWILY2VkaWxsYWNvbWIPZnJlbmNoZnJhbmNzaWduCGxpcmFzaWduCnBlc2V0YXNpZ24EZXVybwpudW1lcm9zaWduE3BhcnRpYWxkaWZmZXJlbnRpYWwJaW5jcmVtZW50C25hcnlwcm9kdWN0DW5hcnlzdW1tYXRpb24Kc3F1YXJlcm9vdA1hbG1vc3RlcXVhbHRvEWxlc3N0aGFub3JlcXVhbHRvFGdyZWF0ZXJ0aGFub3JlcXVhbHRvAAEAAf//AA8AAAAAAAAAAAAAAAAAAAAAAAAAAACPAI8BZQH0AfQD6AV4AAAD6APoAAAAAAV4AAAD6APoAAAAALAALCCwAFVYRVkgIEu4AA5RS7AGU1pYsDQbsChZYGYgilVYsAIlYbkIAAgAY2MjYhshIbAAWbAAQyNEsgABAENgQi2wASywIGBmLbACLCMhIyEtsAMsIGSzAxQVAEJDsBNDIGBgQrECFENCsSUDQ7ACQ1R4ILAMI7ACQ0NhZLAEUHiyAgICQ2BCsCFlHCGwAkNDsg4VAUIcILACQyNCshMBE0NgQiOwAFBYZVmyFgECQ2BCLbAELLADK7AVQ1gjISMhsBZDQyOwAFBYZVkbIGQgsMBQsAQmWrIoAQ1DRWNFsAZFWCGwAyVZUltYISMhG4pYILBQUFghsEBZGyCwOFBYIbA4WVkgsQENQ0VjRWFksChQWCGxAQ1DRWNFILAwUFghsDBZGyCwwFBYIGYgiophILAKUFhgGyCwIFBYIbAKYBsgsDZQWCGwNmAbYFlZWRuwAiWwDENjsABSWLAAS7AKUFghsAxDG0uwHlBYIbAeS2G4EABjsAxDY7gFAGJZWWRhWbABK1lZI7AAUFhlWVkgZLAWQyNCWS2wBSwgRSCwBCVhZCCwB0NQWLAHI0KwCCNCGyEhWbABYC2wBiwjISMhsAMrIGSxB2JCILAII0KwBkVYG7EBDUNFY7EBDUOwAWBFY7AFKiEgsAhDIIogirABK7EwBSWwBCZRWGBQG2FSWVgjWSFZILBAU1iwASsbIbBAWSOwAFBYZVktsAcssAlDK7IAAgBDYEItsAgssAkjQiMgsAAjQmGwAmJmsAFjsAFgsAcqLbAJLCAgRSCwDkNjuAQAYiCwAFBYsEBgWWawAWNgRLABYC2wCiyyCQ4AQ0VCKiGyAAEAQ2BCLbALLLAAQyNEsgABAENgQi2wDCwgIEUgsAErI7AAQ7AEJWAgRYojYSBkILAgUFghsAAbsDBQWLAgG7BAWVkjsABQWGVZsAMlI2FERLABYC2wDSwgIEUgsAErI7AAQ7AEJWAgRYojYSBksCRQWLAAG7BAWSOwAFBYZVmwAyUjYUREsAFgLbAOLCCwACNCsw0MAANFUFghGyMhWSohLbAPLLECAkWwZGFELbAQLLABYCAgsA9DSrAAUFggsA8jQlmwEENKsABSWCCwECNCWS2wESwgsBBiZrABYyC4BABjiiNhsBFDYCCKYCCwESNCIy2wEixLVFixBGREWSSwDWUjeC2wEyxLUVhLU1ixBGREWRshWSSwE2UjeC2wFCyxABJDVVixEhJDsAFhQrARK1mwAEOwAiVCsQ8CJUKxEAIlQrABFiMgsAMlUFixAQBDYLAEJUKKiiCKI2GwECohI7ABYSCKI2GwECohG7EBAENgsAIlQrACJWGwECohWbAPQ0ewEENHYLACYiCwAFBYsEBgWWawAWMgsA5DY7gEAGIgsABQWLBAYFlmsAFjYLEAABMjRLABQ7AAPrIBAQFDYEItsBUsALEAAkVUWLASI0IgRbAOI0KwDSOwAWBCIGC3GBgBABEAEwBCQkKKYCCwFCNCsAFhsRQIK7CLKxsiWS2wFiyxABUrLbAXLLEBFSstsBgssQIVKy2wGSyxAxUrLbAaLLEEFSstsBsssQUVKy2wHCyxBhUrLbAdLLEHFSstsB4ssQgVKy2wHyyxCRUrLbArLCMgsBBiZrABY7AGYEtUWCMgLrABXRshIVktsCwsIyCwEGJmsAFjsBZgS1RYIyAusAFxGyEhWS2wLSwjILAQYmawAWOwJmBLVFgjIC6wAXIbISFZLbAgLACwDyuxAAJFVFiwEiNCIEWwDiNCsA0jsAFgQiBgsAFhtRgYAQARAEJCimCxFAgrsIsrGyJZLbAhLLEAICstsCIssQEgKy2wIyyxAiArLbAkLLEDICstsCUssQQgKy2wJiyxBSArLbAnLLEGICstsCgssQcgKy2wKSyxCCArLbAqLLEJICstsC4sIDywAWAtsC8sIGCwGGAgQyOwAWBDsAIlYbABYLAuKiEtsDAssC8rsC8qLbAxLCAgRyAgsA5DY7gEAGIgsABQWLBAYFlmsAFjYCNhOCMgilVYIEcgILAOQ2O4BABiILAAUFiwQGBZZrABY2AjYTgbIVktsDIsALEAAkVUWLEOBkVCsAEWsDEqsQUBFUVYMFkbIlktsDMsALAPK7EAAkVUWLEOBkVCsAEWsDEqsQUBFUVYMFkbIlktsDQsIDWwAWAtsDUsALEOBkVCsAFFY7gEAGIgsABQWLBAYFlmsAFjsAErsA5DY7gEAGIgsABQWLBAYFlmsAFjsAErsAAWtAAAAAAARD4jOLE0ARUqIS2wNiwgPCBHILAOQ2O4BABiILAAUFiwQGBZZrABY2CwAENhOC2wNywuFzwtsDgsIDwgRyCwDkNjuAQAYiCwAFBYsEBgWWawAWNgsABDYbABQ2M4LbA5LLECABYlIC4gR7AAI0KwAiVJiopHI0cjYSBYYhshWbABI0KyOAEBFRQqLbA6LLAAFrAXI0KwBCWwBCVHI0cjYbEMAEKwC0MrZYouIyAgPIo4LbA7LLAAFrAXI0KwBCWwBCUgLkcjRyNhILAGI0KxDABCsAtDKyCwYFBYILBAUVizBCAFIBuzBCYFGllCQiMgsApDIIojRyNHI2EjRmCwBkOwAmIgsABQWLBAYFlmsAFjYCCwASsgiophILAEQ2BkI7AFQ2FkUFiwBENhG7AFQ2BZsAMlsAJiILAAUFiwQGBZZrABY2EjICCwBCYjRmE4GyOwCkNGsAIlsApDRyNHI2FgILAGQ7ACYiCwAFBYsEBgWWawAWNgIyCwASsjsAZDYLABK7AFJWGwBSWwAmIgsABQWLBAYFlmsAFjsAQmYSCwBCVgZCOwAyVgZFBYIRsjIVkjICCwBCYjRmE4WS2wPCywABawFyNCICAgsAUmIC5HI0cjYSM8OC2wPSywABawFyNCILAKI0IgICBGI0ewASsjYTgtsD4ssAAWsBcjQrADJbACJUcjRyNhsABUWC4gPCMhG7ACJbACJUcjRyNhILAFJbAEJUcjRyNhsAYlsAUlSbACJWG5CAAIAGNjIyBYYhshWWO4BABiILAAUFiwQGBZZrABY2AjLiMgIDyKOCMhWS2wPyywABawFyNCILAKQyAuRyNHI2EgYLAgYGawAmIgsABQWLBAYFlmsAFjIyAgPIo4LbBALCMgLkawAiVGsBdDWFAbUllYIDxZLrEwARQrLbBBLCMgLkawAiVGsBdDWFIbUFlYIDxZLrEwARQrLbBCLCMgLkawAiVGsBdDWFAbUllYIDxZIyAuRrACJUawF0NYUhtQWVggPFkusTABFCstsEMssDorIyAuRrACJUawF0NYUBtSWVggPFkusTABFCstsEQssDsriiAgPLAGI0KKOCMgLkawAiVGsBdDWFAbUllYIDxZLrEwARQrsAZDLrAwKy2wRSywABawBCWwBCYgICBGI0dhsAwjQi5HI0cjYbALQysjIDwgLiM4sTABFCstsEYssQoEJUKwABawBCWwBCUgLkcjRyNhILAGI0KxDABCsAtDKyCwYFBYILBAUVizBCAFIBuzBCYFGllCQiMgR7AGQ7ACYiCwAFBYsEBgWWawAWNgILABKyCKimEgsARDYGQjsAVDYWRQWLAEQ2EbsAVDYFmwAyWwAmIgsABQWLBAYFlmsAFjYbACJUZhOCMgPCM4GyEgIEYjR7ABKyNhOCFZsTABFCstsEcssQA6Ky6xMAEUKy2wSCyxADsrISMgIDywBiNCIzixMAEUK7AGQy6wMCstsEkssAAVIEewACNCsgABARUUEy6wNiotsEossAAVIEewACNCsgABARUUEy6wNiotsEsssQABFBOwNyotsEwssDkqLbBNLLAAFkUjIC4gRoojYTixMAEUKy2wTiywCiNCsE0rLbBPLLIAAEYrLbBQLLIAAUYrLbBRLLIBAEYrLbBSLLIBAUYrLbBTLLIAAEcrLbBULLIAAUcrLbBVLLIBAEcrLbBWLLIBAUcrLbBXLLMAAABDKy2wWCyzAAEAQystsFksswEAAEMrLbBaLLMBAQBDKy2wWyyzAAABQystsFwsswABAUMrLbBdLLMBAAFDKy2wXiyzAQEBQystsF8ssgAARSstsGAssgABRSstsGEssgEARSstsGIssgEBRSstsGMssgAASCstsGQssgABSCstsGUssgEASCstsGYssgEBSCstsGcsswAAAEQrLbBoLLMAAQBEKy2waSyzAQAARCstsGosswEBAEQrLbBrLLMAAAFEKy2wbCyzAAEBRCstsG0sswEAAUQrLbBuLLMBAQFEKy2wbyyxADwrLrEwARQrLbBwLLEAPCuwQCstsHEssQA8K7BBKy2wciywABaxADwrsEIrLbBzLLEBPCuwQCstsHQssQE8K7BBKy2wdSywABaxATwrsEIrLbB2LLEAPSsusTABFCstsHcssQA9K7BAKy2weCyxAD0rsEErLbB5LLEAPSuwQistsHossQE9K7BAKy2weyyxAT0rsEErLbB8LLEBPSuwQistsH0ssQA+Ky6xMAEUKy2wfiyxAD4rsEArLbB/LLEAPiuwQSstsIAssQA+K7BCKy2wgSyxAT4rsEArLbCCLLEBPiuwQSstsIMssQE+K7BCKy2whCyxAD8rLrEwARQrLbCFLLEAPyuwQCstsIYssQA/K7BBKy2whyyxAD8rsEIrLbCILLEBPyuwQCstsIkssQE/K7BBKy2wiiyxAT8rsEIrLbCLLLILAANFUFiwBhuyBAIDRVgjIRshWVlCK7AIZbADJFB4sQUBFUVYMFktAEu4AMhSWLEBAY5ZsAG5CAAIAGNwsQAHQrIZAQAqsQAHQrMNCQEKKrEAB0KzFgYBCiqxAAhCugOAAAEACyqxAAlCugCAAAEACyq5AAMAAESxJAGIUViwQIhYuQADAGREsSgBiFFYuAgAiFi5AAMAAERZG7EnAYhRWLoIgAABBECIY1RYuQADAABEWVlZWVmzEAYBDiq4Af+FsASNsQIARLMFZAYAREQA") format("truetype");
      }
      /* endfield-build/2026-10-06-darker-dim — read this to tell which build's sheet is mounted.
         Kept literal (no template interpolation): check.js requires the stylesheet literal to be
         interpolation-free. test/theme-sheet-refresh.test.js pins it equal to SHEET_MARKER. */
      /* ================= typography: SCOPED to the theme's own elements =====
         The theme used to redeclare the app's two font TOKENS at :root:
             --dsw-font-family: Arial, ...      -> dropped, see below
             --ds-font-family-code: <mono list> -> dropped (see the note under it)
         and that is what broke third-party widgets.

         WHY IT BROKE THEM. The app declares --dsw-font-family at :root and then
         renders the UI root font from it — dsh-web-frontend ships exactly
         'body{font-family:var(--dsw-font-family, <system stack>)}'. A :root
         declaration WINS over the app's own :root one, so the entire UI root
         font became Arial; a widget injected into the app root (DeepSeek-
         Balance-Whale-Widget and friends) carries 'font-family:inherit' and
         therefore inherited Arial, losing its own face for its balance digits.
         The root font token is a SHARED PUBLIC INTERFACE of the app, not a
         theme-private knob: overriding it silently restyles every third-party
         component on the page, so this theme no longer touches either token.

         WHAT KEEPS THE LOOK. The theme's industrial editorial face lives in
         --edge-font, declared on body and applied ONLY to elements this theme
         owns: the boot plate, the watermark wordmark, and the settings panel.
         --dsw-font-family is still READ on those elements, as the trailing
         fallback of that stack, so nothing outside the theme is ever affected
         while the app's own font configuration stays part of the protocol. The
         ORDER of that stack matters and is documented where it is declared —
         flipping it re-types the boot plate.

         The code token went for the same reason. It is nearly identical to the
         app's own list (only the final fallbacks differ: Liberation Mono, Menlo,
         Courier, PingFang SC, Microsoft YaHei here vs Helvetica, Arial,
         sans-serif in the app), so dropping the override is visually inert on
         every code surface the theme does not own.

         NO GLOBAL TEXT PROPERTIES EITHER. There is deliberately no 'body { ... }'
         rule setting font-family / font-feature-settings / font-variant-*: all
         three inherit, so all three leak into injected third-party nodes exactly
         the way the token did. openType features belong on the specific elements
         that measure with them instead (see the loader's own tabular figures). */
      /* ================= accent palette =================================
         Every accent value in this stylesheet reads from the variables below
         instead of a literal, so the whole theme repaints from ONE declaration
         block. Four palettes ship:

           谷地黄 (default)  signal yellow  #fff500 — the Endfield site accent
           武陵青            teal-cyan      #14d0d0
           重燃赤            campaign red   #ff3b2e — the 危机合约 key art
           浸蓝              key-art indigo #7d6fff — the 浸蓝测试作战 key art

         WHY THIS BLOCK IS ON body AND NOT :root. The app applies its theme
         tokens as INLINE STYLES ON <body> (dsh-client-ui-layout does
         body.style.setProperty(name, value) for every token in the snapshot).
         A custom property declared at :root that substitutes one of those
         tokens is resolved AT THE html ELEMENT, where the token does not
         exist, so it becomes guaranteed-invalid and computes to nothing.
         That was not theory: the shipped --edge-line / --edge-paper /
         --edge-soft were declared at :root and measured EMPTY in a real
         browser, which silently disabled the themed scrollbar
         (scrollbar-color computed to 'auto') and left the table/hairline
         rules falling back. Moving them onto body is what makes them resolve
         (see test/probe-edge-line.js).

         The same fact is what makes the palette switch free: the theme's
         token overrides are values like var(--edge-accent), body carries the
         palette class, so flipping the class re-resolves every token and
         every rule below with NO JavaScript repaint at all — verified in a
         real browser (test/probe-css.js), not assumed.

         --edge-accent-rgb is the same colour as a bare comma list, because
         rgba() needs channels rather than a hex; substituting a comma-list
         custom property inside rgba() is legal and was verified in the same
         probe. Keeping both in one place is why the ~30 translucent washes
         did not have to become 60 declarations.

         Values are MEASURED, not chosen — see test/palette-contrast.test.js,
         which fails the build if any of them stops clearing its bar:
           ink #101110 on the accent   16.50 / 9.88 / 5.33 / 5.04:1 (AA chips)
           accent as dark-mode ink     15.26 / 9.14 / 4.93 / 4.66:1 (icon floor 3,
             text floor 4.5 — the two darkest palettes have no room to spare)
         (谷地黄 / 武陵青 / 重燃赤 / 浸蓝, same order as the list above.) */
      body {
        --edge-accent: #fff500;
        --edge-accent-rgb: 255, 245, 0;
        /* Hover/pressed step of the accent, still carrying ink-coloured text:
           谷地黄 13.60:1 · 武陵青 5.31:1. */
        --edge-accent-deep: #e8e000;
        /* The one place the accent must survive on CREAM as a fill (the light
           deepseek-450 slot): pure signal yellow is nearly paper-white there,
           so light mode uses a darkened step of the same hue. */
        --edge-accent-onpaper: #d9c700;
        /* Turn-status gradient text stops — see the long note on that rule.
           Gradient text paints glyphs with EVERY stop, and reduced-motion pins
           the mid band permanently inside the letters, so all four clear AA
           against both surfaces of their mode:
             谷地黄 light #6b5d00 5.35 / mid #3f3600 9.82
                    dark  #fff500 15.26 / mid #a08a00 5.11
             武陵青 light #006a6a 5.22 / mid #003f3f 9.58
                    dark  #14d0d0 9.14 / mid #7ee7e7 12.06 */
        --edge-status-light: #6b5d00;
        --edge-status-light-mid: #3f3600;
        --edge-status-dark: #fff500;
        --edge-status-dark-mid: #a08a00;
        /* Hero backdrop glow alpha, per scheme. These are the measured values
           from the note on that rule: the replacement must not change how deep
           the hero reads compared with the app's own #6187D8 at 8%. */
        --edge-glow-light: 0.08;
        --edge-glow-dark: 0.05;
      }
      /* ---------- 武陵青 (teal-cyan, #14d0d0) ----------
         Only the palette changes here; paper, ink, borders and the semantic
         state colours (error red, success green, warn amber) are shared, so
         this block is exactly the set of values that carry the accent hue.

         BRIGHTNESS. The first version shipped #0daaaa (the literal
         rgb(13, 170, 170) that was asked for) and read as too dark next to the
         signal yellow it alternates with — measured, that is not a matter of
         taste: relative luminance was 31.7% against the yellow's 86.6%, so on a
         near-black page the cyan chip carried barely a third of the presence.
         #14d0d0 keeps the same hue axis (R low, G == B, so it is still the same
         teal rather than drifting toward grey-cyan) and lifts luminance to
         49.8% — 57% brighter — while every measured invariant still holds:
           ink #101110 on the chip   6.62 -> 9.88:1   (AA, and now better)
           chip as dark-mode ink     6.62 -> 9.88:1   (icon floor is 3)
         It is deliberately NOT taken to the yellow's luminance: past ~#16dcdc
         the light-mode chip stops separating from cream (1.39:1 at #16dcdc
         versus 1.56:1 here), and a cyan that pale reads white-ish rather than
         teal. This is the brightest step that still looks like 武陵青 in both
         schemes. */
      body.theme-endfield-wuling {
        --edge-accent: #14d0d0;
        /* Same colour, channel-list form, for the ~30 rgba() washes. Derived from
           the hex above and kept beside it so the two cannot drift. */
        --edge-accent-rgb: 20, 208, 208;
        /* Hover step. Chosen to match the PERCEPTUAL drop the yellow palette uses
           (#fff500 -> #e8e000 is ΔY 19.9) rather than a copied percentage, so
           hover feels equally strong in both palettes: ΔY 19.7 here, 7.72:1 under
           ink text. */
        --edge-accent-deep: #10b8b8;
        /* Cyan is still far darker than yellow under ink (9.88 vs 16.50), so it
           needs no separate on-cream step — the accent itself reads on paper. */
        --edge-accent-onpaper: #14d0d0;
        /* Light mode dips deep, exactly as the yellow palette does: on cream no
           tint above #007070 clears AA on both surfaces, and that is a property of
           the paper, not of how bright the accent is — so these two are unchanged
           by the brightening. */
        --edge-status-light: #006a6a;
        --edge-status-light-mid: #003f3f;
        --edge-status-dark: #14d0d0;
        /* Dark mode LIFTS for its mid band instead of dipping like yellow's
           #a08a00: a darker cyan mid stop measured 3.54:1 and failed, because cyan
           at this lightness has less headroom below it than yellow does. Raised
           with the accent so the shimmer keeps a visible band: #7ee7e7 is 12.06:1
           and ΔY 40.6 from the accent (the old #4fd6d6 would now sit only ΔY 27.8
           away and read flatter). */
        --edge-status-dark-mid: #7ee7e7;
        /* Cyan carries real luminance where yellow is nearly neutral on cream, so
           the glow alphas are measured rather than inherited. Both stay inside the
           depth of the #6187D8 glow they replace (budget: light 9.90, dark 11.28).
           Dark comes down from 0.05 to 0.04 because the brighter accent lifts a
           near-black page faster: 0.05 now measures |ΔY| 7.6 where the old cyan
           measured 6.0. */
        --edge-glow-light: 0.08;
        --edge-glow-dark: 0.04;
      }
      /* ---------- 重燃赤 (campaign red, #ff3b2e) ----------
         Sampled from the 危机合约 / 重燃测试作战 key art, then measured against the
         same surfaces as the other two. Red is the one hue on this list that is
         NOT free to move in both directions, and every value below is a
         consequence of that, not a preference.

         WHY THE HOVER STEP GOES UP. The other two palettes dip the accent on
         hover (#fff500 -> #e8e000, #14d0d0 -> #10b8b8) because both keep real
         luminance headroom under ink. Red does not: a dip of the same visual size
         lands on #e02317, which seats ink at 3.99:1 — below AA, i.e. the hover
         state of every chip and primary button becomes unreadable. There is no
         darker red that both clears 4.5:1 under ink AND reads as a different
         colour. So this palette ignites instead of pressing: #ff5f4d lifts ink to
         6.30:1 and is a visible step (L 24.6% -> 30.0%) at the same time. That is
         a deliberate asymmetry with the other two palettes, and the reason the
         variable is not repo-wide assumed to mean "darker".

         THE REST, measured (worst surface of each role):
           ink #101110 on the accent          5.33:1   (solid chips/buttons, AA)
           accent as dark-mode icon/link ink  4.93:1   on #181a18 (floor is 3)
           accent as TEXT on cream            2.89:1   on #e8e8e2 — erasure, so
             light mode uses #b01f14 for accent-as-text (5.59) exactly as the
             other palettes sink their own hue; #ff3b2e survives there only as a
             FILL (3.16:1 on the panel, which is what a fill needs)
           turn status, light  #b01f14 / #7a1109   5.59 / 8.93 on both surfaces
           turn status, dark   #ff3b2e / #ff7a55   4.93 / 6.81 on both surfaces
             (the dark mid band LIFTS, like cyan's, not dips like yellow's: a
             darker red mid stop falls off AA immediately — red has almost no
             headroom below #ff3b2e)

         GLOW. Red carries real luminance on cream, so the alphas are measured
         against the same budget as the other palettes (blue replacement + 2 Y):
         light 0.06 gives |ΔY| 7.91 (budget 9.90), dark 0.10 gives 8.30 (11.28).
         Both are louder than cyan's, and 0.08 / 0.12 would blow the light budget
         outright — red at cyan's alpha reads as a stain, not a breath. */
      body.theme-endfield-ember {
        --edge-accent: #ff3b2e;
        /* Same colour, channel-list form, for the ~30 rgba() washes. */
        --edge-accent-rgb: 255, 59, 46;
        /* The IGNITION step — see the note above; brighter, not deeper. */
        --edge-accent-deep: #ff5f4d;
        /* Red under ink is 2.75:1, so light-mode fill text is paper, not ink.
           This is the fill step that still separates from cream: 5.59:1. */
        --edge-accent-onpaper: #b01f14;
        --edge-status-light: #b01f14;
        --edge-status-light-mid: #7a1109;
        --edge-status-dark: #ff3b2e;
        --edge-status-dark-mid: #ff7a55;
        /* Destructive control. Not derivable from the accent here: the app's own
           error red (#ff3b30) and this accent (#ff3b2e) are the same colour to the
           eye, so 确认 and 拒绝 in the approval band would be indistinguishable at
           the one moment they must not be. Danger drops to the key art's blood
           tone instead (bone text 9.76:1). */
        --edge-danger: #7c1414;
        --edge-glow-light: 0.06;
        --edge-glow-dark: 0.1;
      }
      /* ---------- 浸蓝 (key-art indigo, #7d6fff) ----------
         Sampled from 危机合约 / 浸蓝测试作战. The field type of that key art is
         #0a06d0 — hue 241, L* 26 — a blue that fills a poster at 300px and even
         there reads as a watermark.

         WHY THE ACCENT IS NOT THAT VALUE. A chip is not a poster. #0a06d0 against
         the near-black page measures 1.76:1: the row, the badge and the primary
         button would be present but unseen — the same failure as the rejected
         #0daaaa cyan, one order of magnitude worse. So the accent is that blue
         lifted along its own hue axis to #7d6fff (L* 55). It is the largest lift
         of the four palettes, and the only one that does not preserve the art's
         value; the hue is preserved instead (246 vs 241), and R > G is pinned by
         the test so this can never drift onto the app's own royal blue (#4d6bfe,
         hue 229, G > R) and read as "no theme installed".

         HOVER IGNITES, like 重燃赤, and for the same measurable reason. Ink needs
         L >= 19.75% to clear AA on the chip, and the step a press would take
         downward — #6c5cf0, ΔL* -6.6, the same size as the yellow and cyan dips —
         seats ink at 3.99:1. Both low-luminance palettes therefore fail at
         almost exactly the same number, which is why both go up: #8e82ff takes
         ink to 6.12:1 and is a visible step (ΔL* +5.7).

         MEASURED (worst surface of each role):
           ink #101110 on the accent          5.04:1   (solid chips/buttons, AA)
           accent as dark-mode ink/text       4.66:1   on #181a18 — above the 3
             icon floor and above the 4.5 text floor, but the tightest number in
             the whole palette: the turn-status gradient reads this exact value,
             so it is the one to re-measure before touching anything here
           accent as TEXT on cream            3.05:1   — a fill, not a text step,
             so paper mode uses #2831cc for accent-as-text (7.11:1)
           turn status, light  #2831cc / #121a72   7.11 / 12.05
           turn status, dark   #7d6fff / #c6bfff   4.66 / 10.25
             (the dark mid band lifts like cyan's and red's: indigo has almost no
             headroom below #7d6fff either)

         GLOW. The one palette whose alphas are the stock blue's own (0.08 /
         0.10): the hue IS that family, so |ΔY| 8.58 and 10.77 land inside the
         9.90 / 11.28 budget with no tuning at all — the first palette where the
         hero needed nothing.

         ON PAPER THE PALETTE RETURNS TO THE ART. #2831cc is the key art's
         #0a06d0 brought UP just far enough to hold paper text. The other three
         palettes darken their hue to survive cream; this one is already dark and
         only has to climb — which is also why it has the deepest accent-as-text
         step of the four. */
      body.theme-endfield-abyss {
        --edge-accent: #7d6fff;
        /* Same colour, channel-list form, for the ~30 rgba() washes. */
        --edge-accent-rgb: 125, 111, 255;
        /* The IGNITION step — see the note above; brighter, not deeper. */
        --edge-accent-deep: #8e82ff;
        /* The fill step that carries paper text on cream (7.11:1), and the value
           the art itself uses — #0a06d0 lifted, not a different blue. */
        --edge-accent-onpaper: #2831cc;
        --edge-status-light: #2831cc;
        --edge-status-light-mid: #121a72;
        --edge-status-dark: #7d6fff;
        --edge-status-dark-mid: #c6bfff;
        --edge-glow-light: 0.08;
        --edge-glow-dark: 0.1;
      }
      /* ---------- 基石蓝 (The Foundation, #4b93ff) ----------
         Requested in issue #46 with a key art attached: seven figures in blue and
         white before a winged reliquary, everything on a field of #000008 – #181828.
         The art carries TWO blues and the choice between them is the whole design:
           · robe/field blue  #2a3cd2  (hue 234, most saturated colour in the frame)
           · reliquary light  #6eb9ff  (hue 208, the highlight the eye lands on)
         The field blue is unusable as a chip for the same reason 浸蓝's #0a06d0 was —
         it sits at 1.8:1 on this palette's near-black — and it also lands within
         12 degrees of 浸蓝's accent, i.e. a fifth palette the user cannot tell from
         the fourth. So the accent is the RELIQUARY LIGHT, taken down its own hue
         until it can carry ink: #6eb9ff at L* 72 becomes #4b93ff at L* 61.
         Hue stays at 216 — inside the 208–234 band the art itself occupies, and far
         enough from the app's own royal blue (#4d6bfe, hue 229, G < R) that a chip
         cannot be mistaken for "no theme installed". This is the only palette whose
         accent is darker than the colour it was sampled from; the other four climb.

         HOVER IGNITES, for the third time, and this is the honest reason: the dip
         used by 谷地黄 and 武陵青 (ΔL* -6.6) still measures 4.95:1 under ink, so it
         would be legal — but it leaves 0.45 of headroom on the most-reused pairing
         in the theme, and the next nudge of the accent eats it. The light goes up
         instead (#7ab2ff, ΔL* +7, ink 8.69:1), which is also the only direction the
         reference ever moves: every blue in that frame is light coming out of
         something.

         MEASURED (worst surface of each role):
           ink #101110 on the accent          6.23:1   (solid chips/buttons, AA)
           accent as dark-mode ink/text       5.76:1   on #181a18
           accent as TEXT on cream            2.47:1   — a fill, never a text step,
             so paper mode uses #1b3fb0 for accent-as-text (7.16:1)
           turn status, light  #1b3fb0 / #0b2a74   7.16 / 10.69
           turn status, dark   #4b93ff / #a9c6ff   5.76 / 10.18
             (the dark mid band lifts like the other three: the icy #a9c6ff is the
             art's own white-blue highlight, not an invented tint)

         GLOW. Alphas are lower than the stock 0.08 / 0.08 on the dark side because
         this is the brightest accent of the five: |ΔY| 7.37 light and 10.44 dark
         against a 9.90 / 11.28 budget. 0.09 dark would have read at 11.1, inside the
         budget but on its edge; 0.085 keeps a breath of room.

         WORDMARK. This palette is the reason the background word is a variable at
         all — the requester asked for "The Foundation" in the background instead of
         "Endfield" (see the watermark section below). 5.3vw is not a guess: at the
         shipped 9.5vw / 0.1em tracking, "ENDFIELD" sets 5.70em wide, so matching
         that measure for the 13-glyph "THE FOUNDATION" (10.24em) needs 5.30vw. */
      body.theme-endfield-foundation {
        --edge-accent: #4b93ff;
        /* Same colour, channel-list form, for the ~30 rgba() washes. */
        --edge-accent-rgb: 75, 147, 255;
        /* The IGNITION step — see the note above; brighter, not deeper. */
        --edge-accent-deep: #7ab2ff;
        /* Blue under ink is 2.47:1, so light-mode text on a filled accent is paper.
           This is the fill step that still separates from cream: 7.16:1. */
        --edge-accent-onpaper: #1b3fb0;
        --edge-status-light: #1b3fb0;
        --edge-status-light-mid: #0b2a74;
        --edge-status-dark: #4b93ff;
        --edge-status-dark-mid: #a9c6ff;
        --edge-glow-light: 0.08;
        --edge-glow-dark: 0.085;
        /* The one palette that renames the decoration rather than recolouring it. */
        --edge-wordmark: 'THE FOUNDATION';
        --edge-wordmark-size: 5.3vw;
      }
      /* Token-derived aliases. These MUST be on body, not :root — see above. */
      body {
        --edge-signal: var(--edge-accent);
        --edge-signal-dim: rgba(var(--edge-accent-rgb), 0.7);
        --edge-paper: var(--dsw-alias-bg-base);
        --edge-panel: var(--dsw-alias-bg-layer-1);
        --edge-line: var(--dsw-alias-border-l1);
        --edge-soft: var(--dsw-alias-bg-layer-2);
        /* The theme's own face. THREE things are deliberate here.

           (1) THE THEME STACK LEADS, with --dsw-font-family as a trailing
               fallback — and this ORDER was measured, not guessed. On this host
               the app's token renders in Segoe UI while the theme's stack renders
               Arial (same string, 81.688px vs 84.516px — measured by
               test/font-scope.test.js), so reading the token FIRST would silently
               repaint the boot plate, the watermark and the settings panel in a
               different face and invalidate every Arial-based proportion the
               loader was measured with (see the pixel-scan notes on the brand
               block). Leading with the theme stack keeps those surfaces exactly
               as they render today, which is what this fix has to promise: the
               request is to stop RESTYLING THE WHOLE APP, not to re-type the
               theme.
           (2) THE TOKEN IS STILL HONOURED, which is the protocol half of the
               requirement: it is read, not ignored, and it is what applies on a
               host with no Arial/Narrow/PingFang/YaHei at all — so a system
               carrying neither the theme stack nor a configured root font still
               lands on the app's stack instead of an arbitrary generic. A user
               who deliberately configures a root font family therefore still
               reaches the theme's own elements. If a future author wants the
               world's configuration to win OUTRIGHT over the theme face, swapping
               the two halves of this declaration is the whole change — say so in
               the commit, because it re-types the boot plate.
           (3) IT IS DECLARED ON body, NOT :root, for the same reason the aliases
               above are — see the app-token note higher up. The var() fallback is
               not decoration either: a custom property that substitutes a token
               missing at the element it is READ from computes to nothing, the
               trap that already shipped once with --edge-line
               (test/probe-edge-line.js). Resolving where the value is used cannot
               hit it. */
        --edge-font: Arial, "Helvetica Neue", "PingFang SC", "Microsoft YaHei", sans-serif, var(--dsw-font-family);
      }
      /* ---------- where the theme's face is applied, and where it is NOT ----------
         Only elements this theme created or owns. Every one of the three is a
         node the theme injected itself, so a third-party widget can never be an
         ancestor or a descendant of one of them — unless it attaches INSIDE the
         boot plate or the watermark, which it does not: those layers are
         pointer-events:none, aria-hidden chrome.
           [data-endfield-loader]  the boot plate      (also carries the feature
                                                       settings the layout measures:
                                                       tabular figures + the
                                                       altered single-storey
                                                       glyph)
           [data-endfield-watermark] the ENDFIELD wordmark
           .endfield-settings      the 「终末地主题设置」 panel root
         Deliberately NOT on body: the app renders its UI root font from
         var(--dsw-font-family) on body, and a body font-family here would
         re-break every installed widget exactly as the old :root override did. */
      [data-endfield-loader],
      [data-endfield-watermark],
      .endfield-settings {
        font-family: var(--edge-font);
        font-feature-settings: "tnum" 1, "ss01" 1;
        font-variant-ligatures: no-common-ligatures;
      }
      /* The persist-mode watermark is a z-index:-1 child of the conversation column.
         Two properties are needed on that column, and only while the mark is mounted
         there (the :has() guard makes this a no-op whenever the feature is off):
           isolation: isolate — without a stacking context, z-index:-1 escapes to the
             nearest ancestor context and paints behind the column's own opaque
             background, i.e. invisible.
           position: relative — the column ships as position:static, so an absolutely
             positioned child would resolve against the app frame instead and spill
             across the sidebar. This makes the column the containing block so
             inset:0 means "exactly this column".
         Every absolute descendant the app itself renders (header:after, tab:after,
         heroGlow, the overlay composer seat) already has a positioned ancestor
         nearer than this column, so their containing blocks are unchanged. */
      /* Suffix-only match: the :has(>) guard pins this to exactly the element the
         JS mounted the watermark into (only the conversation column or the app
         frame ever hosts it), so the broad '_root' suffix cannot over-match. */
      [class$='_root']:has(> [data-endfield-watermark]) {
        isolation: isolate;
        position: relative;
      }
      /* The persist FALLBACK mounts inside the app FRAME on pages with no
         conversation column (a full-page settings view). Same reason as the rule
         above: without isolation, the mark's z-index:-1 escapes to the root
         stacking context and paints below the frame's own opaque background —
         i.e. it never shows, which is exactly what the old body-level fallback
         did. The frame is already position:relative (see the contour notes), so
         isolation alone is enough here. The :has() guard keeps the frame's
         stacking behaviour stock whenever the mark is not mounted in it. */
      [class*='_frame']:has(> [data-endfield-watermark]) {
        isolation: isolate;
      }
      /* The mark sits behind text, so it must never intercept selection or clicks. */
      [data-endfield-watermark] {
        pointer-events: none !important;
      }
      /* ---------- watermark strength, per colour scheme ----------
         One variable per scheme instead of one number in JS, because the two
         schemes genuinely need different alphas and a scheme flip must re-resolve
         with no JS involved.

         Computed, not eyeballed — contrast of the composited ink against its own
         background (the mark is always BEHIND text, so this measures how loudly
         the decoration competes for attention, never foreground readability):

              alpha | dark #101110  | light #e8e8e2
              0.07  | 1.171 : 1     | 1.152 : 1
              0.085 | 1.215 : 1     | 1.186 : 1
              0.10  | 1.278 : 1     | 1.225 : 1
              0.13  | 1.406 : 1     | 1.310 : 1   <- previous dark value
              0.16  | 1.541 : 1     | 1.398 : 1   <- previous persist value

         Dark mode is the reported problem: adding luminance to a near-black page
         makes the wordmark read far louder than the same alpha subtracted from
         cream, and at 0.13/0.16 it visibly cluttered the UI. Dark therefore drops
         to 0.085 (1.215:1) — still clearly present, no longer competing. Light
         keeps more strength (0.13) because cream needs it to register at all;
         1.310:1 there looks quieter than 1.215:1 on black.
         Floor is ~1.06:1, below which the mark reads as absent. */
      body {
        --edge-wm-alpha: 0.13;
        /* What the mark SAYS, and how big. Both are variables for one reason: 基石蓝
           asks for a different name in the same decorative role, and a second copy of
           the rule behind body.theme-endfield-foundation would be two places to keep
           in sync with the JS that sizes the element.
           The size travels with the word instead of being fixed, because the marks
           must occupy the same measure (5.70em) or the wider one clips at the frame
           edge. See the foundation block for the arithmetic. */
        --edge-wordmark: 'ENDFIELD';
        --edge-wordmark-size: 9.5vw;
      }
      body[data-ds-dark-theme] {
        --edge-wm-alpha: 0.085;
      }
      /* Translation-proof glyphs: the wordmark is drawn from the CSS 'content'
         property, not a DOM text node, so page translators (which walk text nodes)
         have nothing to rewrite — the brand name cannot be turned into "终末地" or
         similar. The element's own text stays empty; ::before carries the letters. */
      [data-endfield-watermark]::before {
        /* Still CSS-generated, so page translators (which walk text nodes) have
           nothing to rewrite; only the source string became a variable, so 基石蓝
           can print THE FOUNDATION through the identical rule. */
        content: var(--edge-wordmark, 'ENDFIELD');
        display: block;
        white-space: nowrap;
      }
      /* ================= contour background sheet =================
         The layer is a child of the app frame. Every rule here is gated on the
         frame actually CONTAINING the layer, so with the feature off none of it
         matches and the app keeps its stock backgrounds exactly.

         The wrapper is inset:0 / z-index:0 inside a frame that is position:relative
         and creates no stacking context, so it paints above the frame's own
         background and below every positioned descendant. */
      [data-endfield-contour] {
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        overflow: hidden;
      }
      [data-endfield-contour] canvas {
        position: absolute;
        top: 0;
        left: 0;
        pointer-events: none;
      }
      /* Why these three transparency rules exist. Measured from the app's own
         stylesheets: the frame, the conversation column and the details column each
         paint an OPAQUE var(--dsw-alias-bg-base). Any of them left opaque hides the
         sheet completely on a real page, which is exactly why the existing
         watermark has to mount INSIDE the conversation column instead.
         Clearing them is safe and colour-neutral: the frame itself still supplies
         bg-base underneath, so the composited result is unchanged except that the
         contour is now visible through it. */
      [class*='_frame']:has(> [data-endfield-contour]) {
        background: transparent !important;
      }
      /* WHY _centerCol / _rightbarCol and not a bare [class$='_root']: the current
         build renders hundreds of '*_root' classes and many of them carry an
         opaque background (trajectory bar, sidebar root, right-panel content, …).
         Only the conversation column (inside the centre column) and the right
         column may be cleared, so the columns scope the match. Both column
         suffixes are unique to the layout frame
         (@deepseek-ai/dsh-client-ui-layout/AppFrame.module.css).

         0.1.x -> 0.2 MIGRATION. The right column used to be _detailsCol with the
         opaque surface on an inner '*_root'; on 0.2 it is _rightbarCol and the
         background sits ON THE COLUMN ITSELF, while the inner panel
         (OUqwTW_panel in @deepseek-ai/dsh-client-ui-sidebar-right) has no
         background at all. So the old
             [class$='_detailsCol'] [class$='_root']
         selector matched nothing twice over: the column suffix is gone AND the
         element that needs clearing is now the column, not a descendant. Left
         as-is, the right panel painted an opaque bg-base straight over the
         contour sheet whenever it was open. */
      [class*='_frame']:has(> [data-endfield-contour]) [class$='_centerCol'] [class$='_root'],
      [class*='_frame']:has(> [data-endfield-contour]) [class$='_rightbarCol'] {
        background: transparent !important;
      }
      /* The sidebar reads --dsw-specific-sidebar-fill, which this theme sets to the
         SAME value as --dsw-alias-bg-base, so clearing it shifts no colour and
         simply lets the sheet run behind the sidebar as one continuous field. */
      [class*='_frame']:has(> [data-endfield-contour]) [class$='_sidebarCol'] {
        background: transparent !important;
      }
      /* Composer seat (issue #36). The app veils the region behind the input so
         messages scrolling up out of the conversation fade away instead of being
         cut off by the composer's top edge:
             .*_root[data-phase=active] .*_composerSeat
             .*_embeddedBody[data-content-phase=active] .*_composerSeat {
               background: linear-gradient(180deg,
                 color-mix(in srgb, var(--dsw-alias-bg-base) 0%, transparent) 0px,
                 var(--dsw-alias-bg-base) 36px) }
         CSS extends a gradient's last stop to the end of the box, so everything
         below 36px is solid bg-base: an opaque band lying across the sheet. The
         theme answered that by re-running the same ramp at 82% alpha, which dulls
         the contour to roughly a fifth of its edge contrast (the report measures
         33 -> 4-6). A near-opaque layer over the sheet washes the lines out no
         matter how it is shaped, because the sheet is BELOW both the content and
         the veil.

         So the seat is cleared outright, like the frame, the columns and the
         sidebar above: one continuous sheet, no belt behind the input. The input
         card itself (.RlGAzG_card) keeps its own opaque --dsw-specific-input-major
         surface, so the composer still reads as a surface — what changes is that
         messages now meet the card's edge squarely instead of dissolving into it.
         That is the whole trade-off, and this one declaration is the lever: to buy
         the soft fade back, put a gradient here and accept the lines being dulled
         in the seat. Sheet continuity is the theme's stated priority throughout
         this section; this is the same call made once more.

         PHASE GATING. The app paints the veil in the active phase only, and the
         hero (new-session) phase paints none at all — the hero composer is a
         centred card that covers nothing. The previous rule applied in every
         phase, so the hero page carried a veil the app never draws. Matching the
         app's own two phases means the theme only ever overrides a background the
         app actually set. */
      [class*='_frame']:has(> [data-endfield-contour]) :is([data-phase='active'], [data-content-phase='active']) [class$='_composerSeat'] {
        background: transparent !important;
      }
      /* Session-list bottom fade (issue #36). @deepseek-ai/dsh-client-ui-workspace
         paints a 24px span at the bottom of the sidebar tree:
             .*_fade { background: linear-gradient(to bottom, transparent,
                       var(--dsw-specific-sidebar-fill)); height: 24px;
                       position: absolute; bottom: 0 }
         and this theme sets --dsw-specific-sidebar-fill to exactly the colour of
         --dsw-alias-bg-base (see the sidebar rule above), so that span is an opaque
         end-stop across the full sidebar width. With the contour on it cuts a belt
         out of the sheet under the last session rows — the second band reported.

         Matched by the '_fade' SUFFIX, never the '_fade' substring: the workspace
         bundle also ships _fadeTop / _fadeBottom and a _fade-in keyframe elsewhere,
         and only the suffix anchor keeps them out of reach.

         TRADE-OFF, stated rather than hidden: clearing this background drops the
         app's fade-out of the last session rows, so when the list overflows the
         final row meets the account row with no gradient. The continuous sheet is
         this theme's stated priority for the sidebar (see the sidebarCol rule
         above); preferring list-overflow legibility instead means reverting this
         one rule and accepting the belt. */
      [class*='_frame']:has(> [data-endfield-contour]) [class$='_sidebarCol'] [class$='_fade'] {
        background: transparent !important;
      }
      /* Windows title bar (issue #36). Two opaque layers stack over the top 40px on
         Windows and BOTH have to go, or the sheet is still invisible there:
           1. page side — [data-windows-titlebar] .*_frame:before paints
              var(--dsw-specific-sidebar-fill) across the title-bar strip (the
              frame's own background, which uses the same colour, is already
              cleared by the rule above);
           2. native side — Electron's title-bar overlay, which the desktop shell
              colours from a hidden probe element it appends to <body>: the probe
              carries background-color: var(--dsw-specific-sidebar-fill) inline,
              and the shell pushes its COMPUTED background through
              setTitleBarOverlay(). That overlay is drawn by the OS above the web
              content, so no page-level rule can uncover the sheet through it.
         Page side first: */
      [class*='_frame']:has(> [data-endfield-contour])::before {
        background: transparent !important;
      }
      /* Native side. The probe's declaration is inline and carries no !important,
         and an author !important declaration outranks a normal inline one, so
         overriding ONLY its background-color reports a fully transparent colour to
         setTitleBarOverlay() and the OS overlay stops covering the sheet.

         WHY 'color' IS LEFT ALONE: the same probe reports the overlay's symbol
         colour, so a transparent symbol colour would erase the window buttons.
         Only the background is overridden here, which keeps their contrast.

         WHY html:has() AND NOT the frame anchor used elsewhere: the probe is a
         child of <body>, outside the app frame, so no frame-anchored gate can
         reach it. The gate keys off the contour layer this theme mounts, so with
         the feature off nothing matches and the probe is left exactly as written.

         WHAT IS NOT PROVEN HERE: the probe is matched through its inline style TEXT
         (style*='--dsw-specific-sidebar-fill'), and that match is locked against
         the preload source by test/titlebar-probe.test.js — a tripwire for the next
         shell rewrite, not a render on a real Windows window. If the pattern ever
         stops matching, the fallback is to report the opaque bg-base colour instead
         (uniform strip, contour not visible through it), never a half-transparent
         strip. */
      html:has([data-endfield-contour]) body > span[style*='--dsw-specific-sidebar-fill'] {
        background-color: transparent !important;
      }
      /* Optional bounded frost. No full-window blur, nested filters or animation. */
      body[data-endfield-glass] {
        --edge-glass-fill: 248 247 240;
        --edge-glass-alpha: .8;
        --edge-glass-blur: 14px;
        --edge-glass-edge: rgb(255 255 255 / .65);
        --edge-glass-sheen: rgb(255 255 255 / .35);
      }
      body[data-endfield-glass][data-ds-dark-theme] {
        --edge-glass-fill: 31 36 34;
        --edge-glass-alpha: .76;
        --edge-glass-edge: rgb(255 255 255 / .18);
        --edge-glass-sheen: rgb(255 255 255 / .07);
      }
      body[data-endfield-glass='subtle'] { --edge-glass-alpha: .68; --edge-glass-blur: 8px; }
      body[data-endfield-glass='strong'] { --edge-glass-alpha: .9; --edge-glass-blur: 22px; }
      body[data-endfield-glass='subtle'][data-ds-dark-theme] { --edge-glass-alpha: .64; }
      body[data-endfield-glass='strong'][data-ds-dark-theme] { --edge-glass-alpha: .88; }
      /* WHY [data-sidebar-right-open]: the docked right panel div (SidebarPanel)
         is position:absolute; top:0;bottom:0;right:0 and stays in the DOM even
         when collapsed — only its inner [data-dockkit-host=dock] child is slid
         off-screen with visibility:hidden. Frosting the bare 'push' panel would
         leave an opaque glass rectangle covering the right half of the screen
         while collapsed, so frost it only when the panel is expanded. */
      /* WHY no backdrop-filter on [data-composer-card]: a backdrop-filter (like
         any filter) makes the element the containing block for position:fixed
         descendants. The send-button tooltip is fixed-positioned from viewport
         coords, so blurring the card resolved its coords against the shrunk
         card box — pushing it past the card's right edge and making its
         ResizeObserver re-measure in a loop (visible layout jitter). The card
         keeps the same opaque glass fill without the filter; the docked panel
         hosts no fixed tooltip so it can keep the real frost. See glass.md. */
      body[data-endfield-glass]
        :is([data-composer-card], [data-sidebar-right-panel='push'][data-sidebar-right-open]) {
        background-color: rgb(var(--edge-glass-fill) / var(--edge-glass-alpha)) !important;
        background-image: linear-gradient(145deg, var(--edge-glass-sheen), transparent 58%),
          radial-gradient(ellipse at 0% 0%, color-mix(in srgb, var(--edge-accent) 10%, transparent), transparent 75%) !important;
        --dsw-elevation-stroke-color: var(--edge-glass-edge);
      }
      body[data-endfield-glass] [data-sidebar-right-panel='push'][data-sidebar-right-open] {
        -webkit-backdrop-filter: blur(var(--edge-glass-blur)) saturate(1.05);
        backdrop-filter: blur(var(--edge-glass-blur)) saturate(1.05);
      }
      body[data-endfield-glass] [data-slot='sidebar'] > div {
        background-image: linear-gradient(145deg, var(--edge-glass-sheen), transparent 58%),
          radial-gradient(ellipse at 0% 0%, color-mix(in srgb, var(--edge-accent) 8%, transparent), transparent 75%);
        box-shadow: inset -1px 0 0 var(--edge-glass-edge);
      }
      @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
        body[data-endfield-glass]
          :is([data-composer-card], [data-sidebar-right-panel='push'][data-sidebar-right-open]) {
          background-color: rgb(var(--edge-glass-fill) / .96) !important;
        }
      }
      @media (prefers-reduced-transparency: reduce) {
        body[data-endfield-glass]
          :is([data-composer-card], [data-sidebar-right-panel='push'][data-sidebar-right-open]) {
          background-color: rgb(var(--edge-glass-fill)) !important;
          -webkit-backdrop-filter: none; backdrop-filter: none;
        }
      }
      /* The composer card never gets a backdrop-filter in any tier or media state
         (fixed-descendant containing block — see the WHY comment above). */
      ::selection {
        color: #000;
        background: var(--edge-signal, var(--edge-accent));
      }
      /* Square corners (default): zero EVERY classed element, then restore circles/pills below.
         body.theme-endfield-round disables all of this and restores app-native rounding. */
      body:not(.theme-endfield-round) button,
      body:not(.theme-endfield-round) input,
      body:not(.theme-endfield-round) textarea,
      body:not(.theme-endfield-round) select,
      body:not(.theme-endfield-round) [role='button'],
      body:not(.theme-endfield-round) [role='dialog'],
      body:not(.theme-endfield-round) [role='menu'],
      body:not(.theme-endfield-round) [role='tooltip'],
      body:not(.theme-endfield-round) [role='tab'] {
        border-radius: 0 !important;
      }
      body:not(.theme-endfield-round) [class] {
        border-radius: 0 !important;
      }
      body:not(.theme-endfield-round) [class*='avatar'],
      body:not(.theme-endfield-round) [class*='Avatar'],
      body:not(.theme-endfield-round) [class*='spinner'],
      body:not(.theme-endfield-round) [class*='Spinner'],
      body:not(.theme-endfield-round) [class*='dot'],
      body:not(.theme-endfield-round) [class*='Dot'],
      body:not(.theme-endfield-round) [class*='actionButton' i],
      body:not(.theme-endfield-round) [class$='_iconButton'] {
        border-radius: 50% !important;
        /* The host roots corner-shape at superellipse(1.5) (Chrome 139+ draws
           corners as squircles). 50% of a square is only a CIRCLE when the
           shape is round, so every re-circled element must say so too. */
        corner-shape: round !important;
      }
      /* Hover feedback should track the pointer immediately; the app's broad
         transition rule otherwise makes colour changes feel delayed. */
      button,
      [role='button'] {
        transition: none !important;
      }
      body:not(.theme-endfield-round) [class*='scrollbar'],
      body:not(.theme-endfield-round) [class*='Scrollbar'] {
        border-radius: 0 !important;
      }
      * {
        scrollbar-width: thin;
        scrollbar-color: var(--edge-line) transparent;
      }
      /* Issue #43: the app draws the conversation-width drag indicator with a
         gradient whose two solid stops are var(--dsw-alias-scrollbar-bg-l1). The
         theme sets that token (and l2) to transparent so it can paint its own
         scrollbars — and the handle is the ONLY consumer of l1 that is not a
         scrollbar thumb, so the line is still painted on hover / while dragging,
         at opacity 1, in transparent. That is the whole bug.

         WHY NOT JUST UN-TRANSPARENT THE TOKEN. The app spends --dsw-alias-
         scrollbar-bg-l2 in 45 rules and l1 in 3; every one but this gradient is a
         thumb (--dsh-scrollbar-thumb). Handing the token back a colour would
         repaint every themed scrollbar to the app's stock grey, i.e. trade one
         visible regression for another. So the token stays transparent and the
         handle is repainted on its own.

         COLOUR: --dsw-alias-label-primary, the exact pair the app already uses for
         its own line (#0f1115 on cream, #f9fafb on near-black — 15.35:1 / 18.11:1
         against their papers). The theme never remaps that token globally, and
         reading it means both schemes and both palettes come out right without a
         second rule or a backing plate.

         GEOMETRY: none. Width, radius, offsets and the pointer-y math stay the
         app's; only the two colour stops change, so the handle cannot grow into
         the transcript column.

         ANCHORS: [data-width-handle] is the e2e hook the app declares on both
         handles; the class is matched as a SUBSTRING because a suffix match dies
         the day upstream appends a second class (the 0.1.2-rc.1 lesson). */
      :is([data-width-handle], [class*='_widthHandle']):after {
        background: linear-gradient(
          to bottom,
          transparent calc(var(--dsh-width-handle-pointer-y, 50%) - 36px),
          var(--dsw-alias-label-primary) calc(var(--dsh-width-handle-pointer-y, 50%) - 8px),
          var(--dsw-alias-label-primary) calc(var(--dsh-width-handle-pointer-y, 50%) + 8px),
          transparent calc(var(--dsh-width-handle-pointer-y, 50%) + 36px)
        );
      }
      /* ---------- Light mode: deepen tertiary/secondary labels for icon visibility ---------- */
      body:not([data-ds-dark-theme]) {
        --dsw-alias-label-tertiary: #6a6d68;
        --dsw-alias-label-caption: #5a5d58;
        --dsw-alias-label-dimmed: #9a9d98;
        --edge-btn-muted: #dcddd6;
      }
      /* ---------- light mode: keep the accent as a SIGNAL, not as text ----------
         Issue #44. The composer's quoted selection takes its colour from
         --dsw-alias-state-business-primary, i.e. the app's brand blue. The light
         palette remaps that token to ink (#101110) so buttons, status dots and the
         rest of the blue chrome read as a darkroom instrument — and the quote goes
         with it, landing 0.7 L* away from body text at 16.84:1. Nothing is
         unreadable; the QUOTING ACTION stops being visible, which is the point of
         the colour.

         WHY NOT FIX THE TOKEN. Button fills, status dots and the focus ring's
         ancestry all read it; a per-consumer repaint is the only change that does
         not drag one of them back to blue. So the token stays ink and the quote
         gets its own two-tone: ink on a 55% accent wash (16.4:1 on 谷地黄, 9.9:1
         on 武陵青). The signal is carried by HUE — yellow or cyan behind black
         type — which is exactly the axis the palette owns, and it needs no third
         colour that would have to be re-measured per palette.

         NO PADDING, deliberately: the excerpt is a single-line ellipsis box inside
         the composer row, and inline padding here would widen its measured box.
         This sheet has never reflowed the app, and it does not start for a chip.
         (radius only rounds the wash's ends.)

         Dark needs no rule: there the token already resolves to the accent
         (13.97:1), so the quote is signal-yellow text today and stays that way.
         The anchor is the app's declared attribute on the excerpt itself,
         data-quote-preview — matching the excerpt rather than a parent also keeps
         this rule from depending on how deeply the row nests it. */
      body:not([data-ds-dark-theme]) [data-quote-preview] {
        color: var(--dsw-alias-label-primary);
        background: rgba(var(--edge-accent-rgb), 0.55);
        border-radius: 3px;
      }
      /* The same token, the same defect, one row over: the ref chip that carries a
         file / skill / command name is also business-primary, so on cream it turns
         into body text and stops reading as a reference. --edge-status-light is the
         palette's own deep step for accent-as-text on paper (#6b5d00 谷地黄 5.35:1,
         #006a6a 武陵青 5.22:1) — already measured, already the value the turn-status
         gradient uses, and it switches with the palette for free. Dark is already
         the accent (the same 13.97:1 the quote gets), so it is out of scope. */
      body:not([data-ds-dark-theme]) [data-ref-chip] {
        color: var(--edge-status-light);
      }
      /* ---------- Neutralize remaining DeepSeek brand blues ---------- */
      body {
        --dsw-static-deepseek-50: #dcddd6;
        --dsw-static-deepseek-100: #dcddd6;
        --dsw-static-deepseek-200: #d8d9d5;
        --dsw-static-deepseek-300: #c8cac5;
        --dsw-static-deepseek-400: #757874;
        --dsw-static-deepseek-450: var(--edge-accent-onpaper);
        --dsw-static-deepseek-500: #101110;
        --dsw-static-deepseek-600: #101110;
        --dsw-static-deepseek-800: #3a3c38;
        --dsw-static-deepseek-900: #2a2c2a;
        --dsw-static-blue-900: #101110;
        --dsw-alias-button-info-fill: #101110;
        --dsw-alias-button-info-hover: #2a2b28;
        --dsw-alias-state-business-primary: #101110;
        --dsw-alias-state-business-tertiary: rgba(var(--edge-accent-rgb), 0.14);
        --dsw-alias-brand-primary-new-colorprimary-new-color: #101110;
        --dsw-alias-label-primary-bluish: #101110;
        --dsw-specific-bubble: #f2f2ec;
        --dsw-specific-bubble-highlight: #dcddd6;
        --dsw-specific-sidebar-nav-item-active-accent: #101110;
        --dsw-alias-interactive-bg-hover-accent: rgba(var(--edge-accent-rgb), 0.14);
        --dsw-alias-border-l3: #b6b8b3;
        --dsw-alias-border-l4: #9a9d98;
      }
      body[data-ds-dark-theme] {
        --dsw-static-deepseek-50: #242624;
        --dsw-static-deepseek-100: #242624;
        --dsw-static-deepseek-200: #2f312e;
        --dsw-static-deepseek-300: #3a3c38;
        --dsw-static-deepseek-400: #898d89;
        --dsw-static-deepseek-450: var(--edge-accent);
        --dsw-static-deepseek-500: #f5f5f0;
        --dsw-static-deepseek-600: #d8d9d5;
        --dsw-static-deepseek-800: #343633;
        --dsw-static-deepseek-900: #242624;
        --dsw-static-blue-900: #f5f5f0;
        --dsw-alias-button-info-fill: var(--edge-accent);
        --dsw-alias-button-info-hover: var(--edge-accent);
        --dsw-alias-state-business-primary: var(--edge-accent);
        --dsw-alias-state-business-tertiary: rgba(var(--edge-accent-rgb), 0.22);
        --dsw-alias-brand-primary-new-colorprimary-new-color: var(--edge-accent);
        --dsw-alias-label-primary-bluish: #f5f5f0;
        --dsw-specific-bubble: #181a18;
        --dsw-specific-bubble-highlight: #242624;
        --dsw-specific-sidebar-nav-item-active-accent: var(--edge-accent);
        --dsw-alias-interactive-bg-hover-accent: rgba(var(--edge-accent-rgb), 0.22);
        --dsw-alias-border-l3: #4f534f;
        --dsw-alias-border-l4: #5f6460;
        --edge-btn-muted: #3a3c38;
      }
      /* ---------- Signal yellow everywhere (light: visible but soft) ---------- */
      body {
        --dsw-alias-interactive-bg-hover: rgba(var(--edge-accent-rgb), 0.16);
        --dsw-alias-interactive-bg-active: rgba(var(--edge-accent-rgb), 0.26);
        --dsw-alias-interactive-bg-hover-solid: var(--edge-accent);
        --dsw-alias-bg-multi-select: rgba(var(--edge-accent-rgb), 0.16);
        --dsw-alias-bg-skeleton: rgba(var(--edge-accent-rgb), 0.12);
        --dsw-alias-markdown-citation: rgba(var(--edge-accent-rgb), 0.16);
        --dsw-alias-markdown-code-block-banner: rgba(var(--edge-accent-rgb), 0.10);
        --dsw-alias-markdown-code-segment-selected: rgba(var(--edge-accent-rgb), 0.22);
        --dsw-alias-markdown-code-segment-unselected: rgba(var(--edge-accent-rgb), 0.06);
        --dsw-alias-markdown-inline-code: rgba(var(--edge-accent-rgb), 0.14);
        --dsw-alias-markdown-tag: rgba(var(--edge-accent-rgb), 0.18);
        --dsw-alias-scrollbar-bg-l1: transparent;
        --dsw-alias-scrollbar-bg-l2: transparent;
        --dsw-alias-scrollbar-hover-l1: var(--edge-accent);
        --dsw-alias-scrollbar-hover-l2: var(--edge-accent);
        --dsw-specific-sidebar-nav-item-active: rgba(var(--edge-accent-rgb), 0.16);
        --dsw-specific-sidebar-nav-item-hover: rgba(var(--edge-accent-rgb), 0.12);
      }
      body[data-ds-dark-theme] {
        --dsw-alias-interactive-bg-hover: rgba(var(--edge-accent-rgb), 0.18);
        --dsw-alias-interactive-bg-active: rgba(var(--edge-accent-rgb), 0.28);
        --dsw-alias-interactive-bg-hover-solid: var(--edge-accent);
        --dsw-alias-bg-multi-select: rgba(var(--edge-accent-rgb), 0.18);
        --dsw-alias-bg-skeleton: rgba(var(--edge-accent-rgb), 0.14);
        --dsw-alias-markdown-citation: rgba(var(--edge-accent-rgb), 0.20);
        --dsw-alias-markdown-code-block-banner: rgba(var(--edge-accent-rgb), 0.12);
        --dsw-alias-markdown-code-segment-selected: rgba(var(--edge-accent-rgb), 0.26);
        --dsw-alias-markdown-code-segment-unselected: rgba(var(--edge-accent-rgb), 0.08);
        --dsw-alias-markdown-inline-code: rgba(var(--edge-accent-rgb), 0.18);
        --dsw-alias-markdown-tag: rgba(var(--edge-accent-rgb), 0.22);
        --dsw-alias-scrollbar-bg-l1: transparent;
        --dsw-alias-scrollbar-bg-l2: transparent;
        --dsw-alias-scrollbar-hover-l1: var(--edge-accent);
        --dsw-alias-scrollbar-hover-l2: var(--edge-accent);
        --dsw-specific-sidebar-nav-item-active: rgba(var(--edge-accent-rgb), 0.20);
        --dsw-specific-sidebar-nav-item-hover: rgba(var(--edge-accent-rgb), 0.16);
      }
      /* ---------- the two places the accent may NOT be ink (#42, #43) ----------
         Both are painted by elements the theme does not own, and both used to read
         --edge-accent directly. That works on the near-black page and fails on
         cream: #fff500 is 13.97:1 on #202220 and 1.02:1 on the #f2f2ec input card.
         Pinning the two ANSWERS here, per scheme, keeps the accent token itself
         untouched (it is still the fill/icon colour everywhere else).
           --edge-caret       ink in light, accent in dark
           --edge-focus-ring  the APP's own deepseek-500/400 pair, as literal hex:
                              a focus ring is a system-level accessibility signal
                              and already clears its bar on both papers (5.0:1 on
                              #e8e8e2, 9.2:1 on #101110). Literal, because the
                              theme remaps --dsw-static-deepseek-500/600 to ink and
                              accent, so reading that token would loop straight
                              back to the accent this rule is escaping. */
      body {
        --edge-caret: var(--dsw-alias-label-primary);
        --edge-focus-ring: #4176e6;
      }
      body[data-ds-dark-theme] {
        --edge-caret: var(--edge-accent);
        --edge-focus-ring: #7aaaff;
      }
      /* Issue #42: the caret was the accent in both schemes. A 1px caret paints
         fine and is simply invisible at 1.02:1 (谷地黄) / 1.70:1 (武陵青) — the
         report's word was 「光标不可见」, not 「颜色不好看」. Ink on the card is
         16.4:1; the dark scheme keeps the accent, which is the one scheme where
         accent-as-ink already measured 13.97:1. */
      input, textarea, [contenteditable='true'] {
        caret-color: var(--edge-caret, var(--edge-accent));
      }
      /* Issue #43 annex: same defect on the keyboard focus ring — 2px of #fff500
         hugging a #f2f2ec button is 1.02:1, and the !important also suppressed the
         app's own blue ring, so Tab navigation had no visible focus at all. The
         geometry (2px, offset 1px) is the theme's and stays; only the colour goes
         back to the app's, which is what "no theme installed" looks like. */
      :focus-visible {
        outline: 2px solid var(--edge-focus-ring, var(--edge-accent)) !important;
        outline-offset: 1px;
      }
      a {
        text-decoration-thickness: 1px;
      }
      a:hover {
        text-decoration-color: var(--edge-accent);
      }
      body[data-ds-dark-theme] a:hover {
        color: var(--edge-accent);
      }
      ::-webkit-scrollbar {
        width: 10px;
        height: 10px;
      }
      ::-webkit-scrollbar-thumb {
        border-radius: 0;
        background: var(--edge-line);
      }
      ::-webkit-scrollbar-thumb:hover {
        background: var(--edge-accent) !important;
      }
      ::-webkit-scrollbar-track {
        background: transparent;
      }
      /* ---------- Hover text contrast (reference page inversion) ---------- */
      /* Note: plain buttons are excluded — their own fill/text color must survive hover
         (e.g. yellow toggle button keeps black text; white-on-dark send button stays white). */
      :is([role='tab'], [role='menuitem'], [role='option'], [role='link'], [role='treeitem'], [role='checkbox'], [role='switch'], [role='radio'], [role='combobox'], [class*='nav-item' i], [class*='menu-item' i], [class*='list-item' i], [class*='session-item' i], [class*='workspace-item' i], [class*='search-result' i], [class*='item' i], [class*='tab' i], [class*='card' i], [class*='row' i], [class*='tool' i], [class*='composer' i]):hover {
        color: var(--dsw-alias-label-primary) !important;
      }
      /* ---------- Workspace browser rows (ui-sidebar) ---------- */
      /* Hash-free rebuild of the old .YDXeBa_* rules: those class names are
         '<hash>_suffix' CSS-module exports and 0.1.2-rc.1 rehashed every module,
         killing all 33 pinned hashes. Matching survives on the SEMANTIC suffix
         ('_sessionRow' etc.), scoped to the sidebar column — '_slot'/'_row' style
         suffixes are too generic to match bare, but the sidebar column suffix is
         unique to the layout frame (same hook findAppFrame() and the contour sheet
         already rely on). Compound states match on substrings, NOT [class$=]: a
         suffix match needs the WHOLE class attribute to end with the string, so
         'x_sessionRow x_selected' would silently miss the second condition.
         '_unselected' is safe against '_selected' here — the leading underscore
         breaks the substring. */
      [class$='_sidebarCol'] [class*='_slot'] {
        color: var(--dsw-alias-brand-primary) !important;
      }
      [class$='_sidebarCol'] [class*='_projectRow']:hover,
      [class$='_sidebarCol'] [class*='_sessionRow']:hover,
      [class$='_sidebarCol'] [class*='_sessionRow'][class*='_selected'],
      [class$='_sidebarCol'] [class*='_sessionRow'][class*='_menuOpen'],
      [class$='_sidebarCol'] [class*='_searchResultRow']:hover,
      [class$='_sidebarCol'] [class*='_searchResultRow'][class*='_selected'] {
        background: rgba(var(--edge-accent-rgb), 0.22) !important;
      }
      [class$='_sidebarCol'] [class*='_projectRow']:hover *,
      [class$='_sidebarCol'] [class*='_sessionRow']:hover *,
      [class$='_sidebarCol'] [class*='_sessionRow'][class*='_selected'] *,
      [class$='_sidebarCol'] [class*='_searchResultRow']:hover *,
      [class$='_sidebarCol'] [class*='_searchResultRow'][class*='_selected'] * {
        color: #000 !important;
      }
      /* ---------- Light mode: workspace folder / icon buttons ink ---------- */
      body:not([data-ds-dark-theme]) [class$='_sidebarCol'] [class*='_folder'],
      body:not([data-ds-dark-theme]) [class$='_sidebarCol'] [class*='_chevron'],
      body:not([data-ds-dark-theme]) [class$='_sidebarCol'] [class*='_arrow'],
      body:not([data-ds-dark-theme]) [class$='_sidebarCol'] [class*='_iconButton'],
      body:not([data-ds-dark-theme]) [class$='_sidebarCol'] [class*='_searchButton'],
      body:not([data-ds-dark-theme]) [class$='_sidebarCol'] [class*='_clearButton'] {
        color: #101110 !important;
      }
      /* ---------- Dark mode: solid signal-yellow inversions ---------- */
      body[data-ds-dark-theme] [class$='_sidebarCol'] [class*='_projectRow']:hover,
      body[data-ds-dark-theme] [class$='_sidebarCol'] [class*='_sessionRow']:hover,
      body[data-ds-dark-theme] [class$='_sidebarCol'] [class*='_sessionRow'][class*='_selected'],
      body[data-ds-dark-theme] [class$='_sidebarCol'] [class*='_sessionRow'][class*='_menuOpen'],
      body[data-ds-dark-theme] [class$='_sidebarCol'] [class*='_searchResultRow']:hover,
      body[data-ds-dark-theme] [class$='_sidebarCol'] [class*='_searchResultRow'][class*='_selected'] {
        background: var(--edge-accent) !important;
      }
      /* ---------- 会话行高亮：沿用 app 原生描边结构，只换颜色 ----------
         Reversed from the shipped bundle (dsh-client-ui-workspace
         Rows.module.css, read back from the installed 0.2.2-rc.1 app.asar):
         the app draws the hover/selected wash with NO geometry of its own —
         every row carries
              border-inline: var(--dsh-sidebar-paint-inset) solid transparent;
              background-clip: padding-box;
         (3px) and the selected state is literally one declaration,
              .wnFoaW_sessionRow.wnFoaW_selected { background-color: ... }.
         The 3px transparent frame is the app's own design: with its faint
         native wash the inset reads as intentional, but the theme's strong
         accent lets the unpainted frame show the column background through on
         both sides (「两边颜色不是填满的」). So the fix stays INSIDE the app's
         structure and only changes colors: the frame is painted with the same
         wash as the background (border-inline-color), which fills the row's
         border box edge to edge. Nothing moves — rail padding, row padding,
         the scrollbar gutter, the title's 36px line all stay exactly where the
         app put them — and because the whole wash now lives inside the row's
         border box, it can never cross the scroll container's clip region:
         圆角模式 keeps the row's native var(--dsw-radius-md) rounding on both
         ends, and the square-mode blanket pass squares it, both without ever
         being cut (the previous full-bleed attempt that re-architected the
         list's margins/clip was reverted for exactly that fragility).
         Same three row suffixes the theme already paints; the app's menuOpen
         state is included so its longhand wash fills the frame too. */
      [class$='_sidebarCol'] :is([class*='_sessionRow'], [class*='_projectRow'], [class*='_searchResultRow']):is(
        :hover,
        [class*='_selected'],
        [class*='_menuOpen']
      ) {
        border-inline-color: rgba(var(--edge-accent-rgb), 0.22) !important;
      }
      body[data-ds-dark-theme] [class$='_sidebarCol'] :is([class*='_sessionRow'], [class*='_projectRow'], [class*='_searchResultRow']):is(
        :hover,
        [class*='_selected'],
        [class*='_menuOpen']
      ) {
        border-inline-color: var(--edge-accent) !important;
      }
      /* WHY '_badge' not bare 'badge': app CSS-module badges are '<hash>_badge'
         (zf92ZW_badge footer, dlU_AG_badge …), but third-party plugins name
         their own widgets without the underscore word boundary —
         dsh-codearts-auth paints a 280px .dim-jh-badgePop account card whose
         EVERY class contains 'badge', so the bare substring hover turned the
         whole popup solid yellow. Same lesson as the '_add' hook (see
         selector-guard part 3). */
      body[data-ds-dark-theme] [class*='_badge' i]:hover,
      body[data-ds-dark-theme] [class*='_badge' i][data-active] {
        background: var(--edge-accent) !important;
      }
      /* ---------- Dark mode: icon buttons (plus / ellipsis / stop / actions) ---------- */
      /* The cordis approval trio is EXCLUDED here. Those three buttons carry their own
         solid fill (signal yellow for approve, error red for decline) from the approval
         block below, so a signal-yellow glyph renders yellow-on-yellow — an invisible
         check. A 'body[data-ds-dark-theme] [attr]' selector (0,2,1) also outranks the
         plain '[data-cordis-approve]' (0,1,0) rules below, so source order cannot undo it:
         the exclusion has to happen in this selector. Their ink is set below. */
      body[data-ds-dark-theme] [class$='_iconButton'],
      body[data-ds-dark-theme] [data-cordis-switch],
      body[data-ds-dark-theme] [class*='actionButton' i]:not([data-cordis-approve]):not([data-cordis-approve-plugin]):not([data-cordis-decline]) {
        color: var(--edge-accent) !important;
      }
      body[data-ds-dark-theme] [class$='_iconButton']:hover:not(:disabled),
      body[data-ds-dark-theme] [data-cordis-switch]:hover:not(:disabled),
      body[data-ds-dark-theme] [class*='actionButton' i]:not([data-cordis-approve]):not([data-cordis-approve-plugin]):not([data-cordis-decline]):hover:not(:disabled) {
        color: #000 !important;
        background: var(--edge-accent) !important;
      }
      /* ---------- Cordis approval buttons (allow once / allow plugin / decline) ---------- */
      /* Each button is a solid chip, so its glyph must contrast with its OWN fill:
         black check on signal yellow, white X on error red. The icons are
         fill="currentColor" svg paths, so 'color' alone drives the glyph — but the
         svg/path are also targeted explicitly, because any inherited-color rule that
         wins on a descendant would otherwise repaint the glyph and hide it again. */
      [data-cordis-approve],
      [data-cordis-approve-plugin],
      [data-cordis-approve] svg,
      [data-cordis-approve-plugin] svg,
      [data-cordis-approve] svg path,
      [data-cordis-approve-plugin] svg path {
        color: #101110 !important;
        fill: currentColor !important;
      }
      [data-cordis-approve],
      [data-cordis-approve-plugin] {
        background: var(--edge-accent) !important;
      }
      [data-cordis-decline],
      [data-cordis-decline] svg,
      [data-cordis-decline] svg path {
        color: #fff !important;
        fill: currentColor !important;
      }
      [data-cordis-decline] {
        background: var(--dsw-alias-state-error-primary) !important;
      }
      /* The second check of the double-check icon is dimmed to .7 opacity by the panel's
         own stylesheet; on the solid chip keep both strokes at full ink. */
      [data-cordis-approve-plugin] [class$='_doubleCheck'] svg {
        opacity: 1 !important;
      }
      [data-cordis-approve]:hover:not(:disabled),
      [data-cordis-approve-plugin]:hover:not(:disabled) {
        background: var(--edge-accent-deep) !important;
      }
      [data-cordis-decline]:hover:not(:disabled) {
        background: #d6281d !important;
      }
      /* 重燃赤：拒绝不能和确认同色 -------------------------------------------------
         The app paints 拒绝 with its error red (#ff3b30); this palette's 确认 is
         #ff3b2e. In the approval band that is one red rendered twice — the two
         actions become indistinguishable exactly when a mis-click is expensive.
         Scoped to the palette, danger drops to the art's blood tone (--edge-danger,
         bone text 9.32:1) and gets a darker hover, so it still reads as "red and
         serious" without borrowing the signal. The other two palettes keep the
         app's error red untouched. */
      body.theme-endfield-ember [data-cordis-decline],
      body.theme-endfield-ember [data-cordis-decline-plugin] {
        background: var(--edge-danger) !important;
      }
      body.theme-endfield-ember [data-cordis-decline]:hover:not(:disabled),
      body.theme-endfield-ember [data-cordis-decline-plugin]:hover:not(:disabled) {
        background: #5f0d09 !important;
      }
      /* ---------- 审批白条的前提：祖先不能是 containing block（issue #41） ----------
         The band below fills the VIEWPORT only while no ancestor between the
         panel and the viewport is a containing block for fixed descendants.
         DSH 0.2.2-rc.1 declared will-change: transform on the composer seat,
         which builds that containing block exactly like a real transform does
         (CSS Will Change: a property that would make the element generate a
         containing block MUST do so when named in will-change). The approval
         panel replaces the composer and therefore lives INSIDE that seat, so
         position: fixed; inset: 0 started resolving against the seat's
         padding box instead of the viewport. Fixed also takes the panel out of
         flow, which left the seat with no in-flow child: its height collapsed
         to 0, the layer resolved to the seat's width by ZERO height, and the
         card centred on that line straddled the window's bottom edge (fixture:
         layer 720x0, card running 95px past the viewport). Only the top strip
         reading 「● 等待审批」 survived — the reported screenshot, and the
         152-second approval that followed.
         The fix is one declaration on the ancestor, not on the band: CSS
         cannot escape a containing block, so a transformed/will-changed
         ancestor is not something the band can style its way out of. Dropping
         the hint only while a panel is mounted keeps the app's compositing
         hint for every other frame. Verified live in Chrome: computed
         will-change flips to auto and the layer measures the full viewport;
         deleting this declaration at runtime collapses the same layer back to
         zero height, and re-inserting it restores the viewport rect
         (test/approval-band-transform.test.js covers both directions).
         Both anchors are listed because the [class$=] hook dies the moment
         upstream appends a second class to the seat, and [data-composer-seat]
         is the e2e hook the app itself declares.

         DEFENCE IN DEPTH (the 自动授权审查 field report). will-change on the
         seat is the only containing-block producer measured on the seat's
         ancestor chain in 0.2.2-rc.1 — but the band is position:fixed, so ANY
         producer on ANY ancestor between it and the viewport re-creates the
         whole collapse, and the apps that hit it in the field were one release
         behind (the report shipped before this rule existed). While a panel is
         mounted the app is modal-blocked anyway, so the theme releases every
         containing-block-producing property on the seat AND the structural
         layers the seat actually nests under, all verified in the extracted
         bundles and all semantic anchors: the conversation scrollport
         ([data-conversation-scroll]), the conversation root
         ([data-conversation-content]), the frame and center column (the same
         suffix hooks the contour sheet already relies on). transform:none is
         the only declaration that could plausibly change a visible pixel
         elsewhere, and everything it could un-transform is behind the band's
         own full-viewport mask for exactly as long as the panel exists. */
      body:has([data-approval-key]) :is(
        [data-composer-seat],
        [class$='_composerSeat'],
        [data-conversation-scroll],
        [data-conversation-content],
        [class$='_centerCol'],
        [class*='_frame']
      ) {
        will-change: auto !important;
        transform: none !important;
        filter: none !important;
        backdrop-filter: none !important;
        perspective: none !important;
        container-type: normal !important;
        content-visibility: visible !important;
        contain: none !important;
      }
      /* ---------- 审批弹窗：全屏白条 + 上下遮罩（Endfield 寻访确认框） ----------
         The shipped panel is a rounded warn-bordered card parked inside the
         composer column (max-width: --dsh-chat-content-width). The reference
         dialog is a different shape entirely: a PAPER BAND that runs from the
         left screen edge to the right, vertically centred, with the dimming
         only above and below it. That is reproduced without touching React's
         tree: the panel's own root becomes a fixed full-viewport flex layer
         whose translucent black background is the mask, and the card is
         stretched to the band. The band paints opaque over the middle of the
         mask, so the darkening only ever shows above and below it — the
         「上下有遮罩，不是全屏」 shape, with zero extra DOM.
         Selectors are hash-free by project law (test/selector-guard.test.js):
         the root is pinned by its SEMANTIC data-approval-key attribute (the
         same anchor the attention watcher uses) and the children by their
         CSS-module SUFFIXES, each rule scoped under the root so a generic
         '_card' / '_body' elsewhere in the app is untouched.
         position:fixed escapes the composer column's width cap and the
         frame's overflow clip, and it lands on the viewport only while the
         seat does not build a containing block — the rule above the block is
         what keeps that true (issue #41), not the absence of ancestors with a
         transform. An earlier revision of this note claimed a transformed
         ancestor would merely leave the band in flow, "degraded position,
         never a broken dialog"; that was wrong, and #41 is the proof: fixed
         does not fall back to static, it keeps laying out against a seat that
         has just been emptied, so the band collapses instead of degrading. */
      [data-approval-key] {
        position: fixed !important;
        inset: 0 !important;
        z-index: 1000;
        display: flex !important;
        flex-direction: column;
        justify-content: center;
        align-items: stretch;
        padding: 0 !important;
        background: rgba(6, 6, 6, 0.62);
      }
      /* The band: square, full-bleed, paper. The zero-radius pass in round
         mode would restore the app's --dsw-radius-xl here, and a rounded band
         contradicts the reference — pin it flat with priority. '_card' as a
         SUBSTRING, not a suffix: subject-bearing approvals (an agent-team
         escalation renders its icon + name) ship the card as
         '<hash>_card <hash>_withSubject', and a $= match dies the moment that
         second class is appended — the band would keep its mask but lose the
         paper. The root's ONLY child is the card, so the looser hook cannot
         reach anything else. */
      [data-approval-key] > [class*='_card'] {
        width: 100%;
        max-width: none !important;
        box-sizing: border-box;
        border: none !important;
        border-radius: 0 !important;
        background: var(--edge-paper) !important;
        box-shadow: none !important;
        padding: 26px 24px 22px !important;
      }
      /* 「等待审批」 strip: the reference top line is a bare centred caption,
         not a tinted bar — drop the warn fill, keep the dot + copy. */
      [data-approval-key] [class*='_strip'] {
        justify-content: center;
        background: transparent !important;
        padding: 0 0 6px !important;
        font-size: 12px;
        letter-spacing: 0.04em;
      }
      [data-approval-key] [class*='_body'] {
        align-items: center;
        text-align: center;
        padding: 4px 0 0 !important;
        gap: 8px !important;
      }
      [data-approval-key] [class*='_headline'] {
        font-size: 17px;
        line-height: 1.5;
      }
      [data-approval-key] [class*='_command'] {
        text-align: center;
        word-break: break-all;
      }
      /* Two stadium actions straddling the band's lower half, cancel-left /
         confirm-right like the reference. The blanket square pass
         (body:not(.theme-endfield-round) [class], 0,2,1 !important) and the
         plain button rule both try to flatten these, so every radius here
         rides (0,2,2) with !important — and the stadium holds in BOTH corner
         modes, exactly like the balance pill. corner-shape: round is what
         actually draws the 「半圆」: the host roots corner-shape at
         superellipse(1.5), which renders even a correctly clamped 999px
         radius as a squircle with ~3/4-radius caps (measured on Chrome 154:
         a 36px button drew 14px caps), so the declaration must be undone
         right here, on the same element that asks for the stadium. */
      [data-approval-key] [class*='_actionRow'] {
        justify-content: center;
        gap: 28px;
        padding: 22px 0 2px !important;
      }
      body [data-approval-key] [class*='_actionRow'] button {
        flex: none;
        min-width: 190px;
        padding: 9px 26px !important;
        border-radius: 999px !important;
        corner-shape: round !important;
        border: none !important;
        font-size: 14px;
        font-weight: 700;
        letter-spacing: 0.06em;
        cursor: pointer;
      }
      /* 拒绝 = the dark capsule with a white ✕; 允许一次 = the signal-yellow
         capsule with the ◎ target. Ink-on-accent contrast is the same pairing
         test/palette-contrast.test.js pins at AA for every other solid chip. */
      body [data-approval-key] [class*='_actionRow'] button:first-child {
        background: #33312e !important;
        color: #f5f5f0 !important;
      }
      body [data-approval-key] [class*='_actionRow'] button:first-child:hover:not(:disabled) {
        background: #46433f !important;
      }
      body [data-approval-key] [class*='_actionRow'] button:last-child {
        background: var(--edge-accent) !important;
        color: #101110 !important;
      }
      body [data-approval-key] [class*='_actionRow'] button:last-child:hover:not(:disabled) {
        background: var(--edge-accent-deep) !important;
      }
      body [data-approval-key] [class*='_actionRow'] button:disabled {
        opacity: 0.45;
      }
      body [data-approval-key] [class*='_actionRow'] button:first-child::after {
        content: '✕';
        margin-left: 10px;
        font-weight: 700;
      }
      body [data-approval-key] [class*='_actionRow'] button:last-child::after {
        /* Drawn, not typed — see the note on the disc's background below. */
        content: '';
        margin-left: 10px;
      }
      /* ---------- 完全权限确认框：通栏白条（左右到屏幕边缘）+ 上下遮罩 ----------
         The 「确认启用完全权限？」 box is NOT the approval panel above: it is
         the shared ui-primitives Modal (a portal on <body>: role=presentation
         root > mask + role=dialog card) wrapped by RiskConfirmation, whose
         ONLY semantic mark is the _confirmation class it adds to the dialog.
         Reference shape (Endfield's own confirm dialog): the paper band runs
         edge to edge HORIZONTALLY only — vertically it is one content-high
         strip centred in the viewport, the existing full-viewport mask —
         already there, already behind the card — shows above and below it,
         and the capsule pair STRADDLES the band's bottom edge (upper half on
         paper, lower half over the dim). NOT a full-screen white takeover,
         and the band stays the bright paper in the dark palette too. Scoping is exact: every rule
         hangs under [role='dialog'][class*='_confirmation'], and the one
         rule that must reach the shared root (its 24px side padding would
         strand the band short of the screen edges) addresses it through
         :has() so plain modals elsewhere keep the app's compact card.
         This module's class names put the semantic word in the MIDDLE
         (_header_o6lrb_71), unlike the suffix form used above, so the child
         hooks are [class*='_word'] substrings — still hash-free and still
         pinned by test/selector-guard.test.js. */
      [role='presentation']:has(> [role='dialog'][class*='_confirmation']) {
        padding: 0 !important;
      }
      [role='dialog'][class*='_confirmation'] {
        width: 100% !important;
        max-width: none !important;
        max-height: none !important;
        box-sizing: border-box;
        gap: 16px;
        /* no bottom padding: the capsule pair is the last content, so the box
           ends at the capsules and the band can stop through their middle */
        padding: 28px 0 0 !important;
        border: none !important;
        /* flat band in BOTH corner modes: the square pass already zeroes it,
           and round mode must not hand back --dsw-radius-panel */
        border-radius: 0 !important;
        /* The reference band is the bright paper in BOTH palettes — in the dark
           scheme the app's paper token is #101110, so var(--edge-paper) painted
           a dark strip and the band stopped reading as 白条. Pinned literal
           #f5f5f0 (the theme's Endfield white) instead. The fill covers all but
           the bottom 18px of the box — half of the 36px capsule — so the caps
           straddle the band's bottom edge: upper half on paper, lower half over
           the dim mask that already sits behind the card. */
        background: linear-gradient(#f5f5f0, #f5f5f0) 0 0 / 100% calc(100% - 18px) no-repeat !important;
        /* A box shadow would wrap the whole box and float under the hanging
           caps; drop-shadow follows the PAINTED silhouette — band edge and
           capsule shapes — which is the shadow the reference draws. */
        box-shadow: none !important;
        filter: drop-shadow(0 10px 24px rgba(0, 0, 0, 0.35));
        font-family: var(--edge-font);
      }
      /* ---------- 入场：白条从右缘擦入，内容再淡入 ----------
         Traced 1:1 off the reference teardown of this dialog (a ~300ms open in
         three stages, measured frame by frame at 30fps):

           band   130ms  cubic-bezier(.65,0,.35,1)  the hard leading edge sweeps
                        right -> left. The curve is SLOW-START / FAST-FINISH:
                        the reference's 5-frame capture shows 40% of the time
                        covering 17% of the distance, i.e. easeInOutCubic — the
                        usual ease-out is visibly wrong here.
           fade   170ms  cubic-bezier(.3,.7,.4,1)  the band itself comes up with
                        the wipe (panel opacity 22% -> 53% -> 100% across it),
                        so the leading edge never reads as a bare sheet of paper
                        sliding in from nowhere.
           copy   100ms  ease-out, delayed 195ms = the 130ms wipe plus the
                        reference's 65ms beat. OPACITY ONLY: in the source the
                        title's pixel centroid stays at the same x/y through the
                        whole fade, so no translate, no scale, no blur.

         WHY translate AND NOT clip-path/mask: filter runs BEFORE clipping in the
         paint order, so clipping the band would also eat the drop-shadow it
         draws (the shadow is outside the border box). The band is exactly
         viewport-wide, so translateX(100% -> 0) paints the SAME right-anchored
         wipe — at every instant the visible span is identical, the leading edge
         sweeps the identical path — and the shadow survives. Scale is out for
         the reason the reference gives: a full-bleed strip scaled about its
         centre flashes the centre anchor.

         The app ships its own _modalEnter fade on this dialog; the rule below
         REPLACES that animation (same property, higher specificity) rather than
         stacking a second one on top. No fill mode: nothing may stay pinned
         after the run, or the dialog would keep a transform (and with it a
         containing block for any fixed descendant) forever. */
      [role='dialog'][class*='_confirmation'] {
        animation:
          endfield-band-wipe 130ms cubic-bezier(0.65, 0, 0.35, 1),
          endfield-band-fade 170ms cubic-bezier(0.3, 0.7, 0.4, 1);
      }
      @keyframes endfield-band-wipe {
        from { transform: translateX(100%); }
        to { transform: translateX(0); }
      }
      @keyframes endfield-band-fade {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      /* backwards, not both: the copy has to be invisible during its 195ms
         beat (the band must land as blank paper first), but nothing should stay
         applied once it is done. One selector level only — the dialog's single
         child is the app's _content wrapper, so this is one fade, not a
         multiply-nested chain of them. */
      [role='dialog'][class*='_confirmation'] > * {
        animation: endfield-band-copy 100ms ease-out 195ms backwards;
      }
      @keyframes endfield-band-copy {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      /* The app already parks its own modal fade under reduced motion; ours has
         to be switched off by the same rule or the dialog would still slide. */
      @media (prefers-reduced-motion: reduce) {
        [role='dialog'][class*='_confirmation'],
        [role='dialog'][class*='_confirmation'] > * {
          animation: none !important;
        }
      }
      /* Ink side of the paper: in the dark palette the app's labels are
         #f5f5f0 (paper-on-dark) and would vanish on the white band, so the
         dialog scope re-declares the label tokens as ink — every var() the
         copy references flips at once, while elements carrying their own
         colour (a danger-red warning line) keep it. The explicit hooks catch
         the title and close glyph even if they switch token names. */
      body[data-ds-dark-theme] [role='dialog'][class*='_confirmation'] {
        --dsw-alias-label-primary: #101110;
        --dsw-alias-label-secondary: #4a4c48;
        --dsw-alias-label-primary-bluish: #101110;
        color: #101110;
      }
      body[data-ds-dark-theme] [role='dialog'][class*='_confirmation'] [class*='_title'],
      body[data-ds-dark-theme] [role='dialog'][class*='_confirmation'] [class*='_body'],
      body[data-ds-dark-theme] [role='dialog'][class*='_confirmation'] [class*='_close'] {
        color: #101110 !important;
      }
      /* The dark scheme needs a DARKER dim. The app's mask token is black at
         50% (light 24%), which over the #101110 page leaves the transcript
         behind the band fully legible — the dim reads as grey haze, not
         blackout, so the band stops floating. Pinned to black at 80% so the
         band sits on near-black like the reference. Scoped to this modal's
         root only (the mask element itself is hash-named; the only hash-free
         mark it carries is aria-hidden) — every other modal keeps the app's
         own dim, and the light palette is untouched. */
      body[data-ds-dark-theme] [role='presentation']:has(> [role='dialog'][class*='_confirmation']) > [aria-hidden='true']::after {
        background: rgba(0, 0, 0, 0.8) !important;
      }
      [role='dialog'][class*='_confirmation'] [class*='_header'] {
        position: relative;
        justify-content: center;
        padding: 0 56px !important;
      }
      [role='dialog'][class*='_confirmation'] [class*='_title'] {
        font-size: 19px;
        font-weight: 700;
        letter-spacing: 0.02em;
        text-align: center;
      }
      [role='dialog'][class*='_confirmation'] [class*='_close'] {
        position: absolute;
        right: 16px;
        top: 50%;
        transform: translateY(-50%);
      }
      [role='dialog'][class*='_confirmation'] [class*='_body'] {
        align-items: center;
        gap: 16px;
        margin-top: 0;
        padding: 0 24px !important;
      }
      /* The warning copy and the checkbox row stay left-aligned (they are
         paragraphs), but the column of them is centred on the band. */
      [role='dialog'][class*='_confirmation'] [class*='_warning'],
      [role='dialog'][class*='_confirmation'] [class*='_acknowledgement'] {
        max-width: 640px;
      }
      [role='dialog'][class*='_confirmation'] [class*='_acknowledgement'] {
        margin-top: 0;
      }
      [role='dialog'][class*='_confirmation'] [class*='_acknowledgement'] input {
        accent-color: var(--edge-accent);
      }
      [role='dialog'][class*='_confirmation'] [class*='_footer'] {
        justify-content: center;
        gap: 28px;
        padding: 0 !important;
      }
      /* Same capsule pair as the approval band — cancel dark, confirm signal
         yellow. The (0,3,1)+!important route keeps the stadium alive through
         the blanket square pass, exactly like [data-approval-key] above. The
         confirm button is disabled until the checkbox is ticked; the app's
         own disabled paint is replaced with a dim so the yellow never turns
         into an app-grey slab. corner-shape: round undoes the host's
         superellipse(1.5) root default — without it the 999px radius draws
         as a squircle, not the reference's semicircular caps. */
      body [role='dialog'][class*='_confirmation'] [class*='_modalAction'],
      body [role='dialog'][class*='_confirmation'] [class*='_confirmAction'] {
        flex: none;
        min-width: 190px;
        padding: 9px 26px !important;
        border-radius: 999px !important;
        corner-shape: round !important;
        border: none !important;
        font-size: 14px;
        font-weight: 700;
        letter-spacing: 0.06em;
        cursor: pointer;
      }
      body [role='dialog'][class*='_confirmation'] [class*='_modalAction'] {
        background: #33312e !important;
        color: #f5f5f0 !important;
      }
      body [role='dialog'][class*='_confirmation'] [class*='_modalAction']:hover {
        background: #46433f !important;
      }
      body [role='dialog'][class*='_confirmation'] [class*='_confirmAction'] {
        background: var(--edge-accent) !important;
        color: #101110 !important;
      }
      body [role='dialog'][class*='_confirmation'] [class*='_confirmAction']:hover:not(:disabled) {
        background: var(--edge-accent-deep) !important;
      }
      /* Disabled until the checkbox is ticked. The app dims disabled buttons
         with element-level opacity — but this capsule straddles TWO backdrops,
         and translucent yellow goes chalky over the white band and muddy olive
         over the dim below it: one button, two dirty colours, read as 灰色.
         So the disabled look is painted part by part at FULL opacity instead:
         the fill is baked to the exact colour translucent yellow makes over
         the white band (color-mix with the band paper — the upper half then
         matches the old 45%-over-paper look exactly), the label drops its
         alpha, and the keyline/disc dim through their own pseudo opacity. Both
         halves render identically and the yellow never turns grey. */
      body [role='dialog'][class*='_confirmation'] [class*='_confirmAction']:disabled {
        opacity: 1 !important;
        background: color-mix(in srgb, var(--edge-accent) 42%, #f5f5f0) !important;
        color: rgba(16, 17, 16, 0.45) !important;
        box-shadow: none;
      }
      body [role='dialog'][class*='_confirmation'] [class*='_confirmAction']:disabled::before,
      body [role='dialog'][class*='_confirmation'] [class*='_confirmAction']:disabled::after {
        opacity: 0.35;
      }
      body [role='dialog'][class*='_confirmation'] button:disabled {
        opacity: 0.45;
      }
      /* Reference dressing for both capsule pairs (approval band + this box):
         a thin light keyline inset ~3px inside the silhouette, the trailing
         icon sitting in its own disc, and a soft drop shadow — the Endfield
         dialog's capsules all carry these three. The keyline and the disc are
         rounded shapes, so they pin corner-shape: round against the host's
         superellipse(1.5) default just like the capsule itself. */
      body [role='dialog'][class*='_confirmation'] [class*='_modalAction']::after {
        content: '✕';
        font-weight: 700;
      }
      body [role='dialog'][class*='_confirmation'] [class*='_confirmAction']::after {
        /* Drawn, not typed — see the note on the disc's background below. */
        content: '';
      }
      body [data-approval-key] [class*='_actionRow'] button,
      body [role='dialog'][class*='_confirmation'] [class*='_modalAction'],
      body [role='dialog'][class*='_confirmation'] [class*='_confirmAction'] {
        position: relative;
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.22);
      }
      body [data-approval-key] [class*='_actionRow'] button::before,
      body [role='dialog'][class*='_confirmation'] [class*='_modalAction']::before,
      body [role='dialog'][class*='_confirmation'] [class*='_confirmAction']::before {
        content: '';
        position: absolute;
        inset: 3px;
        border-radius: 999px !important;
        corner-shape: round !important;
        border: 1px solid rgba(245, 245, 240, 0.32);
        pointer-events: none;
      }
      /* On the accent capsule the keyline reads white (paper-on-yellow in the
         reference); on the dark capsule the same ink-white at lower alpha. */
      body [data-approval-key] [class*='_actionRow'] button:last-child::before,
      body [role='dialog'][class*='_confirmation'] [class*='_confirmAction']::before {
        border-color: rgba(255, 255, 255, 0.7);
      }
      /* The trailing glyph lives in its own disc: darker-than-button for the
         dark capsule (white ✕), ink disc with accent glyph for the yellow one
         — the reference's ◎ target. */
      body [data-approval-key] [class*='_actionRow'] button::after,
      body [role='dialog'][class*='_confirmation'] [class*='_modalAction']::after,
      body [role='dialog'][class*='_confirmation'] [class*='_confirmAction']::after {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
        margin-left: 10px;
        border-radius: 999px !important;
        corner-shape: round !important;
        font-size: 11px;
        line-height: 1;
      }
      body [data-approval-key] [class*='_actionRow'] button:first-child::after,
      body [role='dialog'][class*='_confirmation'] [class*='_modalAction']::after {
        background: #211f1d;
        color: #f5f5f0;
      }
      /* THE TARGET IS DRAWN, NOT TYPED. The reference's trailing mark is a
         bullseye: an accent ring with a dot in the middle, sitting in an ink
         disc. It used to be the character U+25CE at font-size 11px — and at that
         size the ring's counter closes up while rasterising, so what shipped was
         a solid accent blob off-centre in the disc (reproduced in headless
         Chrome at 11px _and_ 13px; the ✕ beside it stays crisp because it is two
         strokes, not a closed ring). A glyph also made the icon depend on which
         fallback font resolves U+25CE on the host — the theme's stack is Arial,
         which does not carry it.

         Two radial gradients on the same 20px disc give the exact geometry at
         any DPI and any font:
           dot   r 2.2px
           gap   r 2.6..5.6px (disc ink shows through)
           ring  r 5.8..7.4px
         Stops read currentColor rather than a literal so the palette/dark switch
         still drives the mark — same reason the glyph carried a color before. The
         disc fill stays a solid #1c1b19 base layer: it is the ink the gap and the
         outside edge resolve to. */
      body [data-approval-key] [class*='_actionRow'] button:last-child::after,
      body [role='dialog'][class*='_confirmation'] [class*='_confirmAction']::after {
        background:
          radial-gradient(circle at 50% 50%, currentColor 0 2.2px, transparent 2.6px),
          radial-gradient(circle at 50% 50%, transparent 0 5.6px, currentColor 5.8px 7.4px, transparent 7.8px),
          #1c1b19;
        color: var(--edge-accent);
      }
      /* ---------- Tables: bright signal-yellow hover (reference .data-table) ---------- */
      [class*='tableScroll' i] th,
      [class*='table' i] th {
        background: var(--edge-soft) !important;
        border-bottom-color: var(--edge-line) !important;
      }
      [class*='tableScroll' i] td,
      [class*='table' i] td {
        border-bottom-color: var(--edge-line) !important;
      }
      tbody tr:hover,
      tbody tr:hover *,
      [class*='table' i] tbody tr:hover,
      [class*='table' i] tbody tr:hover *,
      [class*='tableScroll' i] tbody tr:hover,
      [class*='tableScroll' i] tbody tr:hover * {
        color: var(--dsw-alias-label-primary) !important;
        background: color-mix(in srgb, var(--edge-accent) 15%, var(--dsw-alias-bg-base)) !important;
      }
      /* Text selection keeps the full accent, visibly distinct from row hover. */
      /* ---------- New session button (sidebar) ---------- */
      [class$='_newSession'] {
        color: #000 !important;
        background: var(--edge-accent) !important;
        border-color: var(--edge-accent) !important;
      }
      body:not(.theme-endfield-round) [class$='_newSession'] {
        border-radius: 0 !important;
      }
      [class$='_newSession']:hover,
      [class$='_newSession']:focus-visible {
        color: #000 !important;
        background: var(--edge-accent-deep) !important;
        border-color: var(--edge-accent-deep) !important;
      }
      [class$='_newSession'] svg {
        color: #000 !important;
      }
      [class$='_newSessionLabel'] {
        color: #000 !important;
      }
      /* ---------- Badge hover: signal-yellow inversion (reference .kpi:hover) ---------- */
      /* '_badge' (underscore word boundary) for the same reason as the dark-mode
         rule above: bare 'badge' substring-matches third-party plugin classes
         (dsh-codearts-auth .dim-jh-badgePop popup + all its children). */
      [class*='_badge' i]:hover,
      [class*='_badge' i]:hover *,
      [class*='_badge' i][data-active],
      [class*='_badge' i][data-active] * {
        color: #000 !important;
      }
      /* ---------- Cordis action buttons (run/stop) ---------- */
      /* Approval chips excluded again: they already own a solid fill, and this blanket
         hover would repaint the decline chip yellow and re-tint the approve glyphs. */
      [data-cordis-switch]:hover:not(:disabled),
      [class*='actionButton' i]:not([data-cordis-approve]):not([data-cordis-approve-plugin]):not([data-cordis-decline]):hover:not(:disabled) {
        color: #000 !important;
        background: var(--edge-accent) !important;
      }
      body:not(.theme-endfield-round) [data-cordis-switch],
      body:not(.theme-endfield-round) [class*='actionButton' i] {
        border-radius: 999px !important;
        /* Same squircle trap as the approval stadium above: 999px only reads
           as a pill when the corner SHAPE is round. */
        corner-shape: round !important;
      }
      /* ---------- Session header actions (agent preset / subagent / jobs) ---------- */
      [class$='_trigger']:hover:not(:disabled),
      [class$='_trigger'][aria-expanded='true'],
      [class$='_trigger']:focus-visible {
        color: #000 !important;
        background: var(--edge-accent) !important;
      }
      /* ---------- Agent-preset header chip: accent fill, stock geometry ---------- */
      /* Hash-free scope for the old .SVAs4q_label: the chip is the preset label the
         agent-preset plugin registers into the "conversation.session.header.actions"
         slot. A bare [class*='_label'] is PROHIBITED here: it was tried first and it
         yellowed plain list labels (产物 / settings / jobs names), which is why this
         was hash-pinned in the first place.

         DOM measured off the running 0.1.5-rc.2 GUI (not inferred):

           div.pI_x6G_centerCol
             > header.wSkVaW_header
                 > div.wSkVaW_titleRow
                   > div.wSkVaW_titleCluster
                     > div.wSkVaW_headerActions
                       > div                  <- the slot's own entry wrapper.
                         > span.SVAs4q_label     It has NO class at all, so it
                           > svg.SVAs4q_icon     cannot be named either.

         Two silent-failure lessons are baked in here — a selector that matches
         nothing reports nothing, so both cost a shipped bug:
           1. The chip is NOT a child of _header; it is four levels down. Every '>'
              between the header and the chip encodes how many wrappers upstream
              happens to render, and upstream has now added wrappers twice.
           2. The chip's own parent is a class-less wrapper, so the depth cannot be
              collapsed onto a named container either.
         The scope therefore STOPS at the actions container and the chip is picked
         out by a property of the chip itself: it is the only _label in that slot
         carrying an icon. The jobs rows render text-only _label spans and the
         schedule module declares no _label local at all, so the scope still does
         exactly what it exists for. */
      [class$='_centerCol'] [class$='_header'] [class$='_headerActions'] [class*='_label']:has(> svg) {
        color: #000 !important;
        background: var(--edge-accent) !important;
        padding: 0 12px !important;
      }
      body:not(.theme-endfield-round) [class$='_centerCol'] [class$='_header'] [class$='_headerActions'] [class*='_label']:has(> svg) {
        border-radius: 0 !important;
      }
      [class$='_centerCol'] [class$='_header'] [class$='_headerActions'] [class*='_label']:has(> svg) svg,
      [class$='_centerCol'] [class$='_header'] [class$='_headerActions'] [class*='_label']:has(> svg) [class*='_icon'] {
        opacity: 1 !important;
        color: #000 !important;
      }
      /* DELIBERATELY NOT STRETCHED. This rule used to carry flex:1 1 auto and
         max-width:none, and an earlier attempt of this fix also flattened the slot
         wrapper (display:contents) and grew _headerActions, to reproduce the old
         "chip fills the action row" look. On the real 0.1.5-rc.2 header that turns
         the chip into a full-width yellow BAR across the top of the conversation
         (measured: 923px of a 976px row) — nothing like the stock chip it is
         replacing, and reported straight back as "现在变成一个长条了".
         The theme's job here is the ACCENT, not the geometry: the chip keeps its
         stock size/hit area (height, 180px cap and ellipsis included) and only its
         colours change. Everything that made it grow is gone — do not reintroduce
         flex/max-width/display overrides without looking at it on the real page. */
      /* ================= dark compaction notice + residual blues ================= */
      /* Dark mode: warm label grays (compaction notice title/summary/sep used bluish defaults) */
      body[data-ds-dark-theme] {
        --dsw-alias-label-tertiary: #9a9d98;
        --dsw-alias-label-caption: #a4a6a1;
        --dsw-alias-label-dimmed: #70736f;
        --dsw-alias-label-primary-dimmed: #d8d9d5;
        --dsw-alias-label-primary-inverted: #101110;
      }
      /* Preset menu descriptions readable without hover in dark */
      body[data-ds-dark-theme] [class$='_itemDesc'] {
        color: #c5c7c2 !important;
      }
      /* Light + dark: warm the remaining bluish-gray surfaces / buttons / code blocks */
      body {
        --dsw-alias-bg-layer-3: #dcddd6;
        --dsw-alias-bg-module-platform: #f2f2ec;
        --dsw-alias-markdown-code-block: #ecece6;
        --dsw-alias-button-elevated-fill: #f2f2ec;
        --dsw-alias-button-floating-fill: #f2f2ec;
        --dsw-alias-button-floating-hover: #e8e8e2;
        --dsw-alias-button-ghost-active-fill: #dcddd6;
        --dsw-alias-button-ghost-active-hover: #d8d9d5;
        --dsw-alias-button-ghost-active-border: #b6b8b3;
        --dsw-alias-button-primary-hover: #2a2b28;
        --dsw-alias-button-contrast-fill: #3a3c38;
        --dsw-alias-tooltip-bg: #2a2b28;
        --dsw-specific-input-major: #f2f2ec;
        --dsw-specific-selector: #e8e8e2;
        --dsw-specific-tip: #e8e8e2;
        --dsw-static-blue-400: #757874;
        --dsw-static-blue-450: var(--edge-accent);
        --dsw-static-blue-500: #101110;
        --dsw-alias-label-quaternary: #6a6d68;
        --dsw-alias-label-error: #ff3b30;
        --dsw-alias-label-inverse: #101110;
        --dsw-alias-line-secondary: #d8d9d5;
        --dsw-alias-separator-primary: #9a9d98;
        --dsw-alias-border-secondary: #b6b8b3;
        --dsw-alias-bg-primary: #f2f2ec;
        --dsw-alias-interactive-bg-primary: var(--edge-accent);
        --dsw-alias-fill-l2: #dcddd6;
        --dsw-alias-fill-tsp-secondary: #dcddd6;
      }
      body[data-ds-dark-theme] {
        --dsw-alias-bg-layer-3: #2c2e2a;
        --dsw-alias-bg-module-platform: #2c2e2a;
        --dsw-alias-bg-layer-2: #1e201d;
        --dsw-alias-markdown-code-block: #181a18;
        --dsw-alias-button-elevated-fill: #3a3c38;
        --dsw-alias-button-floating-fill: #343633;
        --dsw-alias-button-floating-hover: #3a3c38;
        --dsw-alias-button-ghost-active-fill: #343633;
        --dsw-alias-button-ghost-active-hover: #3f413d;
        --dsw-alias-button-ghost-active-border: #5f6460;
        --dsw-alias-button-primary-hover: var(--edge-accent-deep);
        --dsw-alias-button-contrast-fill: #f5f5f0;
        --dsw-alias-tooltip-bg: #2a2b28;
        --dsw-specific-input-major: #202220;
        --dsw-specific-selector: #2c2e2a;
        --dsw-specific-tip: #2c2e2a;
        --dsw-static-blue-400: #9a9d98;
        --dsw-static-blue-450: var(--edge-accent);
        --dsw-static-blue-500: #f5f5f0;
        --dsw-alias-label-quaternary: #9a9d98;
        --dsw-alias-label-error: #ff6b61;
        --dsw-alias-label-inverse: #101110;
        --dsw-alias-line-secondary: #343633;
        --dsw-alias-separator-primary: #70736f;
        --dsw-alias-border-secondary: #4a4d49;
        --dsw-alias-bg-primary: #181a18;
        --dsw-alias-interactive-bg-primary: var(--edge-accent);
        --dsw-alias-fill-l2: #242624;
        --dsw-alias-fill-tsp-secondary: #242624;
      }
      /* Token meter: messages segment signal yellow, system warm gray (tools keeps purple)
         Both suffixes are unique to the ContextMeter component, so a bare substring
         match is safe (hash-pinned .JObwrW_* died in the 0.1.2-rc.1 rehash). */
      [class*='_colorMessages'] {
        --meter-tint: var(--edge-accent) !important;
      }
      [class*='_colorSystem'] {
        --meter-tint: #9a9d98 !important;
      }
      /* Appearance theme cube selected border: warm.
         '_selected' as a bare substring is safe-ish BECAUSE the rule only sets
         border-color: an element without a border is untouched, and any bordered
         selected element gets the warm line colour — which is the theme's
         de-blue-ing goal everywhere anyway. In dark mode the broad accent rule
         further down (0,2,0 specificity) outranks this and keeps its own colour. */
      [class*='_selected'] {
        border-color: var(--dsw-alias-border-l2) !important;
      }
      /* Hero preview badge: solid signal-yellow + black (reference accent chip).
         '_previewBadge' is unique to the hero shell (HeroShell on 0.1.2-rc.1). */
      [class*='_previewBadge'] {
        color: #101110 !important;
        background: var(--edge-accent) !important;
        border-color: var(--edge-accent) !important;
      }
      /* ---------- Hero backdrop glow: brand blue -> signal yellow ----------
         The empty-conversation hero paints one large blurred ellipse behind the
         composer card (ConversationRoot's <HeroGlow>, class *_heroGlow, figma
         313:14109; feGaussianBlur stdDeviation 50, ellipse 135% of the column
         width centred 92px above its bottom edge).
         Its colour is an SVG PRESENTATION ATTRIBUTE — fill="#6187D8"
         fill-opacity="0.08" — not a token, so the whole "neutralize remaining
         DeepSeek brand blues" variable block above could never reach it: a soft
         periwinkle haze survived the theme on that one page. A presentation
         attribute loses to ANY author CSS declaration, so restyling the ellipse
         here is sufficient and no app source is touched.

         Opacity is per scheme, and the two values are MEASURED, not picked: the
         app's exact glow svg was rendered headless over each --dsw-alias-bg-base
         and the ellipse core sampled, so the replacement can be matched to the
         presence of the glow it replaces (Y = 0.2126R+0.7152G+0.0722B):
           light #e8e8e2 (Y 231.5): 8% #6187D8 -> #DDE0E1 (Y 223.3, -8.2)
                                    8% #fff500 -> #E9E8D0 (Y 230.4, -1.1)
           dark  #101110 (Y  16.8): 8% #6187D8 -> #161A1F (Y  25.0, +8.2)
                                    5% #fff500 -> #1C1C0F (Y  27.1, +10.3)
         Light keeps 8%: yellow there is almost luminance-NEUTRAL and shifts only
         chroma (blue channel -18), i.e. a warm breath on the paper rather than
         the blue's grey-blue darkening — gentler than what it replaces, not
         louder. Dark had to come down from 8%/7%: over near-black, added
         luminance reads far more readily than subtracted blue does over cream
         (7% measured #20200E, Y +13.4 — about 1.6x the blue's lift), and 5%
         lands within ~2 Y of the original glow. So the hero keeps exactly the
         depth it had, in the theme's own accent.
         Matched on the '_heroGlow' CSS-module suffix, never on a build hash.
         NOTE: 0.1.2-rc.1 removed the glow SVG entirely (the hero was merged into
         ConversationRoot with no <HeroGlow>), and the module is still absent in
         0.2 (verified against the shipped 0.2.0-rc.2 bundles), so these rules
         match nothing today; they are kept as a self-healing hook in case
         upstream restores it. */
      [class*='_heroGlow'] ellipse {
        fill: var(--edge-signal, var(--edge-accent)) !important;
        fill-opacity: var(--edge-glow-light) !important;
      }
      body[data-ds-dark-theme] [class*='_heroGlow'] ellipse {
        fill-opacity: var(--edge-glow-dark) !important;
      }
      /* Brand wordmark HARNESS chip: signal-yellow box + black letters (both modes) */
      body {
        --dsw-alias-label-primary-inverted: #101110;
      }
      [class*='brand'] svg rect,
      [class$='_newSession'] svg rect {
        fill: var(--edge-accent) !important;
      }
      /* Compaction notice row: soft yellow wash + accent in dark, hover = solid inversion */
      body[data-ds-dark-theme] [class$='_compactionRow'] {
        background: rgba(var(--edge-accent-rgb), 0.08) !important;
        border-left: 2px solid rgba(var(--edge-accent-rgb), 0.55) !important;
      }
      body[data-ds-dark-theme] [class$='_compactionButton']:hover:not(:disabled),
      body[data-ds-dark-theme] [class$='_compactionButton']:focus-visible {
        background: var(--edge-accent) !important;
      }
      body[data-ds-dark-theme] [class$='_compactionButton']:hover *,
      body[data-ds-dark-theme] [class$='_compactionButton']:focus-visible * {
        color: #000 !important;
      }
      body[data-ds-dark-theme] [class$='_compactionButton']:hover [class$='_compactionSep'],
      body[data-ds-dark-theme] [class$='_compactionButton']:focus-visible [class$='_compactionSep'] {
        background: #000 !important;
      }
      /* ================= composer add (+) button hover inversion ================= */
      /* Dark: + icon signal yellow at rest; on hover solid yellow bg + black icon.

         SCOPED TO THE COMPOSER, like the '_arrow' rule below and for the same
         reason: the hook is a bare SUBSTRING ('_add'), so every upstream class that
         merely CONTAINS it was painted too. Audited against the installed bundles
         (0.1.7-era), the collision set is:
           RlGAzG_add             composer + button                    <- the target
           _3nPmjq_addActions     settings > 模型 add-block WRAPPER   <- the report
           _3nPmjq_addBlock / _addCard / _addModes / _addPanel / _addModelButton
           _0SbxAa_add            deliverables file-diff ADDED line
           LFNH1G_added / kuvljq_added / pFy1Ka_diffAdded /
           haSm5q_promptDiffLineadded
           qWvkEq_address*        sidebar-browser address bar
           fO69Vq_addButton / _3nPmjq_addButton   (what the old ':not()' excluded)

         The reported screenshot is the WRAPPER. '_addActions' is a plain <div>
         around 添加模型提供商, so ':disabled' never applies and pointing at the
         BUTTON hovers the wrapper as well. The theme filled the wrapper with the
         SOLID accent while the button kept upstream's translucent wash
         (rgba(255,245,0,.18)) plus color: label-primary — #f5f5f0 on #fff500 =
         1.05:1, an invisible label. The button's dashed border kept drawing over
         the fill, which is exactly what the report shows. Measured on the running
         build (not inferred): rest -> wrapper transparent, hover -> wrapper
         rgb(255,245,0) under a button at rgb(245,245,240).

         ':not([class*='_addButton'])' could not have caught it — the wrapper is not
         the button — and every '*_add*' container upstream adds would have had to be
         appended to that exclusion list one bug report at a time. Scoping fixes the
         whole family at once, the same way '_arrow' was fixed.

         The scope is the pair the composer '_primary' / '_arrow' rules already use,
         so the + keeps its inversion. '[data-composer-seat]' is included because the
         seat declares it upstream ('data-composer-seat', an e2e anchor): a
         '[class$=]' hook dies silently the moment upstream appends a second class to
         that element, which is the failure mode this file has already paid for.

         Note the + is the ONLY composer element whose class contains '_add'; the
         scope cannot reach the settings wrappers, the diff lines or the address bar.
         Verified by test/tools/hover-check.js against real hovered pixels in both
         palettes and both schemes. */
      body[data-ds-dark-theme] :is([data-composer-seat], [class$='_composerSeat'], [class$='_composerHero']) [class*='_add'] {
        color: var(--edge-accent) !important;
      }
      body[data-ds-dark-theme] :is([data-composer-seat], [class$='_composerSeat'], [class$='_composerHero']) [class*='_add']:hover:not(:disabled),
      body[data-ds-dark-theme] :is([data-composer-seat], [class$='_composerSeat'], [class$='_composerHero']) [class*='_add']:focus-visible {
        color: #000 !important;
        background: var(--edge-accent) !important;
      }
      /* ================= composer primary send/stop button ================= */
      /* Dark: hardcoded #fff icon on yellow info-fill -> black icon; hover deeper yellow.
         Scoped to the composer (the seat band in a live conversation, the hero
         wrapper on the empty state) and to <button>: '_primary' as a bare suffix is
         too generic to trust with a colour flip anywhere else. */
      body[data-ds-dark-theme] :is([class$='_composerSeat'], [class$='_composerHero']) button[class*='_primary'] {
        color: #101110 !important;
      }
      body[data-ds-dark-theme] :is([class$='_composerSeat'], [class$='_composerHero']) button[class*='_primary']:hover:not(:disabled) {
        color: #101110 !important;
        background: var(--edge-accent-deep) !important;
      }
      /* ================= light-mode white-on-dark buttons keep white icon ================= */
      /* Generic hover inversion would make the white send icon black on the dark fill.
         (The old list also had .zGbnIq_primaryButton from settings › 模型; upstream
         removed that class in 0.1.2-rc.1. If a replacement appears, name it here
         explicitly rather than widening the composer scope.) */
      body:not([data-ds-dark-theme]) :is([class$='_composerSeat'], [class$='_composerHero']) button[class*='_primary'],
      body:not([data-ds-dark-theme]) :is([class$='_composerSeat'], [class$='_composerHero']) button[class*='_primary']:hover:not(:disabled) {
        color: #fff !important;
      }
      /* ================= buttons the theme fills with the SOLID accent =================
         Settings > 模型 draws its row actions with a '<hash>_secondaryButton'
         class (zGbnIq_ in the 0.1.1 bundles), whose upstream rule is:
             color:      var(--dsw-alias-label-primary)
             background: var(--dsw-alias-interactive-bg-hover-solid)   (on :hover)
         This theme maps that background token to the solid accent but upstream keeps
         owning the foreground — so in dark mode the label stayed label-primary
         (#f5f5f0) on signal yellow. Measured from a real screenshot of the 编辑
         button: 63 px of #f5f5f0 sitting on #fff500 = 1.05:1, i.e. the word was
         invisible. On 武陵青 the same pairing is 2.61:1 — still failing, just less
         obviously, which is how it stayed hidden.

         Why the existing hover-inversion rule did not already cover it: that
         selector deliberately EXCLUDES plain buttons, because a button's own fill
         and text must survive hover (the yellow toggle keeps black text, the
         white-on-dark send button keeps white). This button is the case where the
         fill comes from the THEME and the text from the APP, so it has to be named.

         Scoped to the accent-filled states only, so the resting transparent button
         keeps label-primary and stays correct in both schemes (measured 16.00:1
         dark / 16.84:1 light). Guarded by test/settings-buttons.test.js.

         .HOVERPROBE is included deliberately: a screenshot/computed-style test
         cannot trigger :hover, so the test swaps in that class, which has the same
         0,1,0 specificity as the pseudo-class and therefore the same cascade
         outcome. Naming it here keeps the rule the test verifies identical to the
         rule that ships, instead of testing a near-copy. It never matches in the
         real app, since nothing renders that class.

         The class list is not just the reported button. Auditing the installed
         bundles for elements whose hover background is that token found SIX, and
         three of them additionally re-assert color:label-primary in the same rule
         (so they would fight a token-level fix):
           *_secondaryButton   settings > 模型 row actions           <- reported
           *_inspectButton     inspect panels (cordis / skill / tool —
                               three modules, one semantic suffix)
           *_arrow             attachment carousel arrow
           *_add               composer + (already handled above)
         All are the same defect on different screens, so they are fixed together
         rather than one bug report at a time.

         MATCHING IS HASH-FREE and matched on the SUBSTRING, not [class$=...]: an
         attribute-suffix match requires the WHOLE class attribute to end with the
         string, so it silently misses any element that carries a second class
         after it (measured: [class$='_inspectButton'] failed on
         class="gNWCoW_inspectButton HOVERPROBE"). Upstream composes class lists
         freely AND rehashes modules between releases (0.1.2-rc.1 killed all 33
         pinned hashes), so the semantic token embedded in the class is the only
         durable hook — '_secondaryButton' / '_inspectButton' are specific enough
         that no other component uses them.

         '_arrow' is the one exception that needs SCOPING, not a bare match: two
         other components (trajectory, workspace) also carry *_arrow classes and
         take NO hover fill, so a bare match would force ink onto elements that
         keep their normal background — black-on-near-black in dark mode,
         inventing a new contrast bug while fixing this one. The attachment
         carousel lives inside the composer, so the composer wrappers scope it;
         if a hover-filled arrow ever renders elsewhere, add its scope here. */
      :is([class*='_secondaryButton'], [class*='_inspectButton']):hover:not(:disabled),
      :is([class*='_secondaryButton'], [class*='_inspectButton']):hover:not(:disabled) svg,
      :is([class*='_secondaryButton'], [class*='_inspectButton']):hover:not(:disabled) svg path,
      :is([class*='_secondaryButton'], [class*='_inspectButton']).HOVERPROBE:not(:disabled),
      :is([class*='_secondaryButton'], [class*='_inspectButton']).HOVERPROBE:not(:disabled) svg,
      :is([class*='_secondaryButton'], [class*='_inspectButton']).HOVERPROBE:not(:disabled) svg path,
      :is([class$='_composerSeat'], [class$='_composerHero']) [class*='_arrow']:hover:not(:disabled),
      :is([class$='_composerSeat'], [class$='_composerHero']) [class*='_arrow']:hover:not(:disabled) svg,
      :is([class$='_composerSeat'], [class$='_composerHero']) [class*='_arrow']:hover:not(:disabled) svg path,
      :is([class$='_composerSeat'], [class$='_composerHero']) [class*='_arrow'].HOVERPROBE:not(:disabled),
      :is([class$='_composerSeat'], [class$='_composerHero']) [class*='_arrow'].HOVERPROBE:not(:disabled) svg,
      :is([class$='_composerSeat'], [class$='_composerHero']) [class*='_arrow'].HOVERPROBE:not(:disabled) svg path {
        /* Ink on accent: 16.50:1 on 谷地黄, 6.62:1 on 武陵青 — both AA. */
        color: #101110 !important;
        fill: currentColor !important;
      }
      /* ---------- light mode: the danger (移除) button needs a darker red ----------
         Not part of the accent work, but measured by the same test and failing:
         --dsw-alias-state-error-primary is #ff3b30, which on the settings panel
         (#f2f2ec) is only 3.16:1 — below AA for the 12px label it paints. iOS-style
         reds are tuned for white-on-red fills, not red-on-paper text. Darkening the
         TEXT colour alone (the token keeps its value for fills/dots elsewhere)
         brings it to 5.12:1 while staying unmistakably red.
         (0.1.2-rc.1 removed the old zGbnIq_dangerButton class; the semantic suffix
         is kept so the rule re-arms itself if the button returns under the same
         name, and no-ops harmlessly until then.) */
      body:not([data-ds-dark-theme]) [class*='_dangerButton'] {
        color: #c62016 !important;
      }
      /* ================= dark mode: selected rows = solid signal-yellow + black text ================= */
      /* The translucent yellow wash makes white text look muddy olive; the reference
         inverts to black-on-signal-yellow, so selected rows get the full inversion. */
      body[data-ds-dark-theme] [class*='selected' i]:not([class*='unselected' i]) {
        color: #000 !important;
        background: var(--edge-accent) !important;
        border-color: var(--edge-accent) !important;
      }
      body[data-ds-dark-theme] [class*='selected' i]:not([class*='unselected' i]) *:not(svg):not(path) {
        color: #000 !important;
      }
      /* ================= ask_user_question option chips ================= */
      /* Two contrast collisions in the question card (@deepseek-ai/dsh-client-ui-user-questions),
         both measured on a real card rather than guessed.

         1) The recommended chip. Upstream paints it with
              color: var(--dsw-alias-button-info-fill)
              background: var(--dsw-specific-sidebar-nav-item-active-accent)
            i.e. it uses info-fill as a FOREGROUND. This theme maps that token and the
            nav accent to the SAME value in both modes (#101110 light / #fff500 dark),
            so the label painted itself onto its own fill and the chip measured as a
            single flat colour with ZERO glyph pixels. Broken in BOTH modes, not just
            dark. Pin the pair explicitly instead of retuning either token, because
            both are consumed as real background fills elsewhere. */
      :is([role='radio'], [role='checkbox']) [class*='badge' i] {
        color: #101110 !important;
        background: var(--edge-accent) !important;
      }
      /* On a selected row the row itself is already solid signal yellow, so the chip
         inverts to keep its edge instead of dissolving into the row. */
      body[data-ds-dark-theme] [class*='selected' i]:not([class*='unselected' i]) [class*='badge' i] {
        color: var(--edge-accent) !important;
        background: #101110 !important;
      }
      /* 2) The option number ("1", "2", ...). The blanket dark inversion above
            recolours descendant TEXT to black but cannot touch a descendant's own
            background, so this chip kept its overlay fill
            (--dsw-alias-bg-overlay = #1c1e1c) and rendered a black digit on
            near-black: measured 1.25:1, i.e. the numbering vanished on the selected
            row. Wash the chip rather than filling it, so the digit reads on yellow
            and the chip still looks like a chip. */
      body[data-ds-dark-theme] [class*='selected' i]:not([class*='unselected' i]) [class*='number' i] {
        color: #101110 !important;
        background: rgba(16, 17, 16, 0.16) !important;
      }
      /* ---------- Turn-status label ("Deep diving...") ----------
         MOVED AND RE-MECHANISED ON DSH 0.2, so the recolour moved with it.

         On 0.1.x the label was owned by @deepseek-ai/dsh-client-ui-conversation as
         'Md3f7G_turnStatus' and painted as GRADIENT TEXT — a linear-gradient
         background, -webkit-text-fill-color: transparent plus background-clip:
         text, shimmered by animating background-position:

           background: linear-gradient(90deg,
             var(--dsw-static-deepseek-500) 0%   40%,
             var(--dsw-static-deepseek-200) 50%,
             var(--dsw-static-deepseek-500) 60% 100%);
           color: #0000; -webkit-text-fill-color: transparent;

         Two consequences drove the 0.1.x rules that used to live here:
           1. A plain 'color:' CANNOT recolour that label — the transparent text
              fill wins, so the recolour had to go through the gradient itself.
           2. Retinting the shared --dsw-static-deepseek-* tokens would be the wrong
              lever: --dsw-static-deepseek-500/200 also back
              --dsw-alias-button-info-fill, --dsw-alias-state-business-primary and
              --dsw-specific-bubble-highlight (verified in
              dsh-client-ui-theme/styles/design-platform.css), so the theme maps
              them to ink/paper on purpose.
         Hence only background-image was overridden, leaving upstream's
         background-size, background-position and shimmer animation untouched.

         ON 0.2 THERE IS NO GRADIENT AND NO 'turnStatus' CLASS. The same label now
         lives in @deepseek-ai/dsh-client-ui-chat as '<hash>_running' and is
         masked-sweep text whose only levers are the two
         --dsw-alias-label-deep-diving* tokens. A rule matching '[class*=
         "turnStatus"]' can never fire on 0.2, so the recolour is carried by the
         theme.overrideTokens layer above instead (search for
         '--dsw-alias-label-deep-diving'). Measured on a real 0.2.0-rc.2 page with
         the old rules still present: the token kept resolving to the app's own
         color-mix(in srgb, #101110 70%, #172554) and the label lost the theme
         colour entirely. test/selector-guard.test.js pins both the 0.2 class hook
         and the token pair so this cannot silently rot again.

         COLOUR CHOICE IS MEASURED, NOT PICKED BY EYE — and it did not have to be
         re-derived for 0.2, because both tokens paint glyphs against the SAME two
         surfaces (bg-base and bg-layer-1), and under prefers-reduced-motion the
         sweep is effectively held inside the text. Every stop therefore still has
         to clear WCAG AA 4.5:1 against both. Measured:
           light bg #e8e8e2 / #f2f2ec —  #fff500 scores 1.02:1 (invisible; the naive
             "just make it yellow" reading of this request), #8f7c00 3.38, #7d6c00
             4.25, and #6b5d00 5.35 is the FIRST gold that clears AA (mid #3f3600
             9.82);
           dark  bg #101110 / #181a18 —  #fff500 15.26 (mid #a08a00 5.11), while
             #8f7c00 falls to 4.21 and fails.
         Hence the sweep DIPS deeper in both modes instead of lifting brighter:
         in light mode no gold above #6b5d00 can clear AA, and in dark mode a pale
         lift band desaturates to near-white and loses the yellow entirely.
         Light mode is a deep gold rather than signal yellow for the same reason the
         watermark and rail are not: on cream, #fff500 is not a colour choice, it is
         an erasure. The 武陵青 palette swaps both stops to its own teal pair
         (#006a6a / #003f3f light, #14d0d0 / #7ee7e7 dark) by redefining
         --edge-status-* in its body class, so the palette flip re-resolves the
         tokens with no JS repaint — the same var() trick as --dsw-alias-brand-primary. */
      /* ================= boot loading screen ================= */
      /* Fixed plate above everything, including the shell overlay layer. It exists
         only while the boot animation plays and is removed afterwards, so none of
         these rules match during normal use. Measurements come from the reference
         frame (1340x731) expressed as ratios so they scale with the viewport. */
      [data-endfield-loader] {
        position: fixed;
        inset: 0;
        z-index: 2147483000;
        background: #101110;
        /* Not inherited from the app: the plate can paint before tokens resolve,
           and since the theme stopped overriding the root font token it must not
           depend on inheritance for its face either. Both the family and the
           openType features are declared here rather than globally. */
        color: #f5f5f0;
        font-family: var(--edge-font);
        font-feature-settings: "tnum" 1, "ss01" 1;
        overflow: hidden;
        /* Never trap the user: even mid-animation the app underneath stays usable. */
        pointer-events: none;
        opacity: 1;
        /* No opacity transition: the fade is driven from JS (see finish()) because a
           CSS transition proved not to run in every renderer this plate targets.
           finish() also sets inline transition:none so nothing can fight it. */
      }
      /* Kept as a state hook (and a fallback for a renderer that never runs the JS
         fade) — the inline opacity written by finish() is what actually animates. */
      [data-endfield-loader][data-endfield-loader-exit] {
        opacity: 0;
      }
      /* Faint industrial grid, matching the reference backdrop texture. */
      [data-endfield-loader-tex] {
        position: absolute;
        inset: 0;
        opacity: 0.55;
        background-image:
          repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.014) 0 1px, transparent 1px 4px),
          repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.010) 0 1px, transparent 1px 120px);
      }
      /* 8px rail: dim track full height, signal-yellow fill from the top down. */
      /* 10px rail, measured from the reference (10/1184 of the width). */
      [data-endfield-loader-track] {
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 10px;
        background: rgba(var(--edge-accent-rgb), 0.10);
      }
      [data-endfield-loader-fill] {
        position: absolute;
        left: 0;
        top: 0;
        width: 10px;
        height: 0%;
        background: var(--edge-accent);
      }
      /* Meter RIDES THE FILL END: its top offset is set per frame from the same eased
         progress value that drives the fill height (see step()), so the readout
         descends with the bar. The exact offset and the clamping are done in JS,
         where the group's real height is known — a pure CSS percentage would let the
         readout hang off the bottom of the screen as the fill approaches 100%.
         Deliberately no CSS transition on the top offset: it is already updated every
         frame, and a transition would make the readout visibly lag the bar. */
      [data-endfield-loader-meter] {
        position: absolute;
        left: 26px;
        top: 0;
        will-change: top;
      }
      [data-endfield-loader][data-endfield-loader-complete] [data-endfield-loader-meter] {
        position: fixed !important;
        left: 26px !important;
        top: auto !important;
        bottom: 64px !important;
      }
      /* ---- completion flourish: yellow sweep to the right, then fade ----
         Starts as the rail itself (same 10px width, same colour, same left edge) and
         widens to cover the viewport, so the sweep reads as the finished bar flooding
         the screen rather than a new element appearing.
         Width and opacity are animated from JS (see finish()), deliberately NOT by a
         CSS transition: measured in the verification renderer, a transition declared
         here never started — no transitionrun/start/end events fired and the computed
         width stayed at 10px well past its duration — which would leave a thin stub
         instead of a sweep. These rules therefore only describe the resting state and
         must not declare a width/opacity transition that would fight the JS. */
      [data-endfield-loader-wipe] {
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 10px;
        background: var(--edge-accent);
        opacity: 0;
      }
      [data-endfield-loader-tick] {
        display: block;
        width: 4px;
        height: 15px;
        background: var(--edge-accent);
      }
      [data-endfield-loader-pct] {
        display: block;
        margin-top: 7px;
        color: var(--edge-accent);
        font-size: 39px;
        font-weight: 700;
        line-height: 1;
        letter-spacing: -0.01em;
        font-variant-numeric: tabular-nums;
      }
      [data-endfield-loader-status] {
        display: block;
        margin-top: 12px;
        color: #666;
        font-size: 11px;
        font-weight: 400;
        letter-spacing: 0.02em;
      }
      /* ---- Poster brand block --------------------------------------------------
         Measured from the supplied key-art (1184x685) by scanning its pixels, not
         estimated — the ink bands on the right half of the reference are:
           block left ink edge  x=868  -> 868/1184 = 73.3% of the width
           right-most ink       x=1098 -> right gap 86px = 7.3% of the width
           kicker band          y 258..260   h=3    (ratio to cap 0.10)
           END band             y 265..293   h=29   -> cap 4.23% of plate height
           FIELD band           y 297..325   h=29   -> line pitch 32px, 32/29 = 1.10
           chevron band         y 498..506   x=841  -> outdent 868-841 = 27px
           tagline band         y 543..551   h=9, run width 231px
         The block is LEFT-aligned internally (all rows share x=868) but placed on
         the right — that combination is what gives the reference its look; a
         right-aligned (ragged-left) block reads completely differently.

         GEOMETRY MODEL — the block is anchored by its RIGHT margin, not by a left
         percentage. That is deliberate and is what fixes two measured faults:
           1. A left percentage (the old --edge-rail: 73%) sets where the block
              STARTS and lets its width run toward the right edge, so the margin
              that a viewer actually reads as "too far right" was never controlled.
              Anchoring 'right' makes that margin the declared quantity, and the
              rhythm line falls out of the widest row instead of being guessed.
           2. Sizing purely in vh made the wordmark shrink on a wide-but-short
              window and, at the old 4.2vh, rendered the cap at 3.01% of plate
              height against the reference's 4.23% — measurably ~70% of reference,
              which is why it read as too small.
         --edge-word is therefore clamp(26px, min(5.2vh, 4.8vw), 64px):
           min(5.2vh, 4.8vw)  scales with the SMALLER axis, so neither a short nor
                              a narrow window can push the block into the rail;
           26px floor         keeps the sub-rows legible on a tiny plate;
           64px ceiling       measured: without it, cap-height fell to 2.69% of H
                              at 2560x1440 (the block visibly shrank on a large
                              display); 64px holds it at ~3.2% and up.
         Verified across 13 viewports from 520x900 to 2560x1440: cap-height stays
         within 3.1-3.9% of plate height (reference 4.23%, intentionally a touch
         under — see below) with no overflow past any edge and >=150px clearance
         from the progress rail and its meter.
         The block still renders slightly under reference scale on purpose: the
         key-art is a full-bleed poster, whereas this plate flashes over an app.
         Every row is a ratio of --edge-word, so this one value rescales the whole
         block without disturbing the measured proportions above. The small rows
         additionally carry a px floor — see the max() calls below. */
      [data-endfield-loader] {
        --edge-word: clamp(26px, min(5.2vh, 4.8vw), 64px);
        /* Distance from the plate's right edge to the block's right edge. The %
           term keeps it proportional on a wide display; the px term stops it
           collapsing on a narrow one. */
        --edge-gap: max(64px, 12%);
      }
      [data-endfield-loader-brand] {
        position: absolute;
        right: var(--edge-gap);
        top: 50%;
        transform: translateY(-50%);
        /* No max-width: every row sets white-space: nowrap, so a width cap cannot
           wrap them — it only clips. The block moves instead (see the --edge-gap
           media queries) so the longest row always fits. */
      }
      /* Anchor to --edge-word like every other row. Without this the em below
         resolves against the inherited root font-size (16px), which rendered the
         kicker at 2.25x its reference size and bloated the whole block. */
      [data-endfield-loader-kicker] {
        display: block;
        font-size: var(--edge-word);
      }
      [data-endfield-loader-kicker]::before {
        content: 'DEEPSEEK HARNESS';
        display: block;
        margin-bottom: 0.5em;
        color: #f5f5f0;
        /* max() floor: the reference ratio alone (0.135em of the wordmark) computes
           to ~4px on a short plate, which renders as an illegible grey smudge
           rather than text. 9px is the smallest size this still reads at. */
        font-size: max(9px, 0.155em);
        font-weight: 600;
        letter-spacing: 0.26em;
        white-space: nowrap;
        opacity: 0.95;
      }
      /* Both rows: the negative margin cancels Arial's left side bearing so the
         INK edge lands on the rhythm line, not the glyph box edge. */
      [data-endfield-loader-word] {
        display: block;
        margin-left: -0.055em;
        color: #f5f5f0;
        font-size: var(--edge-word);
        font-weight: 900;
        /* 0.80, not 1.10: the reference pitch/cap of 1.10 is measured between
           INK tops, while line-height spans the full em box (ascender+descender),
           which for Arial-900 is ~1.38x the cap height. 1.10 as a line-height
           renders a visibly loose 1.52 ink pitch. */
        line-height: 0.80;
        letter-spacing: 0.01em;
        white-space: nowrap;
      }
      [data-endfield-loader-word1]::before { content: 'END'; }
      [data-endfield-loader-word2]::before { content: 'FIELD'; }
      /* ---- detail cluster: chevron outdented into the left margin ---- */
      [data-endfield-loader-detail] {
        display: block;
        position: relative;
        margin-top: 1.9em;
        font-size: var(--edge-word);
      }
      [data-endfield-loader-chev] {
        position: absolute;
        left: -0.26em;
        top: 0.02em;
        width: 0.12em;
        height: 0.24em;
      }
      /* Two stacked chevrons drawn from borders — no glyph, no font dependency. */
      [data-endfield-loader-chev]::before,
      [data-endfield-loader-chev]::after {
        content: '';
        position: absolute;
        left: 0;
        width: 0.10em;
        height: 0.10em;
        border-left: 0.028em solid var(--edge-accent);
        border-bottom: 0.028em solid var(--edge-accent);
        transform: rotate(-45deg);
      }
      [data-endfield-loader-chev]::before { top: 0; }
      [data-endfield-loader-chev]::after { top: 0.09em; }
      [data-endfield-loader-sub]::before {
        content: 'EDGE INTELLIGENCE THEME';
        display: block;
        color: #8a8d88;
        /* Same legibility floor as the kicker: measured, the bare ratio rendered
           this row 3px tall — visible as a blur, not readable as words. */
        font-size: max(9px, 0.135em);
        font-weight: 500;
        letter-spacing: 0.12em;
        white-space: nowrap;
      }
      [data-endfield-loader-seq]::before {
        content: 'TERRA RESEARCH COMMISSION / BOOT SEQUENCE';
        display: block;
        margin-top: 0.4em;
        color: #6a6d64;
        font-size: max(8px, 0.125em);
        font-weight: 500;
        letter-spacing: 0.10em;
        white-space: nowrap;
      }
      [data-endfield-loader-squares] {
        display: grid;
        grid-template-columns: repeat(6, 0.115em);
        gap: 0.04em;
        margin-top: 0.30em;
      }
      [data-endfield-loader-squares] i {
        display: block;
        height: 0.05em;
        background: #2e302d;
      }
      [data-endfield-loader-squares] i[data-on] {
        background: var(--edge-accent);
      }
      /* Tagline closes the block on the same rhythm line.
         Reference: cap 11px across 232px, i.e. cap/width 0.38 — unreachable in
         Arial, where an 11px-cap run of this string measures 299px (340px at the
         reference's tracking). The source art uses a condensed face, and probing
         the renderer showed Arial Narrow genuinely resolves here (245px vs Arial's
         299px on the same probe), so it is used with Arial as the fallback: on a
         host without it the run simply sets wider in Arial and still fits, because
         the size below is a ratio of the wordmark rather than a fixed px. */
      [data-endfield-loader-tag]::before {
        content: 'OVER THE FRONTIER / INTO THE FRONT';
        display: block;
        margin-top: 1.05em;
        color: #f5f5f0;
        font-family: "Arial Narrow", Arial, sans-serif;
        font-size: max(10px, 0.34em);
        font-weight: 500;
        letter-spacing: 0.06em;
        white-space: nowrap;
      }
      [data-endfield-loader-tag] {
        display: block;
        font-size: var(--edge-word);
      }
      /* Narrow windows: pull the block toward the right edge so the measured ratios
         survive instead of the text clipping. Only the margin changes — --edge-word
         already scales itself off the smaller viewport axis, so the wordmark needs
         no per-breakpoint override. */
      @media (max-width: 1100px) {
        [data-endfield-loader] { --edge-gap: max(48px, 9%); }
      }
      @media (max-width: 760px) {
        [data-endfield-loader] { --edge-gap: max(28px, 5%); }
      }
      /* Reduced motion is handled in finish(), which skips the sweep/fade entirely
         and removes the plate outright; nothing here needs to disable a transition,
         since the plate no longer declares one. */
      /* Settings page root (the settings.section slot's own wrapper div, the one
         element of that panel this theme gets to name). Declaring the theme face
         here means every row, hint and button inside it inherits it BY
         CONSTRUCTION, without touching the app's root font token. The class is
         stable and additive, so it is safe to target. It also carries no colours:
         the panel keeps taking its ink and surfaces from app tokens, which is
         what keeps it readable on both schemes and with the theme switched off
         (see test/settings-off.test.js). */
      .endfield-settings {
        font-family: var(--edge-font);
      }
      /* Settings page group headers (rendered by the settings.section slot).
         The label is accent ink that stays AA on both surfaces: light mode uses
         the darkened accent stops (--edge-status-light: #6b5d00 / #006a6a),
         dark mode the bright ones (--edge-status-dark: #fff500 / #14d0d0) — the
         same measured pairs the turn-status shimmer uses. The palette class
         flips both variables, so the header follows the palette for free. */
      .endfield-settings-group-title {
        color: var(--edge-status-light);
      }
      body[data-ds-dark-theme] .endfield-settings-group-title {
        color: var(--edge-status-dark);
      }
      /* ---------- Settings page: 二级折叠子节 ----------
         折叠头是全宽 button：文字颜色继承面板自身（主题关闭时仍是 app 的
         ink，可读性由 app 令牌保证），只有悬停/聚焦态借用组头同款的
         palette 配色对 —— 静止的目录保持中性，交互时的反馈才着色。
         类名避开主题 hover 反转规则的语义子串（item/row/card/tab…），
         那条 !important 规则碰不到这个控件。
         body 以 [hidden] 收起而非条件渲染：行不离开 DOM，display:none
         是显式兜底，防止宿主或 UA 样式表把 hidden 覆盖回去。 */
      .endfield-settings-sub-toggle:hover {
        color: var(--edge-status-light);
      }
      body[data-ds-dark-theme] .endfield-settings-sub-toggle:hover {
        color: var(--edge-status-dark);
      }
      .endfield-settings-sub-toggle:focus-visible {
        outline: 1px solid currentColor;
        outline-offset: 2px;
      }
      .endfield-settings-sub-body[hidden] {
        display: none;
      }
      /* ================= 雷霆大字 (娱乐模式) =================
         The task-boundary announcement. Fixed, centred, above the shell overlay
         layer and the app's own dialogs but BELOW the boot plate (2147483000), so
         a boot animation still wins the screen it owns.

         WHITE, EXPLICITLY. The request asks for white text, and white is the one
         thing this theme's own tokens cannot promise: --dsw-alias-label-primary is
         INK (#101110) in light mode, so inheriting it would print the word in near
         black on cream. The glyph colour is therefore a literal #fff in both
         schemes, and legibility over unknown page content is bought by the plate's
         own scrim plus a dark text shadow rather than by the page background.

         THE SCRIM ALPHA IS MEASURED, NOT PICKED BY EYE — and the first value was
         WRONG. Shipping 0.28 looked fine in dark mode (18.92:1) and was almost
         invisible in light: white on ink-over-cream measured 2.29:1 on bg-base and
         2.11:1 on bg-layer-1, i.e. the same "on cream, #fff500 is not a colour
         choice, it is an erasure" failure this theme already documents for the
         watermark and the turn-status label — except here it was pure white. Caught
         by rendering the plate and measuring the pixels (test/tools/thunder-shot.js), not
         by reading the CSS.

         Measured white-vs-scrimmed-surface, ink #101110 over each light surface:
             alpha   bg-base #e8e8e2   bg-layer-1 #f2f2ec   dark #101110
             0.28         2.29:1            2.11:1            18.92:1
             0.40         3.13:1            2.90:1            18.92:1
             0.50         4.17:1            3.89:1            18.92:1
             0.55         4.85:1            4.55:1            18.92:1
         0.55 is the first step where BOTH light surfaces clear 4.5:1 — the AA bar
         for ordinary body text, which is deliberate headroom for a word whose own
         bar is only the 3:1 large-text floor. Dark mode is unaffected either way
         (ink over near-black is the same colour), so the light surfaces are what
         set this number.

         pointer-events:none on both layers keeps every click, selection and scroll
         underneath working while the word is up — the plate is a caption, not a
         modal. Click-to-dismiss does NOT change that: the listener lives on the
         DOCUMENT in the capture phase (see showThunder), so a press both clears the
         word and reaches whatever the user aimed at. Giving this layer
         'pointer-events: auto' to catch the click itself would turn it into a
         full-screen click-eater for 3 seconds — verified by injecting exactly that
         and watching test/thunder-dismiss.test.js fail on hit-testing. */
      [data-endfield-thunder] {
        position: fixed;
        inset: 0;
        z-index: 2147482000;
        display: flex;
        /* Column, not row: the optional 底部字母行 sits UNDER the word. With a
           single child the two directions lay out identically, so the plate that
           shipped before the footer existed is unchanged. */
        flex-direction: column;
        gap: clamp(4px, 1.2vh, 14px);
        align-items: center;
        justify-content: center;
        pointer-events: none;
        background: rgba(16, 17, 16, 0.55);
        animation: endfield-thunder-plate 3000ms linear 1 both;
      }
      [data-endfield-thunder-word] {
        /* 大字: heavy, oversized, and scaled off the viewport so it stays a
           screen-filling statement at any window size rather than a fixed 48px that
           looks large on a phone and small on a 4K panel. Same clamp discipline as
           --edge-word on the boot plate. */
        font-family: "Arial Black", Arial, "PingFang SC", "Microsoft YaHei", sans-serif;
        font-size: clamp(44px, 13vw, 176px);
        font-weight: 900;
        line-height: 1;
        letter-spacing: 0.12em;
        /* The trailing letter-spacing would otherwise push the word off-centre. */
        text-indent: 0.12em;
        color: #fff;
        white-space: nowrap;
        text-align: center;
        /* Ink halo: what makes white type survive on cream paper, where a pure
           white glyph would otherwise have almost no edge. */
        text-shadow:
          0 0 2px rgba(16, 17, 16, 0.55),
          0 4px 18px rgba(16, 17, 16, 0.65),
          0 0 46px rgba(var(--edge-accent-rgb), 0.45);
        animation: endfield-thunder-word 3000ms cubic-bezier(0.16, 1, 0.3, 1) 1 both;
      }
      /* 底部字母行：跟着本张板走的装饰落款（文本由 31-thunder.js 的
         thunderFooter() 从大字派生），不是可编辑的一行字。A separate node with
         its own scale and its own fade: inheriting the word's
         clamp(44px, 13vw, 176px) would make a second screen-filling line instead of
         a caption.
         字体只有 Regular，所以这里必须自己压掉继承来的 700——合成加粗会把几何
         字形撑变形；字号也要单独一档，方块字身在 11px 下会糊成一条毛边；字距
         收窄到 0.16em，宽字距是按拉丁字母的窄字身定的，套到方块字形上会散架。
         字号上限比 SARKAZ 时代低一档：落款现在可能是 MISSION COMPLETE 这样的长串，
         16 个字形位乘以行高要在 320px 宽的屏幕上仍放得下 —— 见下面的 nowrap。 */
      [data-endfield-thunder-footer] {
        font-family: "Endfield Sarkaz", ui-monospace, "Cascadia Mono", "Consolas", "Courier New", monospace;
        font-weight: 400;
        font-size: clamp(14px, 2.4vw, 36px);
        line-height: 1.2;
        letter-spacing: 0.16em;
        text-indent: 0.16em;
        text-transform: uppercase;
        color: rgba(255, 255, 255, 0.9);
        /* nowrap, not pre-wrap: the caption may contain a space (MISSION START),
           and breaking there would turn it into two ragged lines. The font size
           above is chosen so the longest built-in caption still fits 88vw. */
        white-space: nowrap;
        max-width: 88vw;
        text-align: center;
        text-shadow:
          0 0 2px rgba(16, 17, 16, 0.55),
          0 2px 12px rgba(16, 17, 16, 0.6);
        /* 底板的 gap 是按拉丁字母定的：换成方块字形后行高更实，同样的缝看起来像
           贴在大字下沿上。补一段，视觉间隔才和大字相称。 */
        margin-top: clamp(4px, 1.4vh, 16px);
        animation: endfield-thunder-footer 3000ms ease-out 1 both;
      }
      /* Fade only: the plate already carries the slam, and a second overshoot
         two sizes smaller reads as a glitch rather than as emphasis. */
      @keyframes endfield-thunder-footer {
        0%   { opacity: 0; transform: translateY(-0.3em); }
        8%   { opacity: 1; transform: none; }
        80%  { opacity: 1; transform: none; }
        100% { opacity: 0; transform: none; }
      }
      /* The slam: overshoot in, hold, then fade. Keyframe percentages are the 3s
         hold expressed as one timeline, so a single animation covers entry, hold and
         exit and nothing has to be re-timed in JS. */
      @keyframes endfield-thunder-word {
        0%   { opacity: 0; transform: scale(2.4); }
        7%   { opacity: 1; transform: scale(0.94); }
        12%  { transform: scale(1); }
        80%  { opacity: 1; transform: scale(1); }
        100% { opacity: 0; transform: scale(1.06); }
      }
      @keyframes endfield-thunder-plate {
        0%   { opacity: 0; }
        5%   { opacity: 1; }
        80%  { opacity: 1; }
        100% { opacity: 0; }
      }
      /* The STATIC path: the word appears at full size and opacity, holds its 3s,
         then the JS timer removes it. Two independent reasons reach this attribute
         (see showThunder): the 动画 sub-switch being off — which is the DEFAULT — and
         the OS asking for reduced motion. Driving it from an attribute rather than a
         media query alone is what makes the default state testable in a browser that
         cannot toggle the OS preference from script.

         'opacity: 1' is load-bearing, not redundant: the animated rules start at
         'opacity: 0' and rely on the keyframes to bring the word in, so cancelling
         only 'animation' would leave a permanently invisible plate. */
      [data-endfield-thunder][data-endfield-thunder-still],
      [data-endfield-thunder][data-endfield-thunder-still] [data-endfield-thunder-word],
      [data-endfield-thunder][data-endfield-thunder-still] [data-endfield-thunder-footer] {
        animation: none;
        opacity: 1;
        transform: none;
      }
      /* Belt-and-braces for reduced motion: the attribute above already covers it,
         but this keeps the guarantee in CSS even if a future edit reaches the DOM
         without going through showThunder(). */
      @media (prefers-reduced-motion: reduce) {
        [data-endfield-thunder],
        [data-endfield-thunder] [data-endfield-thunder-word],
        [data-endfield-thunder] [data-endfield-thunder-footer] {
          animation: none;
          opacity: 1;
          transform: none;
        }
      }

      /* ---------- 顶部余额胶囊 ----------
         The reference HUD plate: a near-black stadium/pill — BOTH ends fully
         rounded (radius = half the height), independent of the theme's
         直角/圆角 setting because the reference capsule itself is always a
         pill. Sits at the TOP CENTER of the frame, below the window chrome,
         over the header — which is why it is pointer-events:none (a caption,
         not a control: the same discipline as the thunder plate above) and
         why its z-index stops short of the app's own modals.

         Layout is traced 1:1 off the reference capsule: a white three-layer
         square mark (a fabricated glyph would be tofu on machines without that
         face), the ¥ money big and white, the countdown run small and grey —
         「低谷时段剩余42:08:13」, with the 高峰/低谷 label INSIDE that grey run
         so the countdown's subject travels with it — then 「低谷已过33%」 pushed
         to the right end by the auto margin, and a round dial closing the pill.

         The dial is the one piece that carries a value: a dark disc (a shade
         deeper than the pill, so it reads as inset), an accent ring swept
         clockwise from 12 o'clock for the elapsed share of the window, and an
         accent clock face whose needle points at ~1 o'clock. The ring is a
         conic-gradient masked down to a 4px band, so a tick writes ONE custom
         property (--endfield-balance-sweep) and never touches a node. */
      /* ---------- 顶部余额胶囊 stadium ----------
         The pill's silhouette is DRAWN, not rounded: two radial-gradient discs
         (one per end, radius = half the height, held in --endfield-balance-cap)
         plus a linear-gradient band spanning between their centres. Why: the
         999px border-radius route proved unreliable on a real user's renderer
         twice over — first the 14px -> 999px write-back was lost, then a
         settled screenshot showed squircle ends (~14px caps on a 32px pill)
         while the dial's GRADIENT ring in the same frame rendered a perfect
         circle. Gradients are the one shape primitive that has never failed
          here, so roundness now rides the same mechanism as the ring. The box's
          own border-radius is pinned to 0 (inline, priority): any radius would
          clip these gradients by the rounded box and re-expose the very
          squircle this route exists to survive. @property registers the cap
          radius as a real length so the collapse tweens it on the SAME 420ms
          curve as height — cap(t) = height(t)/2 every frame, so the drawn
          stadium matches the morphing box at every instant. The 0.5px feather
          on each disc edge is anti-aliasing against the hard rectangle seam. */
      @property --endfield-balance-cap {
        syntax: '<length>';
        inherits: false;
        initial-value: 16px;
      }
      [data-endfield-balance] {
        --endfield-balance-cap: 16px;
        position: fixed;
        top: 6px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 900;
        box-sizing: border-box;
        display: flex;
        align-items: center;
        gap: 6px;
        /* The reference pill is a 448x48 stadium; rebuilt at 32px tall with the
           same 9.3:1 proportion it reads as a slim chip next to the header tabs
           instead of a slab across them. The min-width holds the wide gap
           between the countdown and the elapsed read, and the min() keeps a
           narrow window from being overrun: min-width beats max-width in CSS,
           so a bare 300px would win even against calc(100vw - 16px). */
        min-width: min(300px, calc(100vw - 16px));
        max-width: calc(100vw - 16px);
        height: 32px;
        padding: 0 1px 0 14px;
        /* ZERO on purpose: the background is always clipped by the border
           radius, and the host's root corner-shape: superellipse(1.5) drew
           that clip as a squircle — measured: a settled 32px pill with ~14px
           caps. With no radius to clip by, the gradient layers below ARE the
           silhouette — see the section comment. */
        border-radius: 0;
        /* Covers every circle INSIDE the pill (badge, ring, clock, brand
           mark): they inherit the host's superellipse(1.5) like everything
           else, and a 999px radius only draws a true disc when the shape is
           round. The pill itself needs no shape — its radius is zero.
           !important like every other pin in this sheet: the host re-applies
           its superellipse on its own selectors, and an unqualified round
           loses to it (that is how the dial came out squircle-shaped). */
        corner-shape: round !important;
        /* The silhouette is DRAWN (see the section comment): two discs at the
           ends + a band between their centres. A plain colour would be clipped
           by the host's superellipse corner shape; this way the outline IS the
           gradient, correct wherever gradients paint. The transparent stops
           repeat the fill colour at alpha 0 — plain 'transparent' would fringe
           grey through the 0.5px feather. */
        background:
          radial-gradient(circle at var(--endfield-balance-cap) 50%,
            #312f30 calc(var(--endfield-balance-cap) - 0.5px),
            rgba(49, 47, 48, 0) var(--endfield-balance-cap)),
          radial-gradient(circle at calc(100% - var(--endfield-balance-cap)) 50%,
            #312f30 calc(var(--endfield-balance-cap) - 0.5px),
            rgba(49, 47, 48, 0) var(--endfield-balance-cap)),
          linear-gradient(#312f30, #312f30) var(--endfield-balance-cap) 0 / calc(100% - 2 * var(--endfield-balance-cap)) 100% no-repeat;
        color: #f1f1ec;
        font-family: var(--edge-font);
        font-size: 13px;
        font-weight: 600;
        line-height: 1;
        letter-spacing: 0.01em;
        pointer-events: none;
        user-select: none;
        white-space: nowrap;
        /* Boot pose -> balance row. The box moves (height, width floor,
           padding), the drawn caps move with it (--endfield-balance-cap is a
           registered <length>, so it interpolates on the SAME 420ms curve as
           height — cap(t) = height(t)/2 every frame), and the two contents
           cross-fade in place, so the collapse reads as ONE object changing
           shape instead of two layouts swapping. No border-radius entry: the
           radius is 999px for the pill's whole life and the engine clamps it
           to half the CURRENT height every frame, where it works. */
        transition:
          height 420ms cubic-bezier(0.22, 0.72, 0.2, 1),
          min-width 420ms cubic-bezier(0.22, 0.72, 0.2, 1),
          padding 420ms cubic-bezier(0.22, 0.72, 0.2, 1),
          --endfield-balance-cap 420ms cubic-bezier(0.22, 0.72, 0.2, 1),
          opacity 180ms ease,
          transform 240ms cubic-bezier(0.22, 0.72, 0.2, 1);
      }
      /* Boot pose: the brand panel from the reference — 448x72 — held while the
         first account answer is still in flight. JS drops the attribute once the
         balance lands (or the cap expires) and the pill animates down into its
          row. The pose grows the drawn caps with the box (--endfield-balance-cap
          16px -> 36px on the same 420ms curve as height), so the silhouette is
          a stadium at every instant without ever asking border-radius for it. */
      [data-endfield-balance][data-endfield-balance-boot] {
        --endfield-balance-cap: 36px;
        height: 72px;
        min-width: min(448px, calc(100vw - 16px));
        padding: 0 22px;
      }
      /* The rows keep their layout under the brand block (opacity only), so the
         collapse never reflows twice.
         The FADE is declared on a rule that survives the pose, and only the
         held-down 'opacity: 0' lives under the boot attribute. A transition runs
         only if the property is still declared on the element AFTER the change:
         declaring both halves inside the boot-attribute selector meant removing
         the attribute deleted the transition along with the 'opacity: 0', so on
         the very frame the collapse started the balance row snapped to full
         opacity while the brand was still mid-fade — two reads overprinted for
         a fifth of a second, and the pose read as a glitch instead of a morph
         (measured: row opacity 0 -> 1 in one sample while height was still
         72px). The short delay is what makes it a cross-fade: the brand (220ms)
         is most of the way out before the numbers (170ms) are a third of the way
         in, and both are done well inside the 420ms the box takes to shrink, so
         the whole collapse ends as one gesture. */
      [data-endfield-balance] > :not([data-endfield-balance-brand]) {
        transition: opacity 170ms linear 90ms;
      }
      [data-endfield-balance][data-endfield-balance-boot] > :not([data-endfield-balance-brand]) {
        opacity: 0;
      }
      [data-endfield-balance-brand] {
        position: absolute;
        left: 0;
        right: 0;
        top: 0;
        bottom: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        /* Measured off the reference: the mark and the copy sit 30px apart, and
           the lockup as a whole rides 28px left of centre (hence the padding on
           the right, which leaves centring — and its narrow-window behaviour —
           intact). */
        gap: 30px;
        padding-right: 56px;
        opacity: 0;
        transition: opacity 220ms linear;
        pointer-events: none;
      }
      [data-endfield-balance][data-endfield-balance-boot] [data-endfield-balance-brand] {
        opacity: 1;
      }
      /* Same concentric-square mark as the capsule icon, but on a disc — the
         brand pose shows the round lockup, the collapsed row the square one. */
      [data-endfield-balance-brand-mark] {
        position: relative;
        flex: none;
        width: 24px;
        height: 24px;
        border-radius: 999px;
        background: #f1f1ec;
      }
      [data-endfield-balance-brand-mark]::before {
        content: '';
        position: absolute;
        inset: 5px;
        border-radius: 2px;
        background: #312f30;
      }
      [data-endfield-balance-brand-mark]::after {
        content: '';
        position: absolute;
        inset: 9px;
        border-radius: 1px;
        background: #f1f1ec;
      }
      [data-endfield-balance-brand-copy] {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
      }
      /* Tracked-out uppercase is how this theme draws a technical label (the
         loader kicker does the same), so the brand line stays in --edge-font
         rather than importing a second family for one row. */
      [data-endfield-balance-brand-kicker] {
        font-size: 9px;
        font-weight: 500;
        letter-spacing: 0.02em;
        color: #8d8c88;
        white-space: nowrap;
      }
      [data-endfield-balance-brand-title] {
        font-size: 22px;
        font-weight: 700;
        letter-spacing: 0.01em;
        color: #f1f1ec;
        white-space: nowrap;
      }
      /* Three concentric squares, measured off the reference at 16x: a 14px
         white rounded square, a 6px dark core punched into it, and a 3px white
         pip at the centre — all pseudo-elements, no glyph and no image. */
      /* The reference's square mark, sized so its three layers survive 1x:
         2px ink ring between a 12px paper frame and a 4px paper core. At 10px
         the core was 3px and the ring 1.5px, which rasterised into a smudge
         with a single white pixel in it (the same failure mode as the typed ◎
         on the confirm capsules). */
      [data-endfield-balance] [data-endfield-balance-icon] {
        position: relative;
        flex: none;
        width: 12px;
        height: 12px;
        margin-right: 4px;
        border-radius: 3px;
        corner-shape: round !important;
        background: #f1f1ec;
      }
      [data-endfield-balance] [data-endfield-balance-icon]::before {
        content: '';
        position: absolute;
        inset: 2px;
        border-radius: 2px;
        corner-shape: round !important;
        background: #312f30;
      }
      [data-endfield-balance] [data-endfield-balance-icon]::after {
        content: '';
        position: absolute;
        inset: 4px;
        border-radius: 1px;
        corner-shape: round !important;
        background: #f1f1ec;
      }
      /* ¥ + integer + fraction are one unbroken run: the reference has no gap
         between the sign and the digits, so the group owns the baseline. */
      [data-endfield-balance] [data-endfield-balance-money] {
        display: inline-flex;
        align-items: baseline;
        flex: none;
      }
      [data-endfield-balance] [data-endfield-balance-currency],
      [data-endfield-balance] [data-endfield-balance-int] {
        font-size: 14px;
        font-weight: 700;
        color: #f1f1ec;
        /* Tabular figures on the element itself — never a global font/font-family
           declaration (see docs/engineering-notes.md: the :root font incident). */
        font-variant-numeric: tabular-nums;
        font-feature-settings: 'tnum' 1, 'ss01' 1;
      }
      [data-endfield-balance] [data-endfield-balance-frac] {
        font-size: 9px;
        font-weight: 600;
        color: #a2a1a2;
        font-variant-numeric: tabular-nums;
      }
      /* ---------- 渠道额度 group (dsh-codearts-auth) ----------
         The wallet and the channel read occupy the same visual slot, so they
         are two exclusive states of one pill, switched by the
         data-endfield-credit-mode attribute: 'wallet' (default — DeepSeek
         numbers) hides the channel group, 'credits' hides the wallet group.
         Attribute-driven, not class-driven, so no per-poll class churn and
         the markup owns both halves up front. The pricing window and the
         elapsed-pct read are wallet-only for the same reason the money group
         is: peak/off-peak is a DeepSeek API concept, and in credits mode the
         right-hand slot shows the channel's consumption share instead. */
      [data-endfield-balance] [data-endfield-credit-money] {
        display: none;
        align-items: baseline;
        flex: none;
      }
      [data-endfield-balance] [data-endfield-credit-pct] {
        display: none;
        margin-left: auto;
        font-size: 13px;
        font-weight: 700;
        color: #f1f1ec;
        font-variant-numeric: tabular-nums;
      }
      [data-endfield-balance][data-endfield-credit-mode='credits'] [data-endfield-balance-money],
      [data-endfield-balance][data-endfield-credit-mode='credits'] [data-endfield-balance-window],
      [data-endfield-balance][data-endfield-credit-mode='credits'] [data-endfield-balance-pct] {
        display: none;
      }
      [data-endfield-balance][data-endfield-credit-mode='credits'] [data-endfield-credit-money] {
        display: inline-flex;
      }
      [data-endfield-balance][data-endfield-credit-mode='credits'] [data-endfield-credit-pct] {
        display: inline;
      }
      [data-endfield-balance] [data-endfield-credit-channel] {
        margin-right: 5px;
        font-size: 9px;
        font-weight: 600;
        letter-spacing: 0.02em;
        color: #8d8c88;
        white-space: nowrap;
      }
      [data-endfield-balance] [data-endfield-credit-int] {
        font-size: 14px;
        font-weight: 700;
        color: #f1f1ec;
        font-variant-numeric: tabular-nums;
        font-feature-settings: 'tnum' 1, 'ss01' 1;
      }
      [data-endfield-balance] [data-endfield-credit-unit] {
        margin-left: 3px;
        font-size: 9px;
        font-weight: 600;
        color: #a2a1a2;
      }
      /* 低谷时段剩余hh:mm:ss — one grey caption, not three tokens. */
      [data-endfield-balance] [data-endfield-balance-window] {
        font-size: 9px;
        font-weight: 500;
        color: #a2a1a2;
      }
      [data-endfield-balance] [data-endfield-balance-phase] {
        color: inherit;
      }
      /* Off-peak is the cheap window; a peak label is the one thing the user
         should be able to catch out of the corner of an eye, so it turns
         accent. */
      [data-endfield-balance] [data-endfield-balance-phase][data-endfield-balance-phase-peak='1'] {
        color: var(--edge-accent);
      }
      [data-endfield-balance] [data-endfield-balance-remain] {
        font-variant-numeric: tabular-nums;
      }
      /* The elapsed read: money-sized and white, held at the right end by the
         auto margin that swallows the pill's free space. */
      [data-endfield-balance] [data-endfield-balance-pct] {
        margin-left: auto;
        font-size: 13px;
        font-weight: 700;
        color: #f1f1ec;
        font-variant-numeric: tabular-nums;
      }
      /* Measured gap from the reference: the elapsed read stops 14px short of the
         dial, which the pill's own gap alone does not cover. */
      [data-endfield-balance] [data-endfield-balance-badge] {
        position: relative;
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        margin-left: 3px;
        width: 27px;
        height: 27px;
        border-radius: 999px;
        corner-shape: round !important;
        background: #262425;
      }
      /* Progress ring: the accent segment covers the elapsed share starting at
         12 o'clock; the mask keeps only the outer 4px band. */
      [data-endfield-balance] [data-endfield-balance-ring] {
        position: absolute;
        inset: 1.5px;
        border-radius: 999px;
        corner-shape: round !important;
        background: conic-gradient(
          from 0deg,
          var(--edge-accent) 0deg var(--endfield-balance-sweep, 0deg),
          rgba(255, 255, 255, 0.14) var(--endfield-balance-sweep, 0deg) 360deg
        );
        -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px));
        mask: radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px));
      }
      [data-endfield-balance] [data-endfield-balance-clock] {
        position: relative;
        width: 14px;
        height: 14px;
        border-radius: 999px;
        corner-shape: round !important;
        background: var(--edge-accent);
      }
      /* The needle: hangs from the face's centre up to ~1 o'clock, in the
         disc's own dark so it reads as a hole cut in the accent. */
      [data-endfield-balance] [data-endfield-balance-clock]::after {
        content: '';
        position: absolute;
        left: 50%;
        top: 50%;
        width: 2px;
        height: 5px;
        margin: -5px 0 0 -1px;
        border-radius: 1px;
        background: #262425;
        transform: rotate(25deg);
        transform-origin: 50% 100%;
      }
      /* Phones: drop the 「时段剩余hh:mm:ss」 tail first and keep the
         高峰/低谷 label. A seconds-precision countdown is the read nobody
         glances at on a one-hand viewport, and it is also the WIDEST token
         run in the pill — at phone widths (390–480px) it alone would push
         the capsule past the header tabs it floats over. The breakpoint is
         the conventional phone ceiling, comfortably above the pill's 300px
         natural width, so desktop and tablet layouts are untouched.
         The width floor goes with the tail it was sized for: 300px exists to
         hold the gap between the countdown and the elapsed share, so leaving
         it in place would only stretch the pill back out with whitespace
         (margin-left: auto on the elapsed read swallows every spare pixel).
         Zero lets the box shrink-to-fit its remaining reads, and the fixed
         6px gap owns the spacing. The boot pose keeps its own wider floor:
         that rule carries the -boot attribute and outranks this one, so the
         opening panel still morphs. */
      @media (max-width: 480px) {
        [data-endfield-balance] {
          min-width: 0;
        }
        [data-endfield-balance] [data-endfield-balance-remain-run] {
          display: none;
        }
      }
      /* Narrow windows: the countdown is the least load-bearing read of the
         three, so it is the one that yields before a nowrap overflow can push
         the dial and the elapsed share off the right edge. The breakpoint sits
         just under the pill's natural 300px + 16px slack, so the reference
         layout is untouched at every width it actually fits in. */
      @media (max-width: 316px) {
        [data-endfield-balance] [data-endfield-balance-window] {
          display: none;
        }
      }
      /* ---------- 防遮挡：停靠位变体与自动隐藏 ----------
         停靠位由胶囊上的 data-endfield-balance-position 属性选择（center 是
         基规则本身，不需要属性）：靠左贴着左栏外缘留 8px，靠右对称。位置
         变体只动定位三件套，轮廓（渐变端盘 + stadium）与内部排版不动，所以
         任何停靠位下胶囊都保持同一形状。 */
      [data-endfield-balance][data-endfield-balance-position='left'] {
        top: 6px;
        left: 8px;
        transform: none;
      }
      [data-endfield-balance][data-endfield-balance-position='right'] {
        top: 6px;
        left: auto;
        right: 8px;
        transform: none;
      }
      /* 自动隐藏（侧边栏展开 / 指针靠近）写成单属性渐隐：JS 只切换
         data-endfield-balance-shade，视觉在 CSS 里完成。透明之外再向上收
         6px 并关掉 hit-test 的余地（pointer-events 本来就是 none），过渡走
         基规则已声明的 opacity/transform 通道，遮挡消失后原路淡回。boot
         姿态期间被遮挡时同样收起——开场动画是装饰，遮挡是事实。 */
      [data-endfield-balance][data-endfield-balance-shade] {
        opacity: 0;
        transform: translateX(-50%) translateY(-6px);
      }
      [data-endfield-balance][data-endfield-balance-shade][data-endfield-balance-position] {
        transform: translateY(-6px);
      }

      /* ---------- Ink fills need an inverted foreground in light mode ----------
         --dsw-alias-state-business-primary is ink in the light palette (see the
         neutralize block above), and consumers paint it as a FILL while their
         glyph stays on --dsw-alias-label-primary — which is ink too. Fill and
         glyph then resolve to #101110 and the control reads as a solid black
         rectangle: the host's active settings tab lost its own label, and
         third-party switches lost their knob.

         Fixing it here rather than by repainting the token keeps the light
         palette's ink/paper language: the fill stays ink, only the glyph moves
         to the host's pure white. Not --dsw-alias-label-primary-inverted: this
         sheet already repaints that role to ink in both palettes (see the warm
         label block), so the knob would stay invisible.

         Both selectors are structural rather than hash-named: the tab hook is
         the ARIA contract, and the switch hook matches the semantic suffix
         every switch carries — dsh-better-display's pinned class and the
         host's own CSS-module switches alike end in _switch, and the
         [data-on] guard keeps the rule to the checked state, so an unchecked
         knob keeps its ink fill. The hash form this replaces (the shape PR #37
         first shipped) is exactly what selector-guard's part 1 fails on: the
         suffix survives any rehash, the pinned class does not.

         The tab hook is scoped to dialogs on purpose: the app's top-level nav
         is role=tab too, but it sits on paper with an ink underline, so its
         selected label must stay ink. */
      body:not([data-ds-dark-theme]) [role='dialog'] [role='tab'][aria-selected='true'] {
        color: var(--dsw-static-neutral-bluish-00) !important;
      }
      body:not([data-ds-dark-theme]) [class$='_switch'][data-on]::after {
        background: var(--dsw-static-neutral-bluish-00) !important;
      }
    `)
      syncRadiusMode()
      syncGlass()
      syncPaletteClass()
    }
    const unmount = () => {
      if (!mounted) return
      mounted = false
      disposeToken()
      disposeStyles()
      disposeToken = () => {}
      disposeStyles = () => {}
      // Guarded like every other body touch: an unload race must not throw here.
      if (typeof document !== 'undefined' && document.body !== null) {
        document.body.classList.remove('theme-endfield-round')
        /* The palette classes must go with the stylesheet that gives them
           meaning: left behind they would be classes nothing defines, and they
           would make activePalette() report a palette the page is no longer
           using. Driven off the same map the sync uses, so a palette added
           later cannot be forgotten here. The stored preference is untouched,
           so re-enabling restores it. */
        for (const cls of Object.values(PALETTE_CLASSES)) document.body.classList.remove(cls)
        document.body.removeAttribute?.('data-endfield-glass')
      }
      // The plate is styled by the theme stylesheet just torn down — an orphaned
      // plate would sit there as an unstyled black-less div, so drop it too.
      destroyLoader()
      // Same reasoning for the contour sheet: its positioning and the background
      // transparency rules it depends on both live in that stylesheet, so leaving
      // it mounted would drop two raw canvases into the app's layout flow.
      contourTeardown()
      /* The output-scroll animator holds a transform on the transcript column. The
         theme does not style that column, so an orphaned offset would survive as a
         permanently shifted transcript — the one thing here that must be released
         even though it is invisible to the stylesheet. */
      destroyScrollAnim()
      /* The announcement plate is styled entirely by that stylesheet too, so an
         in-flight word would become an unstyled, un-positioned block of text in the
         document flow. Stop watching as well: with the theme off there is nothing to
         announce into. */
      thunderStopWatch()
      destroyThunder()
      /* The watermark must go with the stylesheet too, and it cannot wait for
         syncWatermarkVisibility(): with the sheet torn down its
         `opacity: var(--edge-wm-alpha)` computes invalid and falls back to 1,
         so an orphaned mark sits on the page as a fully opaque 9.5vw ENDFIELD.
         This path also runs when the switch is turned off from ANOTHER window
         (reconcileFromPrefs -> unmount), where nothing else removes the node —
         the local toggle path only looked covered because toggleTheme happened
         to call syncWatermarkVisibility() itself. */
      if (watermarkRaf !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(watermarkRaf)
      watermarkRaf = null
      if (watermarkEl !== null && watermarkEl.parentNode) watermarkEl.parentNode.removeChild(watermarkEl)
      watermarkEl = null
      watermarkHost = null
      // The attention poll belongs to the themed, audio-enabled page; leaving it
      // running would keep reporting confirmations for a theme that is off.
      stopAudioAttentionWatch()
      // Same for the balance capsule: its poll and its node both live inside the
      // themed page, and its styles were just torn down with the sheet above.
      destroyBalanceCapsule()
    }

    if (isEnabled()) {
      mount()
      syncWatermarkVisibility()
      // The contour sheet needs the stylesheet mount() just inserted, and the app
      // frame to exist; syncContour is a no-op until both are true and the
      // watermark's MutationObserver retries it as the app renders.
      syncContour()
      // Output-scroll animation: a no-op until the app renders a conversation
      // scrollport. The same observer retries it as the app mounts one, so opening
      // a session later needs no reload.
      syncScrollAnim()
      // Boot animation: only on a real page load, only when switched on, and only
      // after the stylesheet above exists (mount() inserted it).
      if (isLoaderOn()) runLoader()
      // Task announcements: subscribes only while switched on, and the first value
      // it reads is a baseline, so enabling mid-turn stays silent.
      syncThunder()
      // 需要你回应: starts only while the theme and the audio feature are both on.
      syncAudioAttentionWatch()
      // 顶部余额胶囊: mounts only while its own switch is on, and polls the
      // host-side balance route only while mounted.
      syncBalanceCapsule()
    }

    /* Live preference reconciler. The namespace scope subscription in the store
       block near the top of apply() calls this every time an authoritative
       section change lands (our own committed writes echo back, another window /
       device edits the same profile's settings document
       (<profile>/cordis.patch.yml on 0.1.7, <dshHome>/settings.yaml before it),
       or the host reverts a value). It mirrors the initial mount block above so a
       runtime change re-paints exactly the live surfaces it can: the master switch mounts/unmounts
       the token + stylesheet layers, then radius/palette/watermark/contour/
       thunder re-derive from the new value. The boot loader is deliberately not
       replayed here: it is a once-per-page-load plate, so a mid-session section
       change must not slam a startup animation over a running app. The one thing
       that DOES start it outside apply() is the first authoritative settle
       (onPrefsSettled) — that is the same page-load moment, not a later edit — plus
       the plate's own toggle and 预览 button. Every layer entry point is idempotent
       (mount() and unmount() guard on `mounted`, syncContour is a no-op until the
       frame and stylesheet exist), so repeated echoes are cheap and safe. */
    reconcileFromPrefs = () => {
      const enabledNext = isEnabled()
      const enabledNow = mounted
      if (enabledNext && !enabledNow) mount()
      else if (!enabledNext && enabledNow) unmount()
      if (enabledNext) {
        // These sync helpers read the store on each call, so no snapshot passing.
        syncRadiusMode()
        syncGlass()
        syncPaletteClass()
        syncWatermarkVisibility()
        syncContour()
        syncScrollAnim()
        syncThunder()
        // Same reason: it re-reads both switches and starts or stops the poll.
        syncAudioAttentionWatch()
        // Same reason: it re-reads its switch and mounts or removes the capsule.
        syncBalanceCapsule()
      } else {
        // Switched off mid-session: the watcher must not keep polling a page the
        // theme no longer owns.
        stopAudioAttentionWatch()
        // And the capsule must not keep polling the balance route on an unthemed
        // page — destroyBalanceCapsule also clears its interval.
        destroyBalanceCapsule()
      }
    }

    /* ---------- Settings page copy: zh / en dictionaries ----------
       The panel followed DSH's language setting for nothing before this: every
       label was a hardcoded Chinese literal, so an English UI showed a wholly
       Chinese settings page.

       The texts go through the app's own `locale` service (@deepseek-ai/dsh-client-
       locale) rather than a private language guess: it already owns the user's
       preference, its own durable storage and the re-render channel, and reading
       navigator.language here would drift from the setting the user actually chose.

       zh is the source of truth for the key set (this repo's convention) and en is
       kept complete against it — a key present in one and missing in the other would
       silently fall back to the raw key string in the UI, which is why the test suite
       compares the two key sets rather than trusting review.

       Naming: keys are grouped by row (`theme*`, `palette*`, `thunder*`) so a row's
       copy stays discoverable next to its switch. */
    const ENDFIELD_NS = 'settings.theme-endfield'
    const LOCALE_ZH = {
      nav: '终末地主题设置',
      /* The separator between a row label and its value. It is a DICTIONARY KEY, not
         a literal: Chinese uses the full-width '：' with no trailing space, English
         the ASCII ': '. Hardcoding the full-width form (as the first version did) put
         a Chinese colon into every English row — subtle, but exactly the kind of
         thing that makes a localized page feel machine-translated. */
      sep: '：',
      on: '开启',
      off: '关闭',
      groupTheme: '主题',
      groupBg: '背景',
      groupAnim: '动画',
      groupFun: '娱乐',
      /* 二级折叠子节的标题（组 > 子节 > 行）。子节头是「名称 + 拉丁大写 +
         状态摘要」加一个随展开态翻转的箭头；与组头一样，拉丁行在英文界面下
         与中文名重复时省略。状态摘要复用各行已有的 on/off 文案，不新增词汇。 */
      subContour: '等高线',
      subWatermark: '水印',
      subScrollAnim: '输出滚动动画',
      subLoader: '启动加载动画',
      subThunder: '雷霆大字',
      subBalance: '余额胶囊',
      subAudioSlots: '通知槽位',
      subAudioSound: '音量与音源',
      subAudioMeta: '预留与诊断',
      themeRow: '终末地主题',
      themeOn: '开启主题',
      themeOff: '关闭主题',
      paletteRow: '主题配色',
      paletteValley: '谷地黄',
      paletteWuling: '武陵青',
      paletteEmber: '重燃赤',
      paletteAbyss: '浸蓝',
      paletteFoundation: '基石蓝',
      paletteHintValley: '默认信号黄 #fff500（终末地官网强调色）',
      paletteHintWuling: '青碧色强调 #14d0d0，用于按钮、悬停、选中行与等高线',
      paletteHintEmber: '战役红 #FF3B2E（危机合约取色），压黑底 5.33:1；纸上落一档 #B01F14',
      paletteHintAbyss: '靛蓝强调 #7D6FFF（浸蓝测试作战取色），压黑底 5.04:1；纸上回到原画蓝 #2831CC',
      paletteHintFoundation: '电光蓝 #4B93FF（The Foundation 圣所取色），压黑底 6.23:1；纸上落一档 #1B3FB0，背景大字随之改为 THE FOUNDATION',
      radiusRow: '主题圆角',
      radiusRound: '圆角',
      radiusSquare: '直角',
      radiusToRound: '切换圆角',
      radiusToSquare: '切换直角',
      contourRow: '等高线背景',
      contourOn: '开启背景',
      contourOff: '关闭背景',
      contourHintOn: '当前配色的地形等高线铺满界面底层（置于所有内容之下）；窄窗口自动降低线密度',
      contourHintOff: '默认关闭；开启后在界面底层绘制等高线地形纹理',
      contourTrailRow: '鼠标轨迹',
      contourTrailOn: '开启轨迹',
      contourTrailOff: '关闭轨迹',
      contourTrailHint: '鼠标移动时局部扰动等高线并逐渐恢复；仅动态模式生效，静态或减少动态效果时暂停',
      contourTrailHintWorker: 'Worker/WebGL 渲染暂不支持轨迹，切回 Canvas 渲染后生效',
      contourAnimRow: '动态等高线',
      contourAnimOn: '开启动态',
      contourAnimOff: '切为静态',
      contourAnimHintOn: '等高线缓慢流动变形（可选 24 / 60 / 120 FPS，关闭后为静态图案）',
      contourAnimHintOff: '静态等高线，不做任何逐帧计算',
      contourAnimHintReduced: '系统已开启「减少动态效果」，当前保持静态',
      glassRow: '磨砂玻璃', glassHint: '停靠面板使用局部模糊；输入框使用同色底但不模糊，避免气泡抖动',
      glassOff: '关闭', glassSubtle: '轻度', glassStandard: '标准', glassStrong: '浓厚',
      contourRendererRow: '等高线绘制', contourRendererCanvas: 'Canvas', contourRendererWorker: 'Worker / WebGL',
      contourRendererHint: '实验性后台绘制；不支持时自动回退，适合对照滚动性能',
      contourFpsRow: '动态帧率',
      contourFpsHint: '选择等高线动画的刷新档位',
      contourFpsUnit: 'FPS',
      contourSpeedRow: '动态速度',
      contourSpeedHint: '选择等高线变形速度，不影响刷新率',
      contourSpeedSlow: '慢速',
      contourSpeedNormal: '标准',
      contourSpeedFast: '快速',
      contourScrollPauseRow: '滚动窗口动画暂停',
      contourScrollPauseOn: '开启暂停',
      contourScrollPauseOff: '关闭暂停',
      contourScrollPauseHintOn: '滚动上下文窗口时暂停等高线动画，停止滚动后约 10ms 恢复',
      contourScrollPauseHintOff: '警告：关闭后可能出现滚动卡顿',
      /* 输出滚动动画. The hint has to name the MECHANISM, because the observable
         effect ("smoother scrolling") is easy to mistake for scroll-behavior:smooth
         — which is the one thing this feature must not be, since it would break the
         app's own follow state machine (see 23-scroll-anim.js). */
      scrollAnimRow: '输出滚动动画',
      scrollAnimOn: '开启动画',
      scrollAnimOff: '关闭动画',
      scrollAnimHintOn: '模型输出时把「整段跳一大格」摊成逐帧滑动；不改动应用自己的滚动位置，因此跟随不会中断',
      scrollAnimHintOff: '默认开启；关闭后输出回到原生的一格一格硬滚动',
      scrollAnimHintReduced: '系统已开启「减少动态效果」，当前保持原生滚动',
      scrollAnimLevelRow: '动画强度',
      scrollAnimLevelSoft: '柔和',
      scrollAnimLevelStandard: '标准',
      scrollAnimLevelSnappy: '轻快',
      scrollAnimLevelHint: '越柔和越顺滑，但最新一行离底部越远；越轻快越跟手',
      scrollAnimNeedOn: '请先开启输出滚动动画',
      contourAnimNeedLayer: '请先开启等高线背景',
      watermarkRow: '背景水印',
      watermarkOn: '开启水印',
      watermarkOff: '关闭水印',
      wmPersistRow: '水印保持显示',
      wmPersistOn: '保持显示',
      wmPersistOff: '仅新建页',
      wmPersistHintOn: '在对话等非新建会话页面也显示水印（置于正文之下）',
      wmPersistHintOff: '仅在新建会话页显示水印',
      wmPersistNeedWm: '请先开启背景水印',
      loaderRow: '启动加载动画',
      loaderOn: '开启动画',
      loaderOff: '关闭动画',
      loaderHintOn: '刷新页面时播放 ENDFIELD 启动加载屏（左侧进度轨 + 百分比，跟随当前配色）',
      loaderHintOff: '默认关闭；开启后每次刷新页面播放一次',
      loaderNeed: '请先开启启动加载动画',
      preview: '预览',
      thunderRow: '雷霆大字',
      thunderOn: '开启大字',
      thunderOff: '关闭大字',
      thunderHintOn: '任务开始/结束时，在屏幕中央用白色粗体大字显示「任务开始」/「任务完成」，3 秒后自动隐藏；点击屏幕任意处可立即关闭',
      thunderHintOff: '默认关闭；开启后任务开始/结束时在屏幕中央显示「任务开始」/「任务完成」白色大字，3 秒后自动隐藏，点击任意处可立即关闭',
      thunderNeed: '请先开启雷霆大字',
      thunderAnimRow: '大字入场动画',
      thunderAnimOn: '开启动画',
      thunderAnimOff: '关闭动画',
      thunderAnimHintOn: '大字由大缩小砸入并淡出（关闭后为直接显示，仍保持 3 秒）',
      thunderAnimHintOff: '默认关闭；大字直接出现、3 秒后消失，不做缩放与淡入淡出',
      thunderAnimHintReduced: '系统已开启「减少动态效果」，当前直接显示',
      /* 播报词：默认留空即沿用原样（「任务开始」/「任务完成」），所以升级不会
         改变任何人的界面。底部那行字母是固定装饰，没有对应文案可以填。 */
      thunderTextRow: '播报词',
      thunderTextHint: '两句都可改；留空用默认「任务开始」/「任务完成」，最多 24 字',
      thunderTextStart: '开始',
      thunderTextDone: '完成',
      /* 顶部余额胶囊：数据由宿主路由代理（页面拿不到账户凭证），所以提示里
          说明「余额来自本机服务」而不是承诺实时精确。 */
      balanceRow: '顶部余额胶囊',
      balanceOn: '开启余额胶囊',
      balanceOff: '关闭余额胶囊',
      balanceHintOn: '在页面顶部中间悬浮显示账户余额与峰谷定价时段（每分钟刷新余额，时段倒计时每秒走字；右侧「预览」可重播开场动画）',
      balanceHintOff: '默认关闭；开启后悬浮显示余额与峰谷时段（高峰为工作日 9-12 点、14-18 点；周末、法定节假日全天、以及落在周末的调休上班日都按低谷半价）',
      balanceNeed: '请先开启顶部余额胶囊',
      balancePositionRow: '胶囊位置',
      balancePositionCenter: '顶部居中',
      balancePositionLeft: '靠左',
      balancePositionRight: '靠右',
      balancePositionHint: '切换胶囊的停靠位；靠边停靠可让开侧边栏与顶部内容的交叠区，切换立即生效',
      balanceSidebarHideRow: '侧栏自动隐藏',
      balanceSidebarHideHintOn: '侧边栏展开时胶囊自动淡出让位，收起后恢复显示（默认关闭，可在此开启）',
      balanceSidebarHideHintOff: '侧边栏展开时胶囊保持显示，可能遮挡侧栏顶部内容（默认不隐藏）',
      balanceSidebarHideNeed: '请先开启顶部余额胶囊',
      balanceHoverHideRow: '靠近自动隐藏',
      balanceHoverHideHintOn: '指针移到胶囊附近时自动淡出，移开后恢复（避免挡住下方文字）',
      balanceHoverHideHintOff: '指针靠近时胶囊保持显示',
      balanceHoverHideNeed: '请先开启顶部余额胶囊',
      creditDisplayRow: '渠道额度读数',
      creditDisplayRemaining: '剩余',
      creditDisplayUsed: '已用',
      creditDisplayHintRemaining: '渠道模式右侧百分比显示「剩余xx%」（剩余/总额度），圆环同步走剩余份额；主数字始终为剩余额度。需渠道报出总额度，否则右侧留空。切换后下次取数生效',
      creditDisplayHintUsed: '渠道模式右侧百分比显示「已用xx%」（已用/总额度），圆环同步走已用份额；主数字始终为剩余额度。需渠道报出总额度，否则右侧留空。切换后下次取数生效',
      /* 音频通知：播放发生在宿主进程（lib/audio.js），所以这里的每一行都在
         说明「什么时候响」而不是「怎么响」；试听按钮走宿主真实播放链路。 */
      groupAudio: '音频',
      audioRow: '音频通知',
      audioOn: '开启提示音',
      audioOff: '关闭提示音',
      audioHintOn: '由宿主进程播放，页面最小化或切到别的应用时同样能听到',
      audioHintOff: '默认关闭；开启后按下面的开关出声（也可以只留想要的几个）',
      audioBootRow: '启动加载动画音',
      audioBootOn: '开启',
      audioBootOff: '关闭',
      audioBootHint: '播放 ENDFIELD 加载板时响一次；只认真正的页面加载，点「预览」重播不会响',
      audioStartRow: '任务开始音',
      audioStartOn: '开启',
      audioStartOff: '关闭',
      audioStartHint: '只在你从会话框提交指令后播放（后台唤醒、目标续跑不计）',
      audioDoneRow: '任务结束音',
      audioDoneOn: '开启',
      audioDoneOff: '关闭',
      audioDoneHint: '只在我产出最终结果后播放；中途报错或等待审批时不出声',
      audioVolumeRow: '音量',
      audioVolumeHint: '只缩放提示音本身，不改系统音量',
      audioSlotStart: '开始',
      audioSlotDone: '结束',
      audioSlotBoot: '开机',
      audioSlotAttention: '待回应',
      audioSlotFail: '出错',
      audioSlotQuestion: '提问',
      audioSlotApproval: '审批',
      audioSlotUi: '界面',
      audioAttentionRow: '需要你回应',
      audioTurnFailRow: '出错提示音',
      audioReservedHint: '审批请求、我的提问、计划求批都会响',
      audioReservedNeed: '无事件接线：不需要人工干预的错误保持静音',
      audioSoundDirRow: '自定义音效目录',
      audioSoundDirHint: '把 turn-start.wav / turn-done.wav 放进该目录即可覆盖内置音；留空则查工作区与桌面',
      audioSoundDirDefault: '未设置（用桌面 / 工作区 / 内置音）',
      audioFileRow: '当前音源',
      audioFileBundled: '内置合成音',
      audioFileOwn: '自定义文件',
      audioFileMissing: '未找到文件',
      /* 上传：文件落在插件自己的目录里（不是用户填的目录），所以「恢复内置」
         只删自己写的那一个文件，永远不会碰用户自己的素材。 */
      audioUpload: '上传 wav',
      audioUploadHint: '选一个 16-bit PCM WAV（不超过 2.5 秒），立即替换该槽位的声音',
      audioUploadOk: '已替换该槽位的音效',
      audioUploadFail: '上传失败',
      audioUploadTooBig: '文件超过 8 MB',
      audioUploadUnsupported: '当前浏览器不支持读取本地文件',
      audioRestore: '恢复内置',
      audioRestoreHint: '删除上传的覆盖音，回落到自定义目录 / 工作区 / 桌面 / 内置音',
      audioRestoreOk: '已恢复内置音',
      audioHumanOnlyRow: '开始音仅认会话框',
      audioHumanOnlyOn: '仅会话框',
      audioHumanOnlyOff: '宽松模式',
      audioHumanOnlyHintOn: '只认带提交凭据的用户消息，最不容易误触发',
      audioHumanOnlyHintOff: '任何用户来源消息都算（调试用，后台唤醒可能误响）',
      audioDiagRow: '诊断日志',
      audioDiagOn: '开启',
      audioDiagOff: '关闭',
      audioDiagHint: '在宿主控制台与 /theme-endfield/audio/state 记录每次事件判定',
      audioTest: '试听',
      audioTestPlaying: '播放中…',
      audioTestOk: '已交由宿主播放',
      audioTestFail: '宿主未播放',
      audioTestOff: '请先开启音频通知',
      audioNeedOn: '请先开启音频通知',
      audioRefresh: '刷新状态',
    }
    const LOCALE_EN = {
      nav: 'Endfield Theme',
      sep: ': ',
      /* Capitalised: these are VALUES in a "Label: Value" readout, not sentence
         fragments, and the screenshot showed lowercase reading like a typo there. */
      on: 'On',
      off: 'Off',
      groupTheme: 'THEME',
      groupBg: 'BACKGROUND',
      groupAnim: 'ANIMATION',
      groupFun: 'ENTERTAINMENT',
      subContour: 'CONTOUR',
      subWatermark: 'WORDMARK',
      subScrollAnim: 'SCROLL',
      subLoader: 'BOOT',
      subThunder: 'THUNDER',
      subBalance: 'BALANCE',
      subAudioSlots: 'SLOTS',
      subAudioSound: 'SOUND',
      subAudioMeta: 'RESERVED',
      themeRow: 'Endfield theme',
      themeOn: 'Turn on',
      themeOff: 'Turn off',
      paletteRow: 'Accent palette',
      paletteValley: 'Valley Yellow',
      paletteWuling: 'Wuling Cyan',
      paletteEmber: 'Rekindle Red',
      paletteAbyss: 'Immersed Blue',
      paletteFoundation: 'Foundation Blue',
      paletteHintValley: 'Default signal yellow #fff500 (the Endfield site accent)',
      paletteHintWuling: 'Teal-cyan accent #14d0d0 for buttons, hover, selected rows and contours',
      paletteHintEmber: 'Campaign red #FF3B2E from the Contingency Contract art — 5.33:1 on ink, sinks to #B01F14 on paper',
      paletteHintAbyss: 'Indigo accent #7D6FFF from the Immersed Blue key art — 5.04:1 on ink, returns to the art\'s own #2831CC on paper',
      paletteHintFoundation: 'Reliquary blue #4B93FF from The Foundation key art — 6.23:1 on ink, sinks to #1B3FB0 on paper, and renames the background mark to THE FOUNDATION',
      radiusRow: 'Corners',
      radiusRound: 'Rounded',
      radiusSquare: 'Square',
      radiusToRound: 'Use rounded',
      radiusToSquare: 'Use square',
      contourRow: 'Contour background',
      contourOn: 'Turn on',
      contourOff: 'Turn off',
      contourHintOn: 'Topographic contour lines fill the lowest layer, beneath all content; narrow windows use a sparser line density',
      contourHintOff: 'Off by default; draws a contour terrain texture behind the interface',
      contourTrailRow: 'Mouse trail',
      contourTrailOn: 'Enable trail',
      contourTrailOff: 'Disable trail',
      contourTrailHint: 'Locally deforms contours near the mouse, then fades; pauses in static or reduced-motion mode',
      contourTrailHintWorker: 'Not drawn by the Worker/WebGL renderer; switch back to Canvas to use it',
      contourAnimRow: 'Animated contours',
      contourAnimOn: 'Animate',
      contourAnimOff: 'Make static',
      contourAnimHintOn: 'The field drifts at 24, 60 or 120 FPS (static pattern when off)',
      contourAnimHintOff: 'Static contours, with no per-frame work at all',
      contourAnimHintReduced: 'Your system asks for reduced motion, so it stays static',
      glassRow: 'Frosted glass', glassHint: 'Local blur on the docked panel; the composer keeps an opaque tint without blur so tooltips stay stable',
      glassOff: 'Off', glassSubtle: 'Subtle', glassStandard: 'Standard', glassStrong: 'Strong',
      contourRendererRow: 'Contour renderer', contourRendererCanvas: 'Canvas', contourRendererWorker: 'Worker / WebGL',
      contourRendererHint: 'Experimental background rendering with automatic fallback; compare scrolling on your device',
      contourFpsRow: 'Animation frame rate',
      contourFpsHint: 'Choose the contour animation refresh rate',
      contourFpsUnit: 'FPS',
      contourSpeedRow: 'Animation speed',
      contourSpeedHint: 'Choose contour motion speed without changing refresh rate',
      contourSpeedSlow: 'Slow',
      contourSpeedNormal: 'Normal',
      contourSpeedFast: 'Fast',
      contourScrollPauseRow: 'Pause animation while scrolling',
      contourScrollPauseOn: 'Pause on scroll',
      contourScrollPauseOff: 'Keep animating',
      contourScrollPauseHintOn: 'Pauses contour animation while scrolling and resumes about 10ms after it stops',
      contourScrollPauseHintOff: 'Warning: scrolling may stutter when this is off',
      scrollAnimRow: 'Output scroll animation',
      scrollAnimOn: 'Turn on',
      scrollAnimOff: 'Turn off',
      scrollAnimHintOn: 'Spreads the streaming pin over frames instead of jumping a whole block at once; the app keeps its own scroll position, so following never breaks',
      scrollAnimHintOff: 'On by default; turning it off restores the original step-by-step jumping',
      scrollAnimHintReduced: 'Your system asks for reduced motion, so scrolling stays native',
      scrollAnimLevelRow: 'Animation strength',
      scrollAnimLevelSoft: 'Soft',
      scrollAnimLevelStandard: 'Standard',
      scrollAnimLevelSnappy: 'Snappy',
      scrollAnimLevelHint: 'Softer is smoother but keeps the newest line further from the bottom; snappier follows closer',
      scrollAnimNeedOn: 'Turn on the output scroll animation first',
      contourAnimNeedLayer: 'Turn on the contour background first',
      watermarkRow: 'Background wordmark',
      watermarkOn: 'Turn on',
      watermarkOff: 'Turn off',
      wmPersistRow: 'Keep wordmark visible',
      wmPersistOn: 'Keep visible',
      wmPersistOff: 'New session only',
      wmPersistHintOn: 'Also shown on conversations and other pages, behind the text',
      wmPersistHintOff: 'Shown only on the new-session screen',
      wmPersistNeedWm: 'Turn on the background wordmark first',
      loaderRow: 'Boot animation',
      loaderOn: 'Turn on',
      loaderOff: 'Turn off',
      loaderHintOn: 'Plays the ENDFIELD boot screen on reload (progress rail + percentage, following the palette)',
      loaderHintOff: 'Off by default; plays once on every page reload when enabled',
      loaderNeed: 'Turn on the boot animation first',
      preview: 'Preview',
      thunderRow: 'Task announcement',
      thunderOn: 'Turn on',
      thunderOff: 'Turn off',
      thunderHintOn: 'Slams 任务开始 / 任务完成 across the screen centre in heavy white type for 3s; click anywhere to dismiss',
      thunderHintOff: 'Off by default; shows 任务开始 / 任务完成 in heavy white type at the screen centre for 3s, dismissable by clicking anywhere',
      thunderNeed: 'Turn on the task announcement first',
      thunderAnimRow: 'Announcement entry animation',
      thunderAnimOn: 'Animate',
      thunderAnimOff: 'Turn off',
      thunderAnimHintOn: 'The word punches in from oversized and fades out (appears instantly when off, still held 3s)',
      thunderAnimHintOff: 'Off by default; the word appears instantly and leaves after 3s, with no scaling or fading',
      thunderAnimHintReduced: 'Your system asks for reduced motion, so it appears instantly',
      /* Blank means "keep the shipped words", so upgrading never changes what
         anyone sees. The letter line under the big word is fixed decoration
         and has no field of its own. */
      thunderTextRow: 'Announcement words',
      thunderTextHint: 'Both words can be changed; blank keeps the shipped 任务开始 / 任务完成, 24 characters max',
      thunderTextStart: 'Start',
      thunderTextDone: 'Finish',
      balanceRow: 'Balance capsule',
      balanceOn: 'Turn on',
      balanceOff: 'Turn off',
      balanceHintOn: 'Floats a capsule at the top centre of the page showing your account balance and the API peak/off-peak pricing window (balance every minute, window countdown every second; Preview on the right replays the opening animation)',
      balanceHintOff: 'Off by default; floats a balance + pricing-window capsule (peak = weekdays 9-12 & 14-18 Beijing; weekends, Chinese statutory holidays and make-up workdays that land on a weekend are off-peak, half price)',
      balanceNeed: 'Turn on the balance capsule first',
      balancePositionRow: 'Capsule position',
      balancePositionCenter: 'Top centre',
      balancePositionLeft: 'Left',
      balancePositionRight: 'Right',
      balancePositionHint: 'Choose where the capsule docks; an edge dock keeps it clear of the sidebar and the top content. The change applies immediately',
      balanceSidebarHideRow: 'Sidebar auto-hide',
      balanceSidebarHideHintOn: 'Fades the capsule away while the sidebar is open and restores it when the sidebar closes (off by default; turn it on here)',
      balanceSidebarHideHintOff: 'The capsule stays visible while the sidebar is open and may cover sidebar content (the default; no auto-hide)',
      balanceSidebarHideNeed: 'Turn on the balance capsule first',
      balanceHoverHideRow: 'Pointer auto-hide',
      balanceHoverHideHintOn: 'Fades the capsule away while the pointer is near and restores it afterwards (keeps the text below readable)',
      balanceHoverHideHintOff: 'The capsule stays visible while the pointer is near',
      balanceHoverHideNeed: 'Turn on the balance capsule first',
      creditDisplayRow: 'Channel credits readout',
      creditDisplayRemaining: 'Remaining',
      creditDisplayUsed: 'Used',
      creditDisplayHintRemaining: 'In credits mode the right-hand percentage shows the remaining share (of the reported quota) and the ring sweeps that same remaining share; the lead figure always stays the remaining balance. The slot stays empty when the channel reports no quota; the change applies at the next fetch',
      creditDisplayHintUsed: 'In credits mode the right-hand percentage shows the used share (of the reported quota) and the ring sweeps that same used share; the lead figure always stays the remaining balance. The slot stays empty when the channel reports no quota; the change applies at the next fetch',
      groupAudio: 'AUDIO',
      audioRow: 'Audio notifications',
      audioOn: 'Turn on',
      audioOff: 'Turn off',
      audioHintOn: 'Played by the host process, so a minimized page or another app in front still gets the sound',
      audioHintOff: 'Off by default; turning it on enables the slots below (keep only the ones you want)',
      audioBootRow: 'Boot animation sound',
      audioBootOn: 'Turn on',
      audioBootOff: 'Turn off',
      audioBootHint: 'Rings once when the ENDFIELD boot plate plays; a real page load only — the Preview button replays it silently',
      audioStartRow: 'Task-start sound',
      audioStartOn: 'Turn on',
      audioStartOff: 'Turn off',
      audioStartHint: 'Plays only after you submit from the composer (wakeups and goal continuations do not count)',
      audioDoneRow: 'Task-end sound',
      audioDoneOn: 'Turn on',
      audioDoneOff: 'Turn off',
      audioDoneHint: 'Plays only after the final answer; interrupted turns and approval waits stay silent',
      audioVolumeRow: 'Volume',
      audioVolumeHint: 'Rescales only the notification sound, never the system volume',
      audioSlotStart: 'Start',
      audioSlotDone: 'Done',
      audioSlotBoot: 'Boot',
      audioSlotAttention: 'Attention',
      audioSlotFail: 'Error',
      audioSlotQuestion: 'Questions',
      audioSlotApproval: 'Approvals',
      audioSlotUi: 'Seen',
      audioAttentionRow: 'Needs your response',
      audioTurnFailRow: 'Error sound',
      audioReservedHint: 'Fires on approval requests, my questions and plan reviews',
      audioReservedNeed: 'Not wired by design: an error needing no human decision stays silent',
      audioSoundDirRow: 'Custom sound directory',
      audioSoundDirHint: 'Drop turn-start.wav / turn-done.wav there to override the built-in tone; blank falls back to the workspace and the Desktop',
      audioSoundDirDefault: 'Not set (Desktop / workspace / bundled)',
      audioFileRow: 'Current source',
      audioFileBundled: 'Bundled synthesized tone',
      /* The upload lands in a directory the plugin owns (not the one typed into
         the field above), so "restore" only ever deletes a file this plugin
         wrote — never the user's own material. */
      audioUpload: 'Upload wav',
      audioUploadHint: 'Pick a 16-bit PCM WAV (2.5 s max); it replaces this slot immediately',
      audioUploadOk: 'Slot sound replaced',
      audioUploadFail: 'Upload failed',
      audioUploadTooBig: 'File is larger than 8 MB',
      audioUploadUnsupported: 'This browser cannot read local files',
      audioRestore: 'Restore built-in',
      audioRestoreHint: 'Delete the uploaded override and fall back to the custom directory / workspace / Desktop / bundled tone',
      audioRestoreOk: 'Built-in tone restored',
      audioFileOwn: 'Your own file',
      audioFileMissing: 'No file found',
      audioHumanOnlyRow: 'Start sound: composer only',
      audioHumanOnlyOn: 'Composer only',
      audioHumanOnlyOff: 'Loose mode',
      audioHumanOnlyHintOn: 'Requires the submission credential a real prompt carries — least likely to misfire',
      audioHumanOnlyHintOff: 'Any user-source message counts (debugging; background wakeups may misfire)',
      audioDiagRow: 'Diagnostics',
      audioDiagOn: 'Turn on',
      audioDiagOff: 'Turn off',
      audioDiagHint: 'Logs every event verdict to the host console and /theme-endfield/audio/state',
      audioTest: 'Preview',
      audioTestPlaying: 'Playing…',
      audioTestOk: 'Handed to the host',
      audioTestFail: 'The host did not play it',
      audioTestOff: 'Turn audio notifications on first',
      audioNeedOn: 'Turn audio notifications on first',
      audioRefresh: 'Refresh state',
    }

    /* The locale service is optional, exactly like `theme` and `sessions`: the
       in-process settings tests mount this theme with a ctx carrying only
       theme/slots, and a composition without the locale plugin must still get a
       working (Chinese) settings page rather than a crash. `t` therefore falls back
       to the zh dictionary, and only the key itself as a last resort — a visible
       key beats a blank row. */
    const locale = ctx.get('locale')
    let t = (key) => (Object.prototype.hasOwnProperty.call(LOCALE_ZH, key) ? LOCALE_ZH[key] : key)
    let localeReady = false
    if (locale !== undefined && typeof locale.register === 'function' && typeof locale.bind === 'function') {
      /* Registered through ctx.effect so the dictionaries retire with the run;
         re-applying the bundle would otherwise throw on the duplicate (ns, locale)
         the service rejects by design. */
      ctx.effect(() => locale.register(ENDFIELD_NS, { zh: LOCALE_ZH, en: LOCALE_EN }))
      const bound = locale.bind(ENDFIELD_NS)
      if (typeof bound === 'function') {
        t = bound
        localeReady = true
      }
    }

    /* ---------- Settings page: 主题 (own settings.section) ---------- */
    /* Palette copy keys — one map per question the row asks: what is active, and
       what it looks like. Side by side like this, a fifth palette is a data edit
       rather than three more ternaries to get wrong. Both maps are keyed by
       palette id, and PALETTES owns which ids exist and in what order the <select>
       offers them — so the option list, the allow-list in the change handler and
       the runtime class table can never drift apart. */
    const PALETTE_NAME = { valley: 'paletteValley', wuling: 'paletteWuling', ember: 'paletteEmber', abyss: 'paletteAbyss', foundation: 'paletteFoundation' }
    const PALETTE_HINT = { valley: 'paletteHintValley', wuling: 'paletteHintWuling', ember: 'paletteHintEmber', abyss: 'paletteHintAbyss', foundation: 'paletteHintFoundation' }
    const slots = ctx.get('slots')
    const disposeRows = []
    let disposeSettings = () => { disposeRows.forEach((d) => d()) }
    if (slots !== undefined) {
      slots.inject('settings.section', () => {
        const d = slots.register(
        /* `label` is a THUNK, not a string: the slot contract re-evaluates it per
           read, so the nav row follows a language switch with no re-registration.

           `locale` is declared ONLY when a locale service actually exists. It is not
           what drives the re-render — ui-renderer's useLocaleRevision subscribes
           EVERY outlet to the locale revision, so this panel re-renders on a language
           switch either way, and the body reads `t` from the apply closure rather than
           from the injected seat. What declaring it buys is the framework's own
           re-derivation of that seat; what it COSTS when the service is missing is a
           hard failure — ui-renderer throws SlotAssemblyError ("entry declares locale
           namespace ... but no locale face is installed") for an entry declaring a
           namespace with no installed face. Declaring it unconditionally would turn a
           composition without the locale plugin from "settings page in Chinese" into
           "settings page crashes", so the key is spread in only when present. */
        Object.assign(
          { name: 'settings.section', id: 'theme-endfield', order: 35, label: () => t('nav') },
          localeReady ? { locale: ENDFIELD_NS } : {}
        ),
        () => {
          const R = (typeof React !== 'undefined') ? React : ((typeof require === 'function') ? require('react') : null)
          if (!R) return null
          const [enabled, setEnabled] = R.useState(isEnabled())
          const [wmOn, setWmOn] = R.useState(isWatermarkOn())
          const [wmPersist, setWmPersist] = R.useState(isWatermarkPersistOn())
          const [loaderOn, setLoaderOn] = R.useState(isLoaderOn())
          const [contourOn, setContourOn] = R.useState(isContourOn())
          const [contourAnim, setContourAnim] = R.useState(isContourAnimOn())
          const [contourTrailOn, setContourTrailOn] = R.useState(isContourTrailOn())
          const [contourRenderer, setContourRenderer] = R.useState(readContourRenderer())
          const [contourFps, setContourFps] = R.useState(readContourFps())
          const [contourSpeed, setContourSpeed] = R.useState(readContourSpeed())
          const [contourScrollPause, setContourScrollPause] = R.useState(isContourScrollPauseOn())
          const [scrollAnim, setScrollAnim] = R.useState(isScrollAnimOn())
          const [scrollAnimLevel, setScrollAnimLevel] = R.useState(readScrollAnimLevel())
          const [thunderOn, setThunderOn] = R.useState(isThunderOn())
          const [thunderAnim, setThunderAnim] = R.useState(isThunderAnimOn())
          const [balanceOn, setBalanceOn] = R.useState(isBalanceCapsuleOn())
          const [balancePosition, setBalancePosition] = R.useState(readBalanceCapsulePosition())
          const [balanceSidebarHide, setBalanceSidebarHide] = R.useState(isBalanceSidebarHideOn())
          const [balanceHoverHide, setBalanceHoverHide] = R.useState(isBalanceHoverHideOn())
          const [creditDisplay, setCreditDisplay] = R.useState(readCreditDisplay())
          const [palette, setPalette] = R.useState(readPalette())
          const [glass, setGlass] = R.useState(readGlass())
          const [mode, setMode] = R.useState(prefsGet(RADIUS_KEY) || 'square')
          /* 音频通知 is a HOST feature: the browser only owns its switches and
             the preview buttons. `hostState` mirrors what the host half reports
             over /theme-endfield/audio/state (which file each slot actually
             resolved to), so the panel can show the truth instead of assuming
             the bundled tone is in use. */
          const [audioOn, setAudioOn] = R.useState(isAudioOn())
          const [audioBoot, setAudioBoot] = R.useState(isAudioBootOn())
          const [audioStart, setAudioStart] = R.useState(isAudioStartOn())
          const [audioDone, setAudioDone] = R.useState(isAudioDoneOn())
          const [audioVolume, setAudioVolume] = R.useState(readAudioVolume())
          const [audioHumanOnly, setAudioHumanOnly] = R.useState(isAudioHumanOnly())
          const [audioDiag, setAudioDiag] = R.useState(isAudioDiagOn())
          const [hostState, setHostState] = R.useState(null)
          const [previewNote, setPreviewNote] = R.useState('')
          /* Upload feedback lives in its OWN note, shown on the 「当前音源」 row
             instead of the diagnostics row: what an upload changes is exactly
             what that row lists, and the diagnostics row is where preview
             results already land (they are about playback, not about files). */
          const [soundNote, setSoundNote] = R.useState('')
          /* 二级折叠子节的展开表。一个对象存全部子节（id -> bool），而不是每个
             子节一个 useState：这些子节由同一个 render 函数内联构造，没有独立
             的组件类型，逐节建 hook 既无法命名也无法稳定计数。缺省（未登记）
             即收起，所以每次打开设置页都从最紧凑的目录开始；这是纯 UI 状态，
             不进持久化偏好（durable section 只收功能开关）。测试桩的 setter
             是 no-op，同样依赖「body 始终渲染、仅以 hidden 收起」来在收起态
             下保持整棵行树可遍历。 */
          const [openSubs, setOpenSubs] = R.useState({})
          const toggleSub = (id) => setOpenSubs((prev) => ({ ...prev, [id]: !prev[id] }))
          const refreshHostState = () => {
            if (typeof fetch !== 'function') return
            fetch(AUDIO_STATE_URL, { headers: { accept: 'application/json' } })
              .then((res) => (res.ok ? res.json() : null))
              .then((json) => { if (json) setHostState(json) })
              .catch(() => { /* host bridge absent: the rows simply show no source */ })
          }
          /* Re-sync the panel onto the settings section when it finally arrives.
             Every useState above seeded itself from prefsGet() during the FIRST
             render — which, on a real page load, happens while the Host is still
             sending the section, so each read fell back to the schema default.
             Without this effect the switches stayed frozen at those defaults for
             the whole session (the theme's own surfaces recovered, because
             reconcileFromPrefs re-derives them, but the panel's React state had
             no such path): the user sees their settings "reset after refresh"
             even though the values were on disk and the theme was applying them.

             Subscribing to the store rather than using the one-shot
             onPrefsSettled hook is deliberate — that slot is already claimed by
             the boot loader, and a subscription additionally keeps the panel
             honest when the Host or another surface changes a value mid-session.
             prefsEmit runs on every transport snapshot and on every local edit, so
             this simply re-derives the same reads the initializers used; React
             bails out of the re-render when a value is unchanged.

             `useEffect` is feature-detected the way the rest of this panel
             feature-detects React: it must render on a host (or test double)
             whose React face does not expose the hook rather than throwing
             during render. Losing the effect only costs the live re-sync, which
             is no worse than the behaviour before this fix. */
          if (typeof R.useEffect === 'function') {
            panelMounted = true
            /* Re-derive every switch from the store. Kept as one named function so
               the mount pass and every later subscription event run identical
               reads — a switch can never be re-synced from a different source
               than the one the initializers used. */
            const resyncPanelFromPrefs = () => {
              setEnabled(isEnabled())
              setWmOn(isWatermarkOn())
              setWmPersist(isWatermarkPersistOn())
              setLoaderOn(isLoaderOn())
              setContourOn(isContourOn())
              setContourAnim(isContourAnimOn())
              setContourTrailOn(isContourTrailOn())
              setContourRenderer(readContourRenderer())
              setContourFps(readContourFps())
              setContourSpeed(readContourSpeed())
              setContourScrollPause(isContourScrollPauseOn())
              setScrollAnim(isScrollAnimOn())
              setScrollAnimLevel(readScrollAnimLevel())
              setThunderOn(isThunderOn())
              setThunderAnim(isThunderAnimOn())
              setBalanceOn(isBalanceCapsuleOn())
              setBalancePosition(readBalanceCapsulePosition())
              setBalanceSidebarHide(isBalanceSidebarHideOn())
              setBalanceHoverHide(isBalanceHoverHideOn())
              setCreditDisplay(readCreditDisplay())
              setPalette(readPalette())
              setGlass(readGlass())
              setMode(prefsGet(RADIUS_KEY) || 'square')
              /* The 音频 rows seed themselves from the same store, so they are
                 re-derived here as well — the section can arrive after the
                 panel's first render, which would otherwise leave every audio
                 switch frozen at its schema default for the whole session. */
              setAudioOn(isAudioOn())
              setAudioBoot(isAudioBootOn())
              setAudioStart(isAudioStartOn())
              setAudioDone(isAudioDoneOn())
              setAudioVolume(readAudioVolume())
              setAudioHumanOnly(isAudioHumanOnly())
              setAudioDiag(isAudioDiagOn())
            }
            R.useEffect(() => {
              /* Subscribe FIRST, then re-derive once. A subscription alone is not
                 enough: the panel can finish mounting AFTER the section already
                 settled, in which case the ready transition that would have
                 notified it has already been emitted and no later event is
                 guaranteed (the mirror only re-reads on a Host document change or
                 a reconnect). Running the pass here makes the panel's state
                 converge whenever it mounts, with no dependence on
                 having been present for the transition. */
              const unsubscribe = prefsSubscribe(resyncPanelFromPrefs)
              resyncPanelFromPrefs()
              return unsubscribe
            }, [])
            // One read per panel mount: the host is the only authority on which
            // file each slot resolved to, and re-reading on every render would
            // hammer the route while the user drags the volume slider. Guarded
            // with the effect above, because the in-process settings tests drive
            // this panel with a minimal recording React that has no effect hook
            // at all — an unguarded call would turn "cannot refresh the source
            // read-out" into "the whole panel throws".
            R.useEffect(() => { refreshHostState() }, [])
          }
          const rowStyle = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '12px 0', borderBottom: '1px solid var(--dsw-alias-border-l1)' }
          /* Which copy key names each 动画强度 level. The level ids are the stored
             literals (SCROLL_ANIM_LEVELS, shared with the runtime), so a level can
             never be stored under a name the row cannot render. */
          const SCROLL_ANIM_LEVEL_COPY = { soft: 'scrollAnimLevelSoft', standard: 'scrollAnimLevelStandard', snappy: 'scrollAnimLevelSnappy' }
          const labelStyle = { color: 'var(--dsw-alias-label-primary)', fontSize: '13px', fontWeight: 500, lineHeight: '1.5' }
          // Sub-label explaining what a switch does, so the row is self-describing.
          const hintStyle = { display: 'block', color: 'var(--dsw-alias-label-tertiary)', fontSize: '12px', fontWeight: 400, lineHeight: '1.5', marginTop: '2px' }
          const btnStyleFor = (on, disabled) => {
            /* The switches are themed BY the theme they configure, so while the
               theme is ON the "on" fill reads from the palette variable rather
               than a literal — an inline #fff500 here would keep every enabled
               button yellow while the rest of the UI turned cyan.

               But --edge-accent / --edge-btn-muted live in the theme's own
               stylesheet, which unmount() removes when the theme is switched
               OFF. The hardcoded ink (#000) would then sit on a transparent
               button — invisible in dark mode, where the app panel is dark.
               So when the theme is OFF these buttons fall back to app-native
               tokens (filled chip for "on", outline for "off"), which are the
               same surfaces the rest of the settings page uses. */
            const themed = enabled
            return {
              color: !themed ? 'var(--dsw-alias-label-primary)' : (on ? '#000' : 'var(--dsw-alias-label-primary)'),
              background: !themed
                ? (on ? 'var(--dsw-alias-interactive-bg-hover-solid)' : 'transparent')
                : (on ? 'var(--edge-accent)' : 'var(--edge-btn-muted)'),
              border: '1px solid var(--dsw-alias-border-l2)',
              borderRadius: mode === 'round' ? '999px' : '0',
              padding: '4px 14px',
              fontSize: '12px',
              // A disabled control has to look disabled, not merely ignore clicks.
              cursor: disabled ? 'not-allowed' : 'pointer',
              opacity: disabled ? 0.45 : 1,
              whiteSpace: 'nowrap',
            }
          }
          const setGlassValue = (value) => {
            if (!GLASS_OPTIONS.includes(value)) return
            prefsSet(GLASS_KEY, value)
            setGlass(value)
            syncGlass()
          }
          const setContourRendererValue = (value) => {
            if (value !== 'canvas' && value !== 'worker-webgl') return
            prefsSet(CONTOUR_RENDERER_KEY, value)
            setContourRenderer(value)
            syncContour()
          }
          /* ---------- toggles ----------
             EVERY handler below derives its `next` value from the STORE
             (prefsGet / the is* / read* readers), never from the React state
             variable of the same name. Those two can disagree, and when they do
             the toggle writes the WRONG value to the durable section:

               - the initial useState(readPalette()) runs while the Host section
                 is still 'loading', so it seeds the schema DEFAULT;
               - the mount effect re-derives it, but that pass and any later
                 subscription pass only run on a store event, so a panel that
                 mounted mid-transition can still be showing a default;
               - prefsGetValue overlays prefsLocalEdited on top of the fetched
                 section, so the store and the rendered switch are two different
                 reads by construction.

             Reading the store here makes the click a decision about the CURRENT
             durable value rather than about whatever the last render happened to
             capture, so a stale panel can no longer persist a default over a
             real choice. The state setter still runs, so the UI follows. */
          const toggleTheme = () => {
            const next = !isEnabled()
            prefsSet(ENABLED_KEY, next ? '1' : '0')
            setEnabled(next)
            if (next) {
              mount()
              syncWatermarkVisibility()
              syncContour()
              /* The same list the initial mount block and reconcileFromPrefs run:
                 on a scope that is NOT durably served no authoritative echo ever
                 comes back to run reconcileFromPrefs, so every layer gated on its
                 own switch has to be reconciled here or it stays dead until the
                 next page load — the trap the thunder sync used to document. */
              syncScrollAnim()
              syncThunder()
              syncAudioAttentionWatch()
              syncBalanceCapsule()
            } else {
              unmount()
              syncWatermarkVisibility()
            }
          }
          const toggleContour = () => {
            const next = !isContourOn()
            prefsSet(CONTOUR_KEY, next ? '1' : '0')
            setContourOn(next)
            syncContour()
          }
          /* Palette switch. Everything visual is carried by the class flip inside
             syncPaletteClass(); the only thing that needs explicit work is the
             contour canvas, because a canvas stroke cannot read a CSS variable.
             The redraw is called directly rather than left to a later observer so
             the sheet changes in the same frame as the rest of the UI.

             A <select> rather than a cycle button. With four palettes, "click
             until the one you want comes around" stopped being a control and
             became a memory game — the button also had to answer a question
             nobody asked ("what is next?") instead of showing the choices. The
             dropdown lists every palette at once and the current one is the
             value, so nothing has to be inferred from the previous state.

             `value` is the OPTION the user picked, not a captured React state:
             after a language switch or a late-served section the panel's state
             can lag, but the intent of a pick is still exactly what the option
             says. PALETTES is the allow-list (the same array the option list is
             built from), so a corrupt or hand-crafted event cannot persist a
             palette no stylesheet defines. */
          const setPaletteValue = (value) => {
            if (PALETTES.indexOf(value) === -1) return
            prefsSet(PALETTE_KEY, value)
            setPalette(value)
            syncPaletteClass()
            if (contourWrap !== null) contourRefresh(false)
          }
          const toggleContourTrail = () => {
            const next = !isContourTrailOn()
            prefsSet(CONTOUR_TRAIL_KEY, next ? '1' : '0')
            setContourTrailOn(next)
            syncContour()
          }
          const toggleContourAnim = () => {
            const next = !isContourAnimOn()
            prefsSet(CONTOUR_ANIM_KEY, next ? '1' : '0')
            setContourAnim(next)
            if (!next) {
              contourScrollPaused = false
              if (contourScrollTimer !== null && typeof clearTimeout === 'function') clearTimeout(contourScrollTimer)
              contourScrollTimer = null
            }
            syncContour()
          }
          const setContourFpsValue = (value) => {
            const next = Number(value)
            if (!CONTOUR_FPS_OPTIONS.includes(next)) return
            prefsSet(CONTOUR_FPS_KEY, String(next))
            setContourFps(next)
          }
          const setContourSpeedValue = (value) => {
            const next = Number(value)
            if (!CONTOUR_SPEED_OPTIONS.includes(next)) return
            prefsSet(CONTOUR_SPEED_KEY, String(next))
            setContourSpeed(next)
          }
          const toggleContourScrollPause = () => {
            const next = !isContourScrollPauseOn()
            prefsSet(CONTOUR_SCROLL_PAUSE_KEY, next ? '1' : '0')
            setContourScrollPause(next)
            if (!next) {
              contourScrollPaused = false
              if (contourScrollTimer !== null && typeof clearTimeout === 'function') clearTimeout(contourScrollTimer)
              contourScrollTimer = null
              contourSwitchSig = ''
              contourApplySwitches()
            }
          }
          /* 输出滚动动画. syncScrollAnim() reads the pref store, so the write above is
             what it acts on: turning it off must RELEASE the offset immediately (a
             disabled feature that leaves a transform on the transcript is worse than
             never having had the feature). Turning it on attaches to whatever port is
             already on screen, so the next streamed step is already smooth. */
          const toggleScrollAnim = () => {
            const next = !isScrollAnimOn()
            prefsSet(SCROLL_ANIM_KEY, next ? '1' : '0')
            setScrollAnim(next)
            syncScrollAnim()
          }
          const setScrollAnimLevelValue = (level) => {
            if (SCROLL_ANIM_LEVELS.indexOf(level) === -1) return
            prefsSet(SCROLL_ANIM_LEVEL_KEY, level)
            setScrollAnimLevel(level)
          }
          const toggleWm = () => {            const next = !isWatermarkOn()
            prefsSet(WATERMARK_KEY, next ? '1' : '0')
            setWmOn(next)
            syncWatermarkVisibility()
          }
          const toggleWmPersist = () => {
            const next = !isWatermarkPersistOn()
            prefsSet(WATERMARK_PERSIST_KEY, next ? '1' : '0')
            setWmPersist(next)
            syncWatermarkVisibility()
          }
          const toggleLoader = () => {
            const next = !isLoaderOn()
            prefsSet(LOADER_KEY, next ? '1' : '0')
            setLoaderOn(next)
            // Turning it on plays it once right away, so the switch shows what it
            // bought instead of making the user reload to find out.
            if (next) { loaderDone = false; destroyLoader(); runLoader() }
            else destroyLoader()
          }
          const replayLoader = () => {
            loaderDone = false
            destroyLoader()
            runLoader()
          }
          const toggleThunder = () => {
            const next = !isThunderOn()
            prefsSet(THUNDER_KEY, next ? '1' : '0')
            setThunderOn(next)
            /* syncThunder() reads the pref store, so the write above is what it acts
               on. Turning it ON also shows the word once: a switch whose effect only
               appears at some unpredictable later moment gives the user no way to
               tell whether it worked. The preview runs BEFORE the watcher attaches,
               so it cannot be mistaken for a real edge. */
            if (next) showThunder(thunderStartWord(), THUNDER_FOOTER_START)
            else destroyThunder()
            syncThunder()
          }
          const previewThunder = () => { showThunder(thunderDoneWord(), THUNDER_FOOTER_DONE) }
          const toggleBalanceCapsule = () => {
            const next = !isBalanceCapsuleOn()
            prefsSet(BALANCE_KEY, next ? '1' : '0')
            setBalanceOn(next)
            /* syncBalanceCapsule() reads the pref store, so the write above is what
               it acts on. Turning it ON mounts the capsule immediately: the first
               fetch fires inside showBalanceCapsule, so the numbers appear within
               one round-trip instead of after an arbitrary delay. */
            syncBalanceCapsule()
          }
          /* 已用 / 剩余 is a select, not a toggle: the two values are answers to
             "what does the right-hand percentage read", not polarities of one
             switch, and a two-state toggle button cannot show which side is
             live the way the row's 状态 label does. Mirrors setGlassValue:
             validate, persist, then mirror into React state. The capsule
             repaints on the NEXT fetch — creditsApply reads the pref store per
             answer, so no forced RPC is spent on a cosmetic re-read (the 5-min
             floor stays honest). */
          const CREDIT_DISPLAY_OPTIONS = ['remaining', 'used']
          const setCreditDisplayValue = (value) => {
            if (CREDIT_DISPLAY_OPTIONS.indexOf(value) === -1) return
            prefsSet(CREDIT_DISPLAY_KEY, value)
            setCreditDisplay(value)
          }
          /* 停靠位 is a select like the credit readout: three literals, one meaning
             ("where does the pill dock"), no polarity. syncBalanceCapsule() rebuilds
             the live capsule (destroy -> remount) when the position changed, so the
             move is visible immediately; with the capsule off the write simply waits
             for the next mount. */
          const BALANCE_POSITION_SELECT_OPTIONS = BALANCE_POSITION_OPTIONS
          const setBalancePositionValue = (value) => {
            if (BALANCE_POSITION_SELECT_OPTIONS.indexOf(value) === -1) return
            prefsSet(BALANCE_POSITION_KEY, value)
            setBalancePosition(value)
            syncBalanceCapsule()
          }
          /* 防遮挡子开关 are polar toggles like the master switch: each writes
             its default-ON field and mirrors into React state. The live capsule
             picks both values up on its NEXT shade decision (every sidebar
             resize and mousemove re-reads the pref store), so no rebuild is
             needed — but a switch turned OFF while the capsule is currently
             hidden must un-hide it immediately, which syncBalanceCapsule's
             plain re-show does not do. balanceShadeApply() re-derives from the
             store, so calling it (when a pill is live) clears the stale shade
             on the same tick. */
          const toggleBalanceSidebarHide = () => {
            const next = !isBalanceSidebarHideOn()
            prefsSet(BALANCE_SIDEBAR_HIDE_KEY, next ? '1' : '0')
            setBalanceSidebarHide(next)
            if (typeof balanceShadeApply === 'function') balanceShadeApply()
          }
          const toggleBalanceHoverHide = () => {
            const next = !isBalanceHoverHideOn()
            prefsSet(BALANCE_HOVER_HIDE_KEY, next ? '1' : '0')
            setBalanceHoverHide(next)
            if (typeof balanceShadeApply === 'function') balanceShadeApply()
          }
          /* 预览: the opening pose is a one-shot moment — a real load shows it once
             and there is no reload button on the settings page. Remounting the
             capsule is the whole preview: destroyBalanceCapsule() clears the timers
             and the node, and the forced show re-runs the brand pose followed by the
             same collapse into the balance row the real load performs. */
          const previewBalanceBoot = () => {
            if (!isEnabled() || !isBalanceCapsuleOn()) return
            destroyBalanceCapsule()
            showBalanceCapsule(true)
          }
          /* 播报词: same writing rules as the custom sound directory —
             defaultValue + commit on blur/Enter, no per-keystroke state. These
             fields are read at the next task boundary, so echoing every keystroke
             into the settings store would buy nothing. The value is clamped to the
             same limit the renderer applies, so what is stored is exactly what
             will be drawn. 底部字母行没有对应的输入：它跟着大字走——拉丁词直接
             转成字形，中文词落回与播报种类绑定的内置落款，见 31-thunder.js 的
             thunderFooter()。 */
          const applyThunderText = (key, value, limit) => {
            const text = typeof value === 'string' ? clampText(value.trim(), limit) : ''
            prefsSet(key, text)
          }
          const toggleThunderAnim = () => {
            const next = !isThunderAnimOn()
            prefsSet(THUNDER_ANIM_KEY, next ? '1' : '0')
            setThunderAnim(next)
            /* Nothing to reconcile: the next showThunder() reads the switch and marks
               the plate accordingly. Replaying now is what makes the change legible —
               the difference between the two modes is only visible during the entry,
               so a silent toggle would look like it did nothing. */
            showThunder(thunderStartWord(), THUNDER_FOOTER_START)
          }
          const toggleMode = () => {
            const next = (prefsGet(RADIUS_KEY) || 'square') === 'round' ? 'square' : 'round'
            prefsSet(RADIUS_KEY, next)
            setMode(next)
            if (next === 'round') document.body.classList.add('theme-endfield-round')
            else document.body.classList.remove('theme-endfield-round')
          }
          /* ---------- 音频通知 handlers ----------
             A switch writes its field and updates local state; the host half
             watches the same namespace, so the next event uses the new value
             without a reload. The preview buttons deliberately do NOT play
             anything in the browser: they ask the host, so what you hear while
             testing is exactly what a real notification will sound like. */
          const showPreviewNote = (result) => {
            if (result && result.played) setPreviewNote(t('audioTestOk'))
            else setPreviewNote(t('audioTestFail') + (result && result.why ? '：' + result.why : ''))
          }
          const playPreview = (slot) => { previewSlot(slot).then(showPreviewNote) }
          const audioTestButton = (slot, labelKey) => R.createElement('button', {
            key: 'audio-test-' + slot,
            type: 'button',
            onClick: () => playPreview(slot),
            style: btnStyleFor(false, !audioOn),
            // Previewing while the master switch is off is refused by the host
            // (volume 0 / disabled), so the button says why instead of failing
            // silently.
            disabled: !audioOn,
            title: audioOn ? '' : t('audioNeedOn'),
          }, t('audioTest') + ' · ' + t(labelKey))
          /* ---------- 上传 / 恢复一个槽位自己的音效 ----------
             The page neither stores nor plays the file: it hands the bytes to
             the host, which validates the wav, writes it into its OWN directory
             and re-resolves the slot. What the panel shows afterwards is the
             host's answer (the 「当前音源」 row), never an assumption — the same
             contract the previews already follow.

             The picker is built on demand rather than kept in the tree: a hidden
             <input type=file> per slot would add five nodes every render for a
             control whose only job is to open the OS dialog, and the slot it
             belongs to travels in the change handler's closure. */
          const applyUploadResult = (result, okKey) => {
            if (result && result.ok) {
              setSoundNote(t(okKey))
              refreshHostState()
              return
            }
            setSoundNote(t('audioUploadFail') + (result && result.why ? t('sep') + result.why : ''))
          }
          const uploadSlot = (slot, file) => {
            setSoundNote('')
            if (file === undefined || file === null) return
            if (typeof fetch !== 'function' || typeof FileReader !== 'function') {
              setSoundNote(t('audioUploadUnsupported'))
              return
            }
            if (typeof file.size === 'number' && file.size > AUDIO_UPLOAD_LIMIT) {
              setSoundNote(t('audioUploadTooBig'))
              return
            }
            const reader = new FileReader()
            reader.onerror = () => setSoundNote(t('audioUploadUnsupported'))
            reader.onload = () => {
              const bytes = reader.result
              if (!(bytes instanceof ArrayBuffer)) {
                setSoundNote(t('audioUploadUnsupported'))
                return
              }
              fetch(AUDIO_UPLOAD_URL + '?slot=' + encodeURIComponent(slot), {
                method: 'POST',
                headers: { 'content-type': 'application/octet-stream' },
                body: bytes,
              })
                .then((res) => res.json().catch(() => ({ ok: false, why: 'bad response' })))
                .then((json) => applyUploadResult(json, 'audioUploadOk'))
                .catch(() => setSoundNote(t('audioUploadFail')))
            }
            reader.readAsArrayBuffer(file)
          }
          const pickSoundFile = (slot) => {
            if (typeof document === 'undefined' || typeof document.createElement !== 'function') return
            const input = document.createElement('input')
            input.type = 'file'
            input.accept = '.wav,audio/wav,audio/x-wav'
            if (typeof input.setAttribute === 'function') input.setAttribute('data-endfield-audio-pick', slot)
            /* A stripped host (or a settings test double) can hand back an element
               without listeners or click(); the picker then cannot report a
               choice, so it does nothing rather than throwing out of an onClick —
               which would take the whole panel render path down with it. */
            if (typeof input.addEventListener !== 'function' || typeof input.click !== 'function') return
            input.addEventListener('change', () => {
              uploadSlot(slot, input.files && input.files[0])
            })
            input.click()
          }
          const restoreSlot = (slot) => {
            setSoundNote('')
            if (typeof fetch !== 'function') return
            fetch(AUDIO_UPLOAD_URL + '?slot=' + encodeURIComponent(slot) + '&action=remove', { method: 'POST' })
              .then((res) => res.json().catch(() => ({ ok: false, why: 'bad response' })))
              .then((json) => applyUploadResult(json, 'audioRestoreOk'))
              .catch(() => setSoundNote(t('audioUploadFail')))
          }
          /* The slot's name is already on the row's left half, so the button
             itself stays a verb; the title carries the format rule that the
             host will enforce anyway. */
          const audioUploadButton = (slot) => R.createElement('button', {
            key: 'audio-upload-' + slot,
            type: 'button',
            onClick: () => pickSoundFile(slot),
            style: btnStyleFor(false, !audioOn),
            disabled: !audioOn,
            title: audioOn ? t('audioUploadHint') : t('audioNeedOn'),
          }, t('audioUpload'))
          /* Only an override this plugin wrote can be restored; a file picked up
             from the configured directory, the workspace or the Desktop is the
             user's own and is never touched from here. */
          const audioRestoreButton = (slot) => {
            const state = slotState(slot)
            if (state === undefined || state.uploaded !== true) return null
            return R.createElement('button', {
              key: 'audio-restore-' + slot,
              type: 'button',
              onClick: () => restoreSlot(slot),
              style: btnStyleFor(false, !audioOn),
              disabled: !audioOn,
              title: t('audioRestoreHint'),
            }, t('audioRestore'))
          }
          const toggleAudio = () => {
            const next = !isAudioOn()
            prefsSet(AUDIO_ENABLED_KEY, next ? '1' : '0')
            setAudioOn(next)
            // The attention watcher is gated on this switch, so it has to be
            // reconciled here as well as on the pref echo.
            syncAudioAttentionWatch()
            if (next) playPreview('turn-done')
          }
          const toggleAudioStart = () => {
            const next = !isAudioStartOn()
            prefsSet(AUDIO_TURN_START_KEY, next ? '1' : '0')
            setAudioStart(next)
            if (next) playPreview('turn-start')
          }
          const toggleAudioBoot = () => {
            const next = !isAudioBootOn()
            prefsSet(AUDIO_BOOT_KEY, next ? '1' : '0')
            setAudioBoot(next)
            // Preview the boot slot itself: the real one fires from the loader,
            // which is awkward to re-trigger from here.
            if (next) playPreview('boot')
          }
          const toggleAudioDone = () => {
            const next = !isAudioDoneOn()
            prefsSet(AUDIO_TURN_DONE_KEY, next ? '1' : '0')
            setAudioDone(next)
            if (next) playPreview('turn-done')
          }
          const setAudioVolumeValue = (next) => {
            const clamped = Math.min(100, Math.max(0, Math.round(next)))
            prefsSet(AUDIO_VOLUME_KEY, String(clamped))
            setAudioVolume(clamped)
          }
          const toggleAudioHumanOnly = () => {
            const next = !isAudioHumanOnly()
            prefsSet(AUDIO_HUMAN_ONLY_KEY, next ? '1' : '0')
            setAudioHumanOnly(next)
          }
          const toggleAudioDiag = () => {
            const next = !isAudioDiagOn()
            prefsSet(AUDIO_DIAG_KEY, next ? '1' : '0')
            setAudioDiag(next)
          }
          const applySoundDir = (value) => {
            const text = typeof value === 'string' ? value.trim() : ''
            prefsSet(AUDIO_SOUND_DIR_KEY, text)
            refreshHostState()
          }
          /** The host's view of one slot, or undefined while it has not answered. */
          const slotState = (slot) => {
            if (hostState === null || !Array.isArray(hostState.slots)) return undefined
            return hostState.slots.find((entry) => entry.id === slot)
          }
          // The two reserved rows have no switch, so their value read-out reports
          // whether the SOUND is previewable instead of pretending to be a toggle.
          const audioTestReady = () => (hostState === null ? true : slotState('attention') !== undefined)
          const sourceSummary = () => {
            const done = slotState('turn-done')
            if (done === undefined) return '—'
            if (done.file === null) return t('audioFileMissing')
            return done.bundled ? t('audioFileBundled') : t('audioFileOwn')
          }
          const sourceDetail = () => {
            const rows = []
            for (const slot of ['boot', 'turn-start', 'turn-done']) {
              const state = slotState(slot)
              const name = slot === 'boot' ? t('audioSlotBoot') : slot === 'turn-start' ? t('audioSlotStart') : t('audioSlotDone')
              rows.push(name + t('sep') + (state === undefined || state.file === null ? t('audioFileMissing') : state.file))
            }
            /* How many intervention requests this host half has actually seen.
               Without it, "no sound" cannot distinguish "the event never reached
               the plugin" from "the plugin chose to stay silent" — the two are
               indistinguishable from the page. Re-open this page (or press 刷新)
               after answering a question to watch the counter move. */
            if (hostState !== null && hostState.attention !== undefined) {
              rows.push(t('audioAttentionRow') + t('sep')
                + t('audioSlotUi') + ' ' + String(hostState.attention.ui)
                + ' / ' + t('audioSlotQuestion') + ' ' + String(hostState.attention.question)
                + ' / ' + t('audioSlotApproval') + ' ' + String(hostState.attention.approval))
            }
            if (hostState !== null && Array.isArray(hostState.log) && hostState.log.length > 0) {
              const last = hostState.log[hostState.log.length - 1]
              rows.push(t('audioDiagRow') + t('sep') + last.kind + (last.detail ? ' ' + last.detail : ''))
            }
            return rows.join('　·　')
          }
          const pageStyle = { maxWidth: '640px', padding: '4px 0 16px' }
          /* 行内文本框（自定义目录、播报词共用）。宽度由调用处补，
             其余属性保持一致，免得两行输入框在同一个面板里长得不一样。 */
          const textFieldStyle = { color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-layer-1)', border: '1px solid var(--dsw-alias-border-l2)', padding: '6px 8px', fontSize: '12px' }
          /* The switches are grouped into five concerns so the page can be
             scanned instead of read as a flat list: 主题 (master switch +
             appearance), 背景 (contour sheet + watermark), 动画 (output scroll
             animation + boot loader), 娱乐 (雷霆大字 announcements), 通知 (audio
             notifications).
             Each group is an editorial numbered header; rows keep their stable
             React keys. The last row of each group drops its divider so the next
             group header's own rule is the only line between groups.

             The header shows the group name in the ACTIVE language plus a latin
             all-caps line. Under English both would collapse to the same word, so
             the second line is dropped there rather than printed twice — the latin
             line is editorial styling for the Chinese name, not a translation. */
          const groupTitle = (no, key, first) => {
            const name = t(key)
            const latin = LOCALE_EN[key]
            const parts = [
              R.createElement('span', { key: 'mark', 'aria-hidden': 'true', style: { width: '4px', height: '14px', flex: '0 0 auto', background: 'currentColor' } }),
              R.createElement('span', { key: 'cn', style: { fontSize: '12px', fontWeight: 600, letterSpacing: '0.14em', lineHeight: '1.5' } }, no + ' ' + name),
            ]
            if (latin !== undefined && latin !== name) {
              parts.push(R.createElement('span', { key: 'en', style: { fontSize: '10px', fontWeight: 500, letterSpacing: '0.2em', opacity: 0.72, lineHeight: '1.5' } }, latin))
            }
            return R.createElement('div', {
              key: 'group-title-' + no,
              className: 'endfield-settings-group-title',
              style: {
                display: 'flex', alignItems: 'center', gap: '8px',
                marginTop: first ? '0' : '26px', paddingBottom: '8px',
                borderBottom: '1px solid var(--dsw-alias-border-l1)',
              },
            }, parts)
          }
          /** "<row label>: <on|off>" — one spelling for every status row. */
          const stateOf = (on) => t(on ? 'on' : 'off')
          /* 二级折叠子节（组 > 子节 > 行）。头部是全宽按钮：左侧小刻线 + 中文名
             + 拉丁大写（与组头同一套 editorial 语言，但整体降一级），右侧可选
             状态摘要 + 随展开态翻转的 +/− 刻字箭头；展开态同时由 aria-expanded
             表达，提示不写进行内（收起的九个子节头会把同一段文案重复九次）。
             body 始终渲染、仅以 hidden 属性收起：行不离开元素树，store 订阅、
             disabled 推导与测试的树遍历都不因折叠状态而改变；status 摘要让用户
             在收起时仍能看到该节主开关的读数。类名避开主题 hover 反转规则的
             语义子串（item/row/card/tab…），折叠头的文字颜色全程自持。 */
          const subSection = (id, key, status, rows) => {
            const open = openSubs[id] === true
            const bodyId = 'endfield-sub-' + id
            const head = [
              R.createElement('span', { key: 'mark', 'aria-hidden': 'true', style: { width: '3px', height: '11px', flex: '0 0 auto', background: 'currentColor', opacity: 0.55 } }),
              R.createElement('span', { key: 'cn', style: { fontSize: '12px', fontWeight: 600, letterSpacing: '0.12em', lineHeight: '1.5' } }, t(key)),
            ]
            const latin = LOCALE_EN[key]
            if (latin !== undefined && latin !== t(key)) {
              head.push(R.createElement('span', { key: 'en', style: { fontSize: '10px', fontWeight: 500, letterSpacing: '0.18em', opacity: 0.6, lineHeight: '1.5' } }, latin))
            }
            head.push(R.createElement('span', { key: 'gap', 'aria-hidden': 'true', style: { flex: '1 1 auto' } }))
            if (status !== undefined) {
              head.push(R.createElement('span', { key: 'status', style: { fontSize: '11px', opacity: 0.66, lineHeight: '1.5' } }, status))
            }
            head.push(R.createElement('span', { key: 'arrow', 'aria-hidden': 'true', style: { flex: '0 0 auto', fontSize: '13px', lineHeight: '1' } }, open ? '−' : '+'))
            return R.createElement('div', { key: 'sub-' + id, className: 'endfield-settings-sub' }, [
              R.createElement('button', {
                key: 'head',
                type: 'button',
                className: 'endfield-settings-sub-toggle',
                onClick: () => toggleSub(id),
                'aria-expanded': open,
                'aria-controls': bodyId,
                style: {
                  display: 'flex', alignItems: 'center', gap: '8px', width: '100%',
                  padding: '10px 0', background: 'transparent', border: 'none',
                  borderBottom: '1px solid var(--dsw-alias-border-l1)',
                  color: 'inherit', textAlign: 'left', cursor: 'pointer',
                },
              }, head),
              R.createElement('div', { key: 'sub-body-' + id, id: bodyId, hidden: !open, className: 'endfield-settings-sub-body' }, rows),
            ])
          }
          const row = (key, last, children) => R.createElement('div', { key, style: last ? { ...rowStyle, borderBottom: 'none' } : rowStyle }, children)
          return R.createElement('div', { className: 'endfield-settings', style: pageStyle }, [
            /* --- 01 主题：总开关在最前，随后是配色与圆角 --- */
            R.createElement('div', { key: 'group-theme' }, [
              groupTitle('01', 'groupTheme', true),
              row('theme', false, [
                R.createElement('span', { style: labelStyle }, t('themeRow') + t('sep') + stateOf(enabled)),
                R.createElement('button', { type: 'button', onClick: toggleTheme, style: btnStyleFor(enabled) }, t(enabled ? 'themeOff' : 'themeOn'))
              ]),
              row('palette', false, [
                R.createElement('span', { style: labelStyle },
                  t('paletteRow') + t('sep') + t(PALETTE_NAME[palette] || PALETTE_NAME.valley),
                  R.createElement('span', { style: hintStyle },
                    t(PALETTE_HINT[palette] || PALETTE_HINT.valley)
                  )
                ),
                R.createElement('span', { style: { display: 'flex', gap: '8px', flex: '0 0 auto', alignItems: 'center' } },
                  // A colour switch should show the colour it offers, not only name it:
                  // the dropdown can only print the name, so the live accent stays
                  // beside it as a chip. --edge-accent only exists while the theme
                  // stylesheet is mounted; with the theme off the chip falls back to
                  // the app's own filled surface so it stays visible.
                  R.createElement('span', {
                    'aria-hidden': 'true',
                    style: {
                      width: '14px',
                      height: '14px',
                      flex: '0 0 auto',
                      background: enabled ? 'var(--edge-accent)' : 'var(--dsw-alias-interactive-bg-hover-solid)',
                      border: '1px solid var(--dsw-alias-border-l2)',
                      borderRadius: mode === 'round' ? '999px' : '0',
                    },
                  }),
                  R.createElement('select', {
                    'aria-label': t('paletteRow'), value: palette,
                    onChange: (event) => setPaletteValue(event.target.value),
                    style: { color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-layer-1)',
                      border: '1px solid var(--dsw-alias-border-l2)', padding: '6px 10px' },
                  }, PALETTES.map((value) => R.createElement('option', { key: value, value },
                    t(PALETTE_NAME[value] || PALETTE_NAME.valley))))
                )
              ]),
              row('glass', false, [
                R.createElement('span', { style: labelStyle }, t('glassRow'),
                  R.createElement('span', { style: hintStyle }, t('glassHint'))),
                R.createElement('select', {
                  'aria-label': t('glassRow'), value: glass,
                  onChange: (event) => setGlassValue(event.target.value),
                  style: { color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-layer-1)',
                    border: '1px solid var(--dsw-alias-border-l2)', padding: '6px 10px' },
                }, GLASS_OPTIONS.map((value) => R.createElement('option', { key: value, value },
                  t({ off: 'glassOff', subtle: 'glassSubtle', standard: 'glassStandard', strong: 'glassStrong' }[value]))))
              ]),
              row('radius', true, [
                R.createElement('span', { style: labelStyle }, t('radiusRow') + t('sep') + t(mode === 'round' ? 'radiusRound' : 'radiusSquare')),
                R.createElement('button', { type: 'button', onClick: toggleMode, style: btnStyleFor(mode === 'round') }, t(mode === 'round' ? 'radiusToSquare' : 'radiusToRound'))
              ]),
            ]),
            /* --- 02 背景：等高线 + 水印，各自的主开关在前、附属开关在后 --- */
            R.createElement('div', { key: 'group-bg' }, [
              groupTitle('02', 'groupBg', false),
              subSection('contour', 'subContour', stateOf(contourOn), [
              row('contour', false, [
                R.createElement('span', { style: labelStyle },
                  t('contourRow') + t('sep') + stateOf(contourOn),
                  R.createElement('span', { style: hintStyle },
                    // The sheet follows the palette, so the hint must not name one colour.
                    t(contourOn ? 'contourHintOn' : 'contourHintOff')
                  )
                ),
                R.createElement('button', { type: 'button', onClick: toggleContour, style: btnStyleFor(contourOn) }, t(contourOn ? 'contourOff' : 'contourOn'))
              ]),
              row('contour-anim', false, [
                R.createElement('span', { style: labelStyle },
                  t('contourAnimRow') + t('sep') + stateOf(contourAnim),
                  R.createElement('span', { style: hintStyle },
                    // Say so when the OS preference is overriding the switch, rather
                    // than letting it look like the toggle is broken.
                    (contourAnim && prefersReducedMotion())
                      ? t('contourAnimHintReduced')
                      : t(contourAnim ? 'contourAnimHintOn' : 'contourAnimHintOff')
                  )
                ),
                R.createElement('button', {
                  type: 'button',
                  onClick: toggleContourAnim,
                  style: btnStyleFor(contourAnim, !contourOn),
                  // Only meaningful while the layer itself is on.
                  disabled: !contourOn,
                  title: contourOn ? '' : t('contourAnimNeedLayer'),
                }, t(contourAnim ? 'contourAnimOff' : 'contourAnimOn'))
              ]),
              row('contour-trail', false, [
                R.createElement('span', { style: labelStyle },
                  t('contourTrailRow') + t('sep') + stateOf(contourTrailOn),
                  R.createElement('span', { style: hintStyle },
                    // Say so when the selected renderer cannot draw the trail,
                    // rather than letting the switch look broken.
                    (contourTrailOn && contourRenderer === 'worker-webgl')
                      ? t('contourTrailHintWorker')
                      : t('contourTrailHint')
                  )
                ),
                R.createElement('button', {
                  type: 'button', onClick: toggleContourTrail,
                  style: btnStyleFor(contourTrailOn, !contourOn), disabled: !contourOn,
                  title: contourOn ? '' : t('contourAnimNeedLayer'),
                }, t(contourTrailOn ? 'contourTrailOff' : 'contourTrailOn'))
              ]),
              row('contour-renderer', false, [
                R.createElement('span', { style: labelStyle }, t('contourRendererRow'),
                  R.createElement('span', { style: hintStyle }, t('contourRendererHint'))),
                R.createElement('select', { 'aria-label': t('contourRendererRow'), value: contourRenderer,
                  onChange: (event) => setContourRendererValue(event.target.value),
                  style: { color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-layer-1)',
                    border: '1px solid var(--dsw-alias-border-l2)', padding: '6px 10px' } },
                  R.createElement('option', { value: 'canvas' }, t('contourRendererCanvas')),
                  R.createElement('option', { value: 'worker-webgl' }, t('contourRendererWorker')))
              ]),
              row('contour-fps', false, [
                R.createElement('span', { style: labelStyle },
                  t('contourFpsRow') + t('sep') + contourFps + t('contourFpsUnit'),
                  R.createElement('span', { style: hintStyle }, t('contourFpsHint'))
                ),
                R.createElement('span', { style: { display: 'flex', gap: '4px', flex: '0 0 auto' } },
                  ...CONTOUR_FPS_OPTIONS.map((fps) => R.createElement('button', {
                    key: 'fps-' + fps,
                    type: 'button',
                    onClick: () => setContourFpsValue(fps),
                    style: btnStyleFor(contourFps === fps, !contourOn),
                    disabled: !contourOn,
                    title: contourOn ? '' : t('contourAnimNeedLayer'),
                  }, String(fps)))
                )
              ]),
              row('contour-speed', false, [
                R.createElement('span', { style: labelStyle },
                  t('contourSpeedRow') + t('sep') + t(contourSpeed === 1 ? 'contourSpeedSlow' : contourSpeed === 4 ? 'contourSpeedFast' : 'contourSpeedNormal'),
                  R.createElement('span', { style: hintStyle }, t('contourSpeedHint'))
                ),
                R.createElement('span', { style: { display: 'flex', gap: '4px', flex: '0 0 auto' } },
                  ...CONTOUR_SPEED_OPTIONS.map((speed) => R.createElement('button', {
                    key: 'speed-' + speed,
                    type: 'button',
                    onClick: () => setContourSpeedValue(speed),
                    style: btnStyleFor(contourSpeed === speed, !contourOn),
                    disabled: !contourOn,
                    title: contourOn ? '' : t('contourAnimNeedLayer'),
                  }, t(speed === 1 ? 'contourSpeedSlow' : speed === 4 ? 'contourSpeedFast' : 'contourSpeedNormal')))
                )
              ]),
              row('contour-scroll-pause', true, [
                R.createElement('span', { style: labelStyle },
                  t('contourScrollPauseRow') + t('sep') + stateOf(contourScrollPause),
                  R.createElement('span', { style: hintStyle },
                    t(contourScrollPause ? 'contourScrollPauseHintOn' : 'contourScrollPauseHintOff')
                  )
                ),
                R.createElement('button', {
                  type: 'button',
                  onClick: toggleContourScrollPause,
                  style: btnStyleFor(contourScrollPause, !contourOn),
                  disabled: !contourOn,
                  title: contourOn ? '' : t('contourAnimNeedLayer'),
                }, t(contourScrollPause ? 'contourScrollPauseOff' : 'contourScrollPauseOn'))
              ]),
              ]),
              subSection('watermark', 'subWatermark', stateOf(wmOn), [
              row('watermark', false, [
                R.createElement('span', { style: labelStyle }, t('watermarkRow') + t('sep') + stateOf(wmOn)),
                R.createElement('button', { type: 'button', onClick: toggleWm, style: btnStyleFor(wmOn) }, t(wmOn ? 'watermarkOff' : 'watermarkOn'))
              ]),
              row('watermark-persist', true, [
                R.createElement('span', { style: labelStyle },
                  t('wmPersistRow') + t('sep') + stateOf(wmPersist),
                  R.createElement('span', { style: hintStyle },
                    t(wmPersist ? 'wmPersistHintOn' : 'wmPersistHintOff')
                  )
                ),
                R.createElement('button', {
                  type: 'button',
                  onClick: toggleWmPersist,
                  style: btnStyleFor(wmPersist, !wmOn),
                  // The switch only has meaning while the watermark itself is on.
                  disabled: !wmOn,
                  title: wmOn ? '' : t('wmPersistNeedWm'),
                }, t(wmPersist ? 'wmPersistOff' : 'wmPersistOn'))
              ]),
              ]),
            ]),
            /* --- 03 动画：输出滚动动画 + 启动加载动画 --- */
            R.createElement('div', { key: 'group-anim' }, [
              groupTitle('03', 'groupAnim', false),
              subSection('scroll', 'subScrollAnim', stateOf(scrollAnim), [
              row('scroll-anim', false, [
                R.createElement('span', { style: labelStyle },
                  t('scrollAnimRow') + t('sep') + stateOf(scrollAnim),
                  R.createElement('span', { style: hintStyle },
                    // Say so when the OS preference is overriding the switch, rather
                    // than letting it look like the toggle is broken.
                    (scrollAnim && prefersReducedMotion())
                      ? t('scrollAnimHintReduced')
                      : t(scrollAnim ? 'scrollAnimHintOn' : 'scrollAnimHintOff')
                  )
                ),
                R.createElement('button', {
                  type: 'button',
                  onClick: toggleScrollAnim,
                  style: btnStyleFor(scrollAnim),
                }, t(scrollAnim ? 'scrollAnimOff' : 'scrollAnimOn'))
              ]),
              /* 动画强度 is a level, not a polarity: the three values are points on
                 one smoothing/lag trade-off, so they get a segmented row like FPS
                 and 速度 rather than a toggle. Disabled while the feature is off,
                 because a level for a disabled animation is not a choice. */
              row('scroll-anim-level', false, [
                R.createElement('span', { style: labelStyle },
                  t('scrollAnimLevelRow') + t('sep') + t(SCROLL_ANIM_LEVEL_COPY[scrollAnimLevel]),
                  R.createElement('span', { style: hintStyle }, t('scrollAnimLevelHint'))
                ),
                R.createElement('span', { style: { display: 'flex', gap: '4px', flex: '0 0 auto' } },
                  ...SCROLL_ANIM_LEVELS.map((level) => R.createElement('button', {
                    key: 'scroll-level-' + level,
                    type: 'button',
                    onClick: () => setScrollAnimLevelValue(level),
                    style: btnStyleFor(scrollAnimLevel === level, !scrollAnim),
                    disabled: !scrollAnim,
                    title: scrollAnim ? '' : t('scrollAnimNeedOn'),
                  }, t(SCROLL_ANIM_LEVEL_COPY[level])))
                )
              ]),
              ]),
              subSection('loader', 'subLoader', stateOf(loaderOn), [
              row('loader', true, [
                R.createElement('span', { style: labelStyle },
                  t('loaderRow') + t('sep') + stateOf(loaderOn),
                  R.createElement('span', { style: hintStyle },
                    t(loaderOn ? 'loaderHintOn' : 'loaderHintOff')
                  )
                ),
                R.createElement('span', { style: { display: 'flex', gap: '8px', flex: '0 0 auto' } },
                  // Replay only makes sense while the feature is on; it lets the user
                  // re-watch the animation without reloading the page.
                  R.createElement('button', {
                    type: 'button',
                    onClick: replayLoader,
                    // The master switch gates this too: the plate is styled by the
                    // stylesheet the master switch removes, so previewing while the
                    // theme is off has nothing to show (runLoader refuses as well).
                    style: btnStyleFor(false, !loaderOn || !enabled),
                    disabled: !loaderOn || !enabled,
                    title: loaderOn ? '' : t('loaderNeed'),
                  }, t('preview')),
                  R.createElement('button', { type: 'button', onClick: toggleLoader, style: btnStyleFor(loaderOn) }, t(loaderOn ? 'loaderOff' : 'loaderOn'))
                )
              ]),
              ]),
            ]),
            /* --- 04 娱乐：雷霆大字（主开关 + 入场动画子开关） --- */
            R.createElement('div', { key: 'group-fun' }, [
              groupTitle('04', 'groupFun', false),
              subSection('thunder', 'subThunder', stateOf(thunderOn), [
              row('thunder', false, [
                R.createElement('span', { style: labelStyle },
                  t('thunderRow') + t('sep') + stateOf(thunderOn),
                  R.createElement('span', { style: hintStyle },
                    t(thunderOn ? 'thunderHintOn' : 'thunderHintOff')
                  )
                ),
                R.createElement('span', { style: { display: 'flex', gap: '8px', flex: '0 0 auto' } },
                  // Same affordance as the boot animation: let the user see the
                  // effect now instead of waiting for the next task boundary.
                  R.createElement('button', {
                    type: 'button',
                    onClick: previewThunder,
                    style: btnStyleFor(false, !thunderOn),
                    disabled: !thunderOn,
                    title: thunderOn ? '' : t('thunderNeed'),
                  }, t('preview')),
                  R.createElement('button', { type: 'button', onClick: toggleThunder, style: btnStyleFor(thunderOn) }, t(thunderOn ? 'thunderOff' : 'thunderOn'))
                )
              ]),
              row('thunder-anim', false, [
                R.createElement('span', { style: labelStyle },
                  t('thunderAnimRow') + t('sep') + stateOf(thunderAnim),
                  R.createElement('span', { style: hintStyle },
                    // Say so when the OS preference is overriding the switch, rather
                    // than letting it look like the toggle is broken.
                    (thunderAnim && prefersReducedMotion())
                      ? t('thunderAnimHintReduced')
                      : t(thunderAnim ? 'thunderAnimHintOn' : 'thunderAnimHintOff')
                  )
                ),
                R.createElement('button', {
                  type: 'button',
                  onClick: toggleThunderAnim,
                  style: btnStyleFor(thunderAnim, !thunderOn),
                  // Only meaningful while the announcement itself is on.
                  disabled: !thunderOn,
                  title: thunderOn ? '' : t('thunderNeed'),
                }, t(thunderAnim ? 'thunderAnimOff' : 'thunderAnimOn'))
              ]),
              /* 播报词：两句话各一个输入框，留空 = 内置文案（值仍写进偏好，
                 所以「清空」本身就是恢复默认，不需要第三个按钮）。 */
              row('thunder-text', false, [
                R.createElement('span', { style: labelStyle },
                  t('thunderTextRow'),
                  R.createElement('span', { style: hintStyle }, t('thunderTextHint'))
                ),
                R.createElement('span', { style: { display: 'flex', gap: '8px', flex: '0 0 auto' } },
                  R.createElement('input', {
                    type: 'text',
                    'aria-label': t('thunderTextStart'),
                    defaultValue: thunderStartWord(),
                    placeholder: THUNDER_START,
                    maxLength: THUNDER_TEXT_LIMIT,
                    onKeyDown: (event) => {
                      if (event.key === 'Enter') applyThunderText(THUNDER_START_TEXT_KEY, event.target.value, THUNDER_TEXT_LIMIT)
                    },
                    onBlur: (event) => applyThunderText(THUNDER_START_TEXT_KEY, event.target.value, THUNDER_TEXT_LIMIT),
                    style: Object.assign({}, textFieldStyle, { width: '96px' }),
                  }),
                  R.createElement('input', {
                    type: 'text',
                    'aria-label': t('thunderTextDone'),
                    defaultValue: thunderDoneWord(),
                    placeholder: THUNDER_DONE,
                    maxLength: THUNDER_TEXT_LIMIT,
                    onKeyDown: (event) => {
                      if (event.key === 'Enter') applyThunderText(THUNDER_DONE_TEXT_KEY, event.target.value, THUNDER_TEXT_LIMIT)
                    },
                    onBlur: (event) => applyThunderText(THUNDER_DONE_TEXT_KEY, event.target.value, THUNDER_TEXT_LIMIT),
                    style: Object.assign({}, textFieldStyle, { width: '96px' }),
                  })
                )
              ]),
              ]),
              subSection('balance', 'subBalance', stateOf(balanceOn), [
              /* --- 顶部余额胶囊：同样属于「娱乐」组的悬浮层 --- */
              row('balance-capsule', false, [
                R.createElement('span', { style: labelStyle },
                  t('balanceRow') + t('sep') + stateOf(balanceOn),
                  R.createElement('span', { style: hintStyle },
                    t(balanceOn ? 'balanceHintOn' : 'balanceHintOff')
                  )
                ),
                R.createElement('span', { style: { display: 'flex', gap: '8px', flex: '0 0 auto' } },
                  // Same affordance as the boot plate: the theme draws this opening
                  // pose once per page load, so let the user watch it again without
                  // reloading. Gated on the theme AND the capsule, because the pose is
                  // drawn by the stylesheet the master switch removes.
                  R.createElement('button', {
                    type: 'button',
                    onClick: previewBalanceBoot,
                    style: btnStyleFor(false, !balanceOn || !enabled),
                    disabled: !balanceOn || !enabled,
                    title: balanceOn ? '' : t('balanceNeed'),
                  }, t('preview')),
                  R.createElement('button', {
                    type: 'button',
                    onClick: toggleBalanceCapsule,
                    style: btnStyleFor(balanceOn),
                  }, t(balanceOn ? 'balanceOff' : 'balanceOn'))
                )
              ]),
              /* --- 胶囊位置 + 防遮挡：停靠位是三档 select，行为在胶囊上 ---
                 The select mirrors the credit-display row; the hint names BOTH
                 automatic hiding rules (sidebar open / pointer nearby) so the
                 behaviour is discoverable without reading the source. The row is
                 only meaningful while the capsule is on, but the select stays
                 enabled: writing a dock with the capsule off is a valid
                 pre-configuration that the next mount honours. */
              row('balance-capsule-position', false, [
                R.createElement('span', { style: labelStyle },
                  t('balancePositionRow') + t('sep') + t('balancePosition' + balancePosition.charAt(0).toUpperCase() + balancePosition.slice(1)),
                  R.createElement('span', { style: hintStyle },
                    t('balancePositionHint')
                  )
                ),
                R.createElement('select', {
                  'aria-label': t('balancePositionRow'), value: balancePosition,
                  onChange: (event) => setBalancePositionValue(event.target.value),
                  style: { color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-layer-1)',
                    border: '1px solid var(--dsw-alias-border-l2)', padding: '6px 10px' },
                }, BALANCE_POSITION_SELECT_OPTIONS.map((value) => R.createElement('option', { key: value, value },
                  t('balancePosition' + value.charAt(0).toUpperCase() + value.slice(1)))))
              ]),
              /* --- 防遮挡两个子开关：侧栏展开自动隐藏 / 指针靠近自动隐藏 ---
                 Sidebar-hide ships OFF (opening the sidebar is the user's own
                 deliberate action); hover-hide ships ON (the capsule moving out
                 of the pointer's way is the un-asked-for behaviour). Each toggle
                 can silence its rule individually. The switches stay enabled
                 with the capsule off (a pre-configuration the next mount
                 honours), mirroring the position select above; the hint states
                 what fades and when. */
              row('balance-capsule-sidebar-hide', false, [
                R.createElement('span', { style: labelStyle },
                  t('balanceSidebarHideRow') + t('sep') + stateOf(balanceSidebarHide),
                  R.createElement('span', { style: hintStyle },
                    t(balanceSidebarHide ? 'balanceSidebarHideHintOn' : 'balanceSidebarHideHintOff')
                  )
                ),
                R.createElement('button', {
                  type: 'button',
                  onClick: toggleBalanceSidebarHide,
                  style: btnStyleFor(balanceSidebarHide),
                }, t(balanceSidebarHide ? 'off' : 'on'))
              ]),
              row('balance-capsule-hover-hide', false, [
                R.createElement('span', { style: labelStyle },
                  t('balanceHoverHideRow') + t('sep') + stateOf(balanceHoverHide),
                  R.createElement('span', { style: hintStyle },
                    t(balanceHoverHide ? 'balanceHoverHideHintOn' : 'balanceHoverHideHintOff')
                  )
                ),
                R.createElement('button', {
                  type: 'button',
                  onClick: toggleBalanceHoverHide,
                  style: btnStyleFor(balanceHoverHide),
                }, t(balanceHoverHide ? 'off' : 'on'))
              ]),
              /* --- 渠道额度读数：右侧百分比显示已用 or 剩余 ---
                 The row lives directly under the capsule switch because it only
                 describes that capsule's credits mode; the select mirrors the
                 glass/renderer rows rather than a toggle, and the hint states
                 what changes (the right-hand slot) and what does not (the lead
                 figure always stays the remaining balance). */
              row('credit-display', false, [
                R.createElement('span', { style: labelStyle },
                  t('creditDisplayRow') + t('sep') + t(creditDisplay === 'used' ? 'creditDisplayUsed' : 'creditDisplayRemaining'),
                  R.createElement('span', { style: hintStyle },
                    t(creditDisplay === 'used' ? 'creditDisplayHintUsed' : 'creditDisplayHintRemaining')
                  )
                ),
                R.createElement('select', {
                  'aria-label': t('creditDisplayRow'), value: creditDisplay,
                  onChange: (event) => setCreditDisplayValue(event.target.value),
                  style: { color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-layer-1)',
                    border: '1px solid var(--dsw-alias-border-l2)', padding: '6px 10px' },
                }, CREDIT_DISPLAY_OPTIONS.map((value) => R.createElement('option', { key: value, value },
                  t(value === 'used' ? 'creditDisplayUsed' : 'creditDisplayRemaining'))))
              ]),
              ]),
            ]),
            /* --- 05 音频：两个生效槽位 + 两个预留槽位 ---
               Every row states WHEN it fires, because that is the whole contract
               of this feature; the two reserved rows say outright that they will
               not fire yet, so a switch that does nothing cannot read as broken. */
            R.createElement('div', { key: 'group-audio' }, [
              groupTitle('05', 'groupAudio', false),
              subSection('slots', 'subAudioSlots', stateOf(audioOn), [
              row('audio', false, [
                R.createElement('span', { style: labelStyle },
                  t('audioRow') + t('sep') + stateOf(audioOn),
                  R.createElement('span', { style: hintStyle },
                    t(audioOn ? 'audioHintOn' : 'audioHintOff')
                  )
                ),
                R.createElement('button', { type: 'button', onClick: toggleAudio, style: btnStyleFor(audioOn) }, t(audioOn ? 'audioOff' : 'audioOn'))
              ]),
              /* The boot row pairs two independent switches stacked on the right:
                 the sound's own on/off, and the loader's preview button. They are
                 separate switches because the loader can be on with no sound. */
              row('audio-boot', false, [
                R.createElement('span', { style: labelStyle },
                  t('audioBootRow') + t('sep') + stateOf(audioBoot),
                  R.createElement('span', { style: hintStyle }, t('audioBootHint'))
                ),
                R.createElement('span', { style: { display: 'flex', flexDirection: 'column', gap: '6px', flex: '0 0 auto', alignItems: 'stretch' } },
                  R.createElement('button', {
                    type: 'button', onClick: replayLoader,
                    style: btnStyleFor(false, !loaderOn || !enabled),
                    disabled: !loaderOn || !enabled,
                    title: loaderOn ? '' : t('loaderNeed'),
                  }, t('preview') + ' · ' + t('loaderRow')),
                  R.createElement('button', {
                    type: 'button', onClick: toggleAudioBoot,
                    style: btnStyleFor(audioBoot, !audioOn), disabled: !audioOn,
                    title: audioOn ? '' : t('audioNeedOn'),
                  }, t(audioBoot ? 'audioBootOff' : 'audioBootOn')),
                  audioUploadButton('boot'),
                  audioRestoreButton('boot')
                )
              ]),
              row('audio-start', false, [
                R.createElement('span', { style: labelStyle },
                  t('audioStartRow') + t('sep') + stateOf(audioStart),
                  R.createElement('span', { style: hintStyle }, t('audioStartHint'))
                ),
                R.createElement('span', { style: { display: 'flex', gap: '8px', flex: '0 0 auto', flexWrap: 'wrap', justifyContent: 'flex-end' } },
                  audioTestButton('turn-start', 'audioSlotStart'),
                  audioUploadButton('turn-start'),
                  audioRestoreButton('turn-start'),
                  R.createElement('button', {
                    type: 'button', onClick: toggleAudioStart,
                    style: btnStyleFor(audioStart, !audioOn), disabled: !audioOn,
                    title: audioOn ? '' : t('audioNeedOn'),
                  }, t(audioStart ? 'audioStartOff' : 'audioStartOn'))
                )
              ]),
              row('audio-done', false, [
                R.createElement('span', { style: labelStyle },
                  t('audioDoneRow') + t('sep') + stateOf(audioDone),
                  R.createElement('span', { style: hintStyle }, t('audioDoneHint'))
                ),
                R.createElement('span', { style: { display: 'flex', gap: '8px', flex: '0 0 auto', flexWrap: 'wrap', justifyContent: 'flex-end' } },
                  audioTestButton('turn-done', 'audioSlotDone'),
                  audioUploadButton('turn-done'),
                  audioRestoreButton('turn-done'),
                  R.createElement('button', {
                    type: 'button', onClick: toggleAudioDone,
                    style: btnStyleFor(audioDone, !audioOn), disabled: !audioOn,
                    title: audioOn ? '' : t('audioNeedOn'),
                  }, t(audioDone ? 'audioDoneOff' : 'audioDoneOn'))
                )
              ]),
              row('audio-human', true, [
                R.createElement('span', { style: labelStyle },
                  t('audioHumanOnlyRow') + t('sep') + t(audioHumanOnly ? 'audioHumanOnlyOn' : 'audioHumanOnlyOff'),
                  R.createElement('span', { style: hintStyle },
                    t(audioHumanOnly ? 'audioHumanOnlyHintOn' : 'audioHumanOnlyHintOff')
                  )
                ),
                R.createElement('button', {
                  type: 'button', onClick: toggleAudioHumanOnly,
                  style: btnStyleFor(audioHumanOnly, !audioOn), disabled: !audioOn,
                  title: audioOn ? '' : t('audioNeedOn'),
                }, t(audioHumanOnly ? 'audioHumanOnlyOff' : 'audioHumanOnlyOn'))
              ]),
              ]),
              subSection('sound', 'subAudioSound', String(audioVolume) + '%', [
              row('audio-volume', false, [
                R.createElement('span', { style: labelStyle },
                  t('audioVolumeRow') + t('sep') + String(audioVolume) + '%',
                  R.createElement('span', { style: hintStyle }, t('audioVolumeHint'))
                ),
                R.createElement('span', { style: { display: 'flex', alignItems: 'center', gap: '8px', flex: '0 0 auto' } },
                  R.createElement('input', {
                    type: 'range', min: 0, max: 100, step: 5,
                    'aria-label': t('audioVolumeRow'),
                    value: audioVolume,
                    disabled: !audioOn,
                    onChange: (event) => setAudioVolumeValue(Number(event.target.value)),
                    onMouseUp: () => { previewSlot('turn-done').then(showPreviewNote) },
                    style: { width: '140px', accentColor: enabled ? 'var(--edge-accent)' : undefined },
                  }),
                  R.createElement('span', { style: { ...labelStyle, minWidth: '38px', textAlign: 'right' } }, String(audioVolume) + '%')
                )
              ]),
              row('audio-source', false, [
                R.createElement('span', { style: labelStyle },
                  t('audioFileRow') + t('sep') + sourceSummary(),
                  R.createElement('span', { style: hintStyle, wordBreak: 'break-all' }, sourceDetail()),
                  soundNote === '' ? null : R.createElement('span', { style: hintStyle, color: 'var(--edge-accent)' }, soundNote)
                ),
                R.createElement('button', {
                  type: 'button', onClick: () => { setPreviewNote(''); refreshHostState() },
                  style: btnStyleFor(false),
                }, t('audioRefresh'))
              ]),
              row('audio-dir', true, [
                R.createElement('span', { style: labelStyle },
                  t('audioSoundDirRow') + t('sep') + (readAudioSoundDir() || t('audioSoundDirDefault')),
                  R.createElement('span', { style: hintStyle }, t('audioSoundDirHint'))
                ),
                R.createElement('span', { style: { display: 'flex', gap: '8px', flex: '0 0 auto' } },
                  R.createElement('input', {
                    type: 'text',
                    'aria-label': t('audioSoundDirRow'),
                    defaultValue: readAudioSoundDir(),
                    placeholder: t('audioSoundDirDefault'),
                    onKeyDown: (event) => { if (event.key === 'Enter') applySoundDir(event.target.value) },
                    onBlur: (event) => applySoundDir(event.target.value),
                    style: Object.assign({}, textFieldStyle, { width: '200px' }),
                  })
                )
              ]),
              ]),
              /* 预留槽位（需要你回应 / 出错）与诊断日志同节：三行都没有
                 主开关，行内的试听按钮与诊断开关就是这一节的全部。 */
              subSection('reserved', 'subAudioMeta', undefined, [
              row('audio-attention', false, [
                R.createElement('span', { style: labelStyle },
                  t('audioAttentionRow') + t('sep') + stateOf(audioTestReady()),
                  R.createElement('span', { style: hintStyle }, t('audioReservedHint'))
                ),
                R.createElement('span', { style: { display: 'flex', gap: '8px', flex: '0 0 auto', flexWrap: 'wrap', justifyContent: 'flex-end' } },
                  audioTestButton('attention', 'audioSlotAttention'),
                  audioUploadButton('attention'),
                  audioRestoreButton('attention')
                )
              ]),
              row('audio-fail', false, [
                R.createElement('span', { style: labelStyle },
                  t('audioTurnFailRow') + t('sep') + stateOf(audioTestReady()),
                  R.createElement('span', { style: hintStyle }, t('audioReservedHint'))
                ),
                R.createElement('span', { style: { display: 'flex', gap: '8px', flex: '0 0 auto', flexWrap: 'wrap', justifyContent: 'flex-end' } },
                  audioTestButton('turn-fail', 'audioSlotFail'),
                  audioUploadButton('turn-fail'),
                  audioRestoreButton('turn-fail')
                )
              ]),
              row('audio-diag', true, [
                R.createElement('span', { style: labelStyle },
                  t('audioDiagRow') + t('sep') + stateOf(audioDiag),
                  R.createElement('span', { style: hintStyle },
                    previewNote !== '' ? previewNote : t('audioDiagHint')
                  )
                ),
                R.createElement('button', { type: 'button', onClick: toggleAudioDiag, style: btnStyleFor(audioDiag) }, t(audioDiag ? 'audioDiagOff' : 'audioDiagOn'))
              ]),
              ]),
            ]),
          ])
        }
      )
      disposeRows.push(d)
      return d
    })
    }

    ctx.effect(() => () => {
      unmount()
      // Release the idempotency flag so a re-apply after this dispose can mount
      // the theme again; leaving it set killed the theme until a hard reload.
      // The build marker goes with it: a disposed page must look un-mounted to
      // the next apply() no matter which build performs it.
      if (typeof window !== 'undefined') {
        window.__dshThemeEndfieldApplied = false
        delete window.__dshThemeEndfieldBuild
      }
      if (watermarkObserver) watermarkObserver.disconnect()
      /* A deferred observer install may still be waiting on DOMContentLoaded when
         the run ends; drop the pending listener so a disposed run is not wired
         back into the page. removeEventListener is a no-op when it never fired
         or already ran ({ once }), so both branches are safe. */
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('DOMContentLoaded', watermarkObserverLate)
        document.removeEventListener('DOMContentLoaded', contourSchemeObserverLate)
        // The boot loader's pre-body deferral too: a dead run must not be wired
        // back in to mount an unstyled plate.
        if (loaderDomReadyPending !== null) {
          document.removeEventListener('DOMContentLoaded', loaderDomReadyPending)
          loaderDomReadyPending = null
        }
      }
      if (watermarkRaf !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(watermarkRaf)
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('resize', onWatermarkResize)
      if (watermarkEl && watermarkEl.parentNode) watermarkEl.parentNode.removeChild(watermarkEl)
      if (contourScrollTimer !== null && typeof clearTimeout === 'function') clearTimeout(contourScrollTimer)
      contourScrollTimer = null
      contourScrollPaused = false
      // Both scroll listeners went on in capture mode, so both have to come off the
      // same way — dropping only 'scroll' leaks a scrollend listener per plugin run.
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('scroll', onContourScrollEvent, true)
        window.removeEventListener('scrollend', onContourScrollEndEvent, true)
      }
      // The plate owns a rAF handle and a fixed DOM node; both must go with the run.
      destroyLoader()
      // The contour layer owns a rAF handle, a ResizeObserver, a MutationObserver
      // and two canvases — every one of them has to go with the run.
      contourTeardown()
      if (contourSchemeObserver) contourSchemeObserver.disconnect()
      /* The announcement feature owns two store subscriptions, a retry timeout and
         a hide timeout, all of which outlive the DOM node — unmount() covers the
         switched-off path, but a fiber unload while the theme is ON must release
         them here too, or the callbacks keep firing against a dead run. */
      thunderStopWatch()
      destroyThunder()
      // Same reason as the announcement watcher: a poll that outlives its fiber
      // keeps POSTing against a dead run.
      stopAudioAttentionWatch()
      // Same reason: the capsule owns a 60s balance poll and a fixed DOM node,
      // both of which must go with the run.
      destroyBalanceCapsule()
      disposeSettings()
    })
  }

		exports.name = "dsh-theme-endfield";
		exports.inject = ["theme"];
		exports.apply = apply;
		/* The attention markers are attached by apply() itself (they are declared in
		   its scope) and read by test/audio-attention-watch.test.js, which asserts
		   they stay semantic: a hashed module class would rot on an upstream rebuild
		   and the watcher would just stop matching, with no error anywhere. */
		return module.exports;
	}
});
