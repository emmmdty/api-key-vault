/* --------------------------------------------------------------------------
   API Key Vault — 前端逻辑（解锁时自动检查一次连接，其余时间本地运行）
   -------------------------------------------------------------------------- */

(() => {
  'use strict';

  const ICONS = {
    key: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9"/><path d="m17 6 2 2"/><path d="m14 9 2 2"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="16" r="1.2" fill="currentColor" stroke="none"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m6 6 1 14h10l1-14"/><path d="M10 11v5M14 11v5"/></svg>`,
    copy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12Z"/><circle cx="12" cy="12" r="3"/></svg>`,
    eyeOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 3 18 18"/><path d="M10.6 5.2A11.7 11.7 0 0 1 12 5c7 0 11 7 11 7a19.8 19.8 0 0 1-3.1 4"/><path d="M6.2 6.2A19.8 19.8 0 0 0 1 12s4 7 11 7a10.9 10.9 0 0 0 4.9-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>`,
    x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4.5 4.5L19 6.5"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7.5-3.6 7.5-9.3V5.6L12 2.8 4.5 5.6v6.1C4.5 17.4 12 21 12 21Z"/><path d="m8.9 11.7 2.1 2.1 4.2-4.2"/></svg>`,
    chevronRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>`,
    arrowRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`,
    external: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>`,
    folder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg>`,
    download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>`,
    upload: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/></svg>`,
    database: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/></svg>`,
    alert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`,
    info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/></svg>`,
    keyboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h.01M18 14h.01M9 14h6"/></svg>`,
    activity: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2-7 4 14 2-7h6"/></svg>`,
    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
    user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>`,
    globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 3.8 5.8 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.8-3.8-9S9.5 5.6 12 3Z"/></svg>`,
    file: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h6"/></svg>`,
    dots: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>`
  };

  function icon(name, size = 18) {
    const body = ICONS[name] || '';
    return body.replace('<svg ', `<svg width="${size}" height="${size}" `);
  }

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const state = {
    initialized: false,
    booted: false,
    screen: 'loading',
    authMode: 'login',
    entries: [],
    selectedId: null,
    query: '',
    activeTag: null,
    hint: '',
    dataPath: '',
    version: '1.0.0',
    clipboardSeconds: 30,
    idleSeconds: 300,
    modal: null,
    previousFocus: null,
    lastTouch: 0,
    booting: false,
    privacyMode: false,
    testResults: {},
    batchTesting: false,
    batchCancel: false,
    healthChecked: false,
    healthChecking: false,
    healthDone: 0,
    healthTotal: 0,
    autoCheckPending: false,
    pendingHealthModal: null,
    listWidth: 332
  };

  let els = {};
  let sessionTimer = null;

  const AVATAR_PALETTES = [
    ['#E4E9E1', '#35513F'],
    ['#EAE3D6', '#6B4F2E'],
    ['#E3E7EA', '#3E515E'],
    ['#F0E4DE', '#7A4638'],
    ['#E8E5EF', '#4C456A'],
    ['#E6E6E0', '#4A4D45'],
    ['#DFE9E6', '#2F5A52'],
    ['#EFE7D9', '#5A4A2C']
  ];

  const PROVIDER_GROUPS = ['国内', '国外'];
  const REGION_TAGS = ['国内', '国外'];
  const LIST_WIDTH_DEFAULT = 332;
  const LIST_WIDTH_MIN = 280;
  const LIST_WIDTH_MAX = 480;

  const PROVIDERS = [
    {
      id: 'minimax',
      group: '国内',
      label: 'MiniMax',
      service: 'MiniMax',
      defaultPlan: 'm-plan-cn',
      plans: [
        {
          id: 'm-plan-cn',
          label: 'M Plan · 国内',
          name: 'MiniMax M Plan（国内）',
          url: 'https://platform.minimax.cn/console/plan',
          base_url: 'https://api.minimax.cn/anthropic',
          tags: ['国内', '订阅'],
          notes: 'M Plan 订阅 Key，与按量付费 Key 不通用；档位 Go / Explore / Build / Scale。\nOpenAI 兼容地址：https://api.minimax.cn/v1'
        },
        {
          id: 'm-plan-global',
          label: 'M Plan · 国际',
          name: 'MiniMax M Plan（国际）',
          url: 'https://platform.minimax.io/console/plan',
          base_url: 'https://api.minimax.io/anthropic',
          tags: ['国外', '订阅'],
          notes: 'M Plan 订阅 Key，与按量付费 Key 不通用；档位 Go / Explore / Build / Scale。\nOpenAI 兼容地址：https://api.minimax.io/v1'
        },
        {
          id: 'api-cn',
          label: 'API 按量付费 · 国内',
          name: 'MiniMax API（国内 · 按量）',
          url: 'https://platform.minimax.cn/user-center/basic-information/interface-key',
          base_url: 'https://api.minimax.cn/v1',
          tags: ['国内', '按量'],
          notes: '按量付费 API Key；OpenAI 兼容。\nAnthropic 兼容地址：https://api.minimax.cn/anthropic'
        },
        {
          id: 'api-global',
          label: 'API 按量付费 · 国际',
          name: 'MiniMax API（国际 · 按量）',
          url: 'https://platform.minimax.io/user-center/basic-information/interface-key',
          base_url: 'https://api.minimax.io/v1',
          tags: ['国外', '按量'],
          notes: '按量付费 API Key；OpenAI 兼容。\nAnthropic 兼容地址：https://api.minimax.io/anthropic'
        }
      ]
    },
    {
      id: 'glm',
      group: '国内',
      label: '智谱 GLM / Z.ai',
      service: '智谱 AI',
      defaultPlan: 'coding-cn',
      plans: [
        {
          id: 'coding-cn',
          label: 'GLM Coding Plan · 国内',
          name: 'GLM Coding Plan（国内）',
          url: 'https://bigmodel.cn/apikey/coding-plan-per',
          base_url: 'https://open.bigmodel.cn/api/anthropic',
          tags: ['国内', '订阅'],
          notes: 'GLM Coding Plan 订阅 Key，与标准 API Key 不通用；档位 Lite / Pro / Max。\n套餐页：https://bigmodel.cn/glm-coding'
        },
        {
          id: 'coding-global',
          label: 'GLM Coding Plan · 国际',
          name: 'GLM Coding Plan（国际）',
          url: 'https://z.ai/manage-apikey/apikey-list',
          base_url: 'https://api.z.ai/api/anthropic',
          tags: ['国外', '订阅'],
          notes: 'Z.ai 的 GLM Coding Plan 订阅 Key；档位 Lite / Pro / Max。\n套餐页：https://z.ai/subscribe'
        },
        {
          id: 'api-cn',
          label: '标准 API · 国内',
          name: '智谱 GLM API（国内 · 按量）',
          url: 'https://open.bigmodel.cn/usercenter/apikeys',
          base_url: 'https://open.bigmodel.cn/api/paas/v4',
          tags: ['国内', '按量'],
          notes: '标准按量付费 API；OpenAI 兼容。\nCoding Plan 的 Key 不能用于这里。'
        },
        {
          id: 'api-global',
          label: '标准 API · 国际',
          name: 'Z.ai GLM API（国际 · 按量）',
          url: 'https://z.ai/manage-apikey/apikey-list',
          base_url: 'https://api.z.ai/api/paas/v4',
          tags: ['国外', '按量'],
          notes: 'Z.ai 标准按量付费 API；OpenAI 兼容。'
        }
      ]
    },
    {
      id: 'kimi',
      group: '国内',
      label: 'Kimi / Moonshot',
      service: 'Moonshot AI',
      defaultPlan: 'code-cn',
      plans: [
        {
          id: 'code-cn',
          label: 'Kimi Code · 国内',
          name: 'Kimi Code Plan（国内）',
          url: 'https://www.kimi.com/code/console',
          base_url: 'https://api.kimi.com/coding/',
          tags: ['国内', '订阅'],
          notes: 'Kimi 会员订阅 Key（sk-kimi- 开头），与开放平台 API Key 不通用。\nAnthropic 兼容，Claude Code 可直接使用。'
        },
        {
          id: 'code-global',
          label: 'Kimi Code · 国际',
          name: 'Kimi Code Plan（国际）',
          url: 'https://www.kimi.com/code/console',
          base_url: 'https://api.kimi.ai/coding/',
          tags: ['国外', '订阅'],
          notes: 'Kimi Code 海外端点；订阅 Key 与国内站、开放平台 API Key 都不通用。\nAnthropic 兼容。'
        },
        {
          id: 'api-cn',
          label: '开放平台 API · 国内',
          name: 'Kimi 开放平台 API（国内 · 按量）',
          url: 'https://platform.kimi.com/console/api-keys',
          base_url: 'https://api.moonshot.cn/v1',
          tags: ['国内', '按量'],
          notes: '按量付费 API；OpenAI 兼容。\nAnthropic 兼容地址：https://api.moonshot.cn/anthropic'
        },
        {
          id: 'api-global',
          label: '开放平台 API · 国际',
          name: 'Kimi 开放平台 API（国际 · 按量）',
          url: 'https://platform.kimi.ai/console/api-keys',
          base_url: 'https://api.moonshot.ai/v1',
          tags: ['国外', '按量'],
          notes: '国际站按量付费 API；OpenAI 兼容。\nAnthropic 兼容地址：https://api.moonshot.ai/anthropic'
        }
      ]
    },
    {
      id: 'qwen',
      group: '国内',
      label: '通义千问 / 百炼',
      service: '阿里云百炼',
      defaultPlan: 'token-plan-cn',
      plans: [
        {
          id: 'token-plan-cn',
          label: 'Token Plan · 国内',
          name: '阿里云百炼 Token Plan（国内）',
          url: 'https://bailian.console.aliyun.com/cn-beijing/subscription/token-plan/personal',
          base_url: 'https://coding.dashscope.aliyuncs.com/v1',
          tags: ['国内', '订阅'],
          notes: 'Token Plan（Credits）；Key 前缀 sk-sp-。旧版 Coding Plan 使用同一域名。\nAnthropic 兼容：https://coding.dashscope.aliyuncs.com/apps/anthropic'
        },
        {
          id: 'coding-intl',
          label: 'Coding Plan · 国际',
          name: '阿里云百炼 Coding Plan（国际）',
          url: 'https://modelstudio.console.alibabacloud.com/',
          base_url: 'https://coding-intl.dashscope.aliyuncs.com/v1',
          tags: ['国外', '订阅'],
          notes: '国际站 Coding Plan；Key 与国内站不通用。\nAnthropic 兼容：https://coding-intl.dashscope.aliyuncs.com/apps/anthropic'
        },
        {
          id: 'api-cn',
          label: '按量付费 API · 国内',
          name: '通义千问 API（国内 · 按量）',
          url: 'https://bailian.console.aliyun.com/',
          base_url: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
          tags: ['国内', '按量'],
          notes: '百炼按量付费 API；OpenAI 兼容。\n套餐 Key（sk-sp-）不能用于这里。'
        },
        {
          id: 'api-intl',
          label: '按量付费 API · 国际',
          name: '通义千问 API（国际 · 按量）',
          url: 'https://modelstudio.console.alibabacloud.com/',
          base_url: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
          tags: ['国外', '按量'],
          notes: 'Model Studio 国际站按量付费；OpenAI 兼容。Key 与国际站绑定。'
        }
      ]
    },
    {
      id: 'deepseek',
      group: '国内',
      label: 'DeepSeek',
      service: 'DeepSeek',
      defaultPlan: 'api',
      plans: [
        {
          id: 'api',
          label: 'API 按量付费',
          name: 'DeepSeek API（按量）',
          url: 'https://platform.deepseek.com/api_keys',
          base_url: 'https://api.deepseek.com/v1',
          tags: ['国内', '按量'],
          notes: 'OpenAI 兼容；按 Token 计费，暂无独立的 Coding Plan 订阅。'
        }
      ]
    },
    {
      id: 'qianfan',
      group: '国内',
      label: '百度千帆',
      service: '百度千帆',
      defaultPlan: 'token-plan',
      plans: [
        {
          id: 'token-plan',
          label: 'Token Plan 个人版',
          name: '百度千帆 Token Plan（个人版）',
          url: 'https://console.bce.baidu.com/qianfan/resource/token-plan',
          base_url: 'https://qianfan.baidubce.com/v2/tokenplan/personal',
          tags: ['国内', '订阅'],
          notes: 'Token Plan 个人版专属 Key；档位 Mini / Lite / Pro / Max。\nAnthropic 兼容：https://qianfan.baidubce.com/anthropic/tokenplan/personal'
        },
        {
          id: 'coding-plan',
          label: 'Coding Plan（旧版）',
          name: '百度千帆 Coding Plan（旧版）',
          url: 'https://console.bce.baidu.com/qianfan/resource/subscribe',
          base_url: 'https://qianfan.baidubce.com/v2/coding',
          tags: ['国内', '订阅'],
          notes: '旧版 Coding Plan，已停止新购；存量用户仍可使用。\nAnthropic 兼容：https://qianfan.baidubce.com/anthropic/coding'
        },
        {
          id: 'api',
          label: 'API 按量付费',
          name: '百度千帆 API（按量）',
          url: 'https://console.bce.baidu.com/qianfan/',
          base_url: 'https://qianfan.baidubce.com/v2',
          tags: ['国内', '按量'],
          notes: '常规千帆 MaaS API；OpenAI 兼容。'
        }
      ]
    },
    {
      id: 'volcengine',
      group: '国内',
      label: '火山方舟 / 豆包',
      service: '火山方舟',
      defaultPlan: 'coding-plan',
      plans: [
        {
          id: 'coding-plan',
          label: 'Coding Plan',
          name: '火山方舟 Coding Plan',
          url: 'https://console.volcengine.com/ark',
          base_url: 'https://ark.cn-beijing.volces.com/api/coding',
          tags: ['国内', '订阅'],
          notes: 'Coding Plan 专属 Key；档位 Lite / Pro。\nOpenAI 兼容：https://ark.cn-beijing.volces.com/api/coding/v3\n套餐页：https://www.volcengine.com/activity/codingplan'
        },
        {
          id: 'api-cn',
          label: 'API 按量付费 · 国内',
          name: '火山方舟 API（国内 · 按量）',
          url: 'https://console.volcengine.com/ark',
          base_url: 'https://ark.cn-beijing.volces.com/api/v3',
          tags: ['国内', '按量'],
          notes: '方舟数据面 API；OpenAI 兼容。Coding Plan 的 Key 不能用于这里。'
        },
        {
          id: 'api-global',
          label: 'API 按量付费 · 国际',
          name: 'BytePlus ModelArk API（国际 · 按量）',
          url: 'https://console.byteplus.com/ark',
          base_url: 'https://ark.ap-southeast.bytepluses.com/api/v3',
          tags: ['国外', '按量'],
          notes: 'BytePlus ModelArk 国际站；Key 与火山引擎国内站不通用。'
        }
      ]
    },
    {
      id: 'tencent',
      group: '国内',
      label: '腾讯云 TokenHub',
      service: '腾讯云',
      defaultPlan: 'token-plan',
      plans: [
        {
          id: 'token-plan',
          label: 'Token Plan（通用 / Hy）',
          name: '腾讯云 Token Plan',
          url: 'https://console.cloud.tencent.com/tokenhub/tokenplan/common',
          base_url: 'https://tokenhub.tencentmaas.com/plan/v3',
          tags: ['国内', '订阅'],
          notes: '通用 Token Plan 与 Hy Token Plan 共用同一 Key / URL。\nAnthropic 兼容：https://tokenhub.tencentmaas.com/plan/anthropic'
        },
        {
          id: 'coding-plan',
          label: 'Coding Plan（旧版）',
          name: '腾讯云 Coding Plan（旧版）',
          url: 'https://console.cloud.tencent.com/tokenhub/codingplan',
          base_url: 'https://api.lkeap.cloud.tencent.com/coding/v3',
          tags: ['国内', '订阅'],
          notes: '旧版 Coding Plan；档位 Lite / Pro。\nAnthropic 兼容：https://api.lkeap.cloud.tencent.com/coding/anthropic'
        },
        {
          id: 'api',
          label: '混元 API 按量付费',
          name: '腾讯混元 API（按量）',
          url: 'https://console.cloud.tencent.com/hunyuan/api-key',
          base_url: 'https://api.hunyuan.cloud.tencent.com/v1',
          tags: ['国内', '按量'],
          notes: '混元按量付费 API；OpenAI 兼容。新项目也可使用 TokenHub 的 /v1 端点。'
        }
      ]
    },
    {
      id: 'xfyun',
      group: '国内',
      label: '讯飞星辰 / 星火',
      service: '讯飞星辰 MaaS',
      defaultPlan: 'astron',
      plans: [
        {
          id: 'astron',
          label: 'Astron Coding Plan',
          name: '讯飞星辰 Astron Coding Plan',
          url: 'https://maas.xfyun.cn/packageSubscription',
          base_url: 'https://maas-coding-api.cn-huabei-1.xf-yun.com/anthropic',
          tags: ['国内', '订阅'],
          notes: 'Astron Coding Plan 专属 Key；档位高效版 / 速通版。\nOpenAI 兼容：https://maas-coding-api.cn-huabei-1.xf-yun.com/v2'
        },
        {
          id: 'spark-api',
          label: '星火 API 按量付费',
          name: '讯飞星火 API（按量）',
          url: 'https://console.xfyun.cn/services/cbm',
          base_url: 'https://spark-api-open.xf-yun.com/v1',
          tags: ['国内', '按量'],
          notes: 'OpenAI 兼容；使用控制台生成的 APIPassword 作为 Bearer Token。'
        }
      ]
    },
    {
      id: 'stepfun',
      group: '国内',
      label: '阶跃星辰 StepFun',
      service: '阶跃星辰',
      defaultPlan: 'step-plan-cn',
      plans: [
        {
          id: 'step-plan-cn',
          label: 'Step Plan · 国内',
          name: '阶跃星辰 Step Plan（国内）',
          url: 'https://platform.stepfun.com/interface-key',
          base_url: 'https://api.stepfun.com/step_plan',
          tags: ['国内', '订阅'],
          notes: 'Step Plan 订阅额度，与按量 API 不通用；档位 Flash Mini / Plus / Pro / Max。\nOpenAI 兼容：https://api.stepfun.com/step_plan/v1'
        },
        {
          id: 'step-plan-global',
          label: 'Step Plan · 国际',
          name: '阶跃星辰 Step Plan（国际）',
          url: 'https://platform.stepfun.ai/interface-key',
          base_url: 'https://api.stepfun.ai/step_plan',
          tags: ['国外', '订阅'],
          notes: '国际站 Step Plan；Key 与国内站不通用。\nOpenAI 兼容：https://api.stepfun.ai/step_plan/v1'
        },
        {
          id: 'api-cn',
          label: 'API 按量付费 · 国内',
          name: 'StepFun API（国内 · 按量）',
          url: 'https://platform.stepfun.com/interface-key',
          base_url: 'https://api.stepfun.com/v1',
          tags: ['国内', '按量'],
          notes: '按量付费 API；OpenAI 兼容。'
        },
        {
          id: 'api-global',
          label: 'API 按量付费 · 国际',
          name: 'StepFun API（国际 · 按量）',
          url: 'https://platform.stepfun.ai/interface-key',
          base_url: 'https://api.stepfun.ai/v1',
          tags: ['国外', '按量'],
          notes: '国际站按量付费 API；OpenAI 兼容。'
        }
      ]
    },
    {
      id: 'siliconflow',
      group: '国内',
      label: '硅基流动',
      service: 'SiliconFlow',
      defaultPlan: 'api',
      plans: [
        {
          id: 'api',
          label: 'API 按量付费',
          name: '硅基流动 API（按量）',
          url: 'https://cloud.siliconflow.cn/account/ak',
          base_url: 'https://api.siliconflow.cn/v1',
          tags: ['国内', '按量'],
          notes: 'OpenAI 兼容；按量付费，无订阅套餐。'
        }
      ]
    },
    {
      id: 'sensenova',
      group: '国内',
      label: '商汤日日新',
      service: '商汤科技',
      defaultPlan: 'token-plan',
      plans: [
        {
          id: 'token-plan',
          label: 'Token Plan（公测）',
          name: '商汤日日新 Token Plan（公测）',
          url: 'https://platform.sensenova.cn/console',
          base_url: 'https://token.sensenova.cn/v1',
          tags: ['国内', '订阅'],
          notes: 'Token Plan 公测额度；OpenAI 兼容。Key 与标准按量 API 不通用。'
        },
        {
          id: 'api',
          label: 'API 按量付费',
          name: '商汤日日新 API（按量）',
          url: 'https://platform.sensenova.cn/console',
          base_url: 'https://api.sensenova.cn/compatible-mode/v1',
          tags: ['国内', '按量'],
          notes: 'OpenAI 兼容；按量付费。'
        }
      ]
    },
    {
      id: 'baichuan',
      group: '国内',
      label: '百川智能',
      service: '百川智能',
      defaultPlan: 'api',
      plans: [
        {
          id: 'api',
          label: 'API 按量付费',
          name: '百川智能 API（按量）',
          url: 'https://platform.baichuan-ai.com/console/apikey',
          base_url: 'https://api.baichuan-ai.com/v1',
          tags: ['国内', '按量'],
          notes: 'OpenAI 兼容；按量付费。'
        }
      ]
    },
    {
      id: 'opencode-go',
      group: '国外',
      label: 'OpenCode Go',
      service: 'OpenCode',
      defaultPlan: 'go',
      plans: [
        {
          id: 'go',
          label: 'Go / Go Plus / Go Teams',
          name: 'OpenCode Go',
          url: 'https://opencode.ai/console/go',
          base_url: 'https://opencode.ai/inference/go/openai/v1',
          base_url_anthropic: 'https://opencode.ai/inference/go/anthropic',
          tags: ['国外', '订阅'],
          notes: 'OpenCode Go：Go $10/月、Go Plus $40/月、Go Teams $20/人/月（2 人起）。Key 以 oc_sk_ 开头。\n额度窗口：5 小时 / 周 / 月。Usage：https://opencode.ai/inference/go/v1/usage'
        },
        {
          id: 'console',
          label: 'Console 按量付费',
          name: 'OpenCode Console（按量）',
          url: 'https://opencode.ai/console',
          base_url: 'https://opencode.ai/inference/openai/v1',
          base_url_anthropic: 'https://opencode.ai/inference/anthropic',
          tags: ['国外', '按量'],
          notes: 'OpenCode Console 按量付费；OpenAI / Anthropic 兼容。'
        }
      ]
    },
    {
      id: 'openai',
      group: '国外',
      label: 'OpenAI',
      service: 'OpenAI',
      defaultPlan: 'api',
      plans: [
        {
          id: 'api',
          label: 'API 按量付费',
          name: 'OpenAI API（按量）',
          url: 'https://platform.openai.com/api-keys',
          base_url: 'https://api.openai.com/v1',
          tags: ['国外', '按量'],
          notes: '标准 OpenAI API；ChatGPT Plus / Pro 订阅不含 API 额度。'
        }
      ]
    },
    {
      id: 'anthropic',
      group: '国外',
      label: 'Anthropic Claude',
      service: 'Anthropic',
      defaultPlan: 'api',
      plans: [
        {
          id: 'api',
          label: 'API 按量付费',
          name: 'Anthropic Claude API（按量）',
          url: 'https://console.anthropic.com/settings/keys',
          base_url: 'https://api.anthropic.com/v1',
          tags: ['国外', '按量'],
          notes: 'Claude API；Claude Pro / Max 是账号订阅，不是 API Key。'
        }
      ]
    },
    {
      id: 'gemini',
      group: '国外',
      label: 'Google Gemini',
      service: 'Google AI Studio',
      defaultPlan: 'api',
      plans: [
        {
          id: 'api',
          label: 'API 按量付费',
          name: 'Google Gemini API（按量）',
          url: 'https://aistudio.google.com/apikey',
          base_url: 'https://generativelanguage.googleapis.com/v1beta/openai/',
          tags: ['国外', '按量'],
          notes: 'OpenAI 兼容地址；原生 Gemini API：https://generativelanguage.googleapis.com/v1beta'
        }
      ]
    },
    {
      id: 'xai',
      group: '国外',
      label: 'xAI Grok',
      service: 'xAI',
      defaultPlan: 'api',
      plans: [
        {
          id: 'api',
          label: 'API 按量付费',
          name: 'xAI Grok API（按量）',
          url: 'https://console.x.ai/',
          base_url: 'https://api.x.ai/v1',
          tags: ['国外', '按量'],
          notes: 'OpenAI 兼容；按量付费。'
        }
      ]
    },
    {
      id: 'mistral',
      group: '国外',
      label: 'Mistral AI',
      service: 'Mistral AI',
      defaultPlan: 'api',
      plans: [
        {
          id: 'api',
          label: 'API 按量付费',
          name: 'Mistral AI API（按量）',
          url: 'https://console.mistral.ai/api-keys',
          base_url: 'https://api.mistral.ai/v1',
          tags: ['国外', '按量'],
          notes: 'OpenAI 兼容；按量付费。'
        }
      ]
    },
    {
      id: 'cohere',
      group: '国外',
      label: 'Cohere',
      service: 'Cohere',
      defaultPlan: 'api',
      plans: [
        {
          id: 'api',
          label: 'API 按量付费',
          name: 'Cohere API（按量）',
          url: 'https://dashboard.cohere.com/api-keys',
          base_url: 'https://api.cohere.com/compatibility/v1',
          tags: ['国外', '按量'],
          notes: 'OpenAI 兼容地址；原生 API：https://api.cohere.com/v2'
        }
      ]
    },
    {
      id: 'groq',
      group: '国外',
      label: 'Groq',
      service: 'Groq',
      defaultPlan: 'api',
      plans: [
        {
          id: 'api',
          label: 'API 按量付费',
          name: 'Groq API（按量）',
          url: 'https://console.groq.com/keys',
          base_url: 'https://api.groq.com/openai/v1',
          tags: ['国外', '按量'],
          notes: 'OpenAI 兼容；按量付费。'
        }
      ]
    },
    {
      id: 'openrouter',
      group: '国外',
      label: 'OpenRouter',
      service: 'OpenRouter',
      defaultPlan: 'api',
      plans: [
        {
          id: 'api',
          label: 'API 按量付费',
          name: 'OpenRouter API（按量）',
          url: 'https://openrouter.ai/keys',
          base_url: 'https://openrouter.ai/api/v1',
          tags: ['国外', '按量'],
          notes: '聚合多家模型；OpenAI 兼容，按量付费。'
        }
      ]
    },
    {
      id: 'together',
      group: '国外',
      label: 'Together AI',
      service: 'Together AI',
      defaultPlan: 'api',
      plans: [
        {
          id: 'api',
          label: 'API 按量付费',
          name: 'Together AI API（按量）',
          url: 'https://api.together.ai/settings/api-keys',
          base_url: 'https://api.together.xyz/v1',
          tags: ['国外', '按量'],
          notes: 'OpenAI 兼容；按量付费。'
        }
      ]
    },
    {
      id: 'perplexity',
      group: '国外',
      label: 'Perplexity',
      service: 'Perplexity',
      defaultPlan: 'api',
      plans: [
        {
          id: 'api',
          label: 'API 按量付费',
          name: 'Perplexity API（按量）',
          url: 'https://www.perplexity.ai/settings/api',
          base_url: 'https://api.perplexity.ai',
          tags: ['国外', '按量'],
          notes: 'OpenAI 兼容；Pro 订阅不含 API 额度。'
        }
      ]
    },
    {
      id: 'azure-openai',
      group: '国外',
      label: 'Azure OpenAI',
      service: 'Microsoft Azure',
      defaultPlan: 'api',
      plans: [
        {
          id: 'api',
          label: 'API 按量付费',
          name: 'Azure OpenAI API（按量）',
          url: 'https://ai.azure.com/',
          base_url: 'https://YOUR-RESOURCE.openai.azure.com/openai/v1',
          tags: ['国外', '按量'],
          notes: '把 YOUR-RESOURCE 换成你的 Azure 资源名；不同资源、不同区域的端点不同。'
        }
      ]
    }
  ];

  const BASE_URL_PAIRS = {
    'minimax:m-plan-cn': { openai: 'https://api.minimax.cn/v1', anthropic: 'https://api.minimax.cn/anthropic' },
    'minimax:m-plan-global': { openai: 'https://api.minimax.io/v1', anthropic: 'https://api.minimax.io/anthropic' },
    'minimax:api-cn': { openai: 'https://api.minimax.cn/v1', anthropic: 'https://api.minimax.cn/anthropic' },
    'minimax:api-global': { openai: 'https://api.minimax.io/v1', anthropic: 'https://api.minimax.io/anthropic' },
    'glm:coding-cn': { openai: 'https://open.bigmodel.cn/api/coding/paas/v4', anthropic: 'https://open.bigmodel.cn/api/anthropic' },
    'glm:coding-global': { openai: 'https://api.z.ai/api/coding/paas/v4', anthropic: 'https://api.z.ai/api/anthropic' },
    'glm:api-cn': { openai: 'https://open.bigmodel.cn/api/paas/v4', anthropic: 'https://open.bigmodel.cn/api/anthropic' },
    'glm:api-global': { openai: 'https://api.z.ai/api/paas/v4', anthropic: 'https://api.z.ai/api/anthropic' },
    'kimi:code-cn': { openai: 'https://api.kimi.com/coding/v1', anthropic: 'https://api.kimi.com/coding/' },
    'kimi:code-global': { openai: 'https://api.kimi.ai/coding/v1', anthropic: 'https://api.kimi.ai/coding/' },
    'kimi:api-cn': { openai: 'https://api.moonshot.cn/v1', anthropic: 'https://api.moonshot.cn/anthropic' },
    'kimi:api-global': { openai: 'https://api.moonshot.ai/v1', anthropic: 'https://api.moonshot.ai/anthropic' },
    'qwen:token-plan-cn': { openai: 'https://coding.dashscope.aliyuncs.com/v1', anthropic: 'https://coding.dashscope.aliyuncs.com/apps/anthropic' },
    'qwen:coding-intl': { openai: 'https://coding-intl.dashscope.aliyuncs.com/v1', anthropic: 'https://coding-intl.dashscope.aliyuncs.com/apps/anthropic' },
    'deepseek:api': { openai: 'https://api.deepseek.com/v1', anthropic: 'https://api.deepseek.com/anthropic' },
    'qianfan:token-plan': { openai: 'https://qianfan.baidubce.com/v2/tokenplan/personal', anthropic: 'https://qianfan.baidubce.com/anthropic/tokenplan/personal' },
    'qianfan:coding-plan': { openai: 'https://qianfan.baidubce.com/v2/coding', anthropic: 'https://qianfan.baidubce.com/anthropic/coding' },
    'volcengine:coding-plan': { openai: 'https://ark.cn-beijing.volces.com/api/coding/v3', anthropic: 'https://ark.cn-beijing.volces.com/api/coding' },
    'tencent:token-plan': { openai: 'https://tokenhub.tencentmaas.com/plan/v3', anthropic: 'https://tokenhub.tencentmaas.com/plan/anthropic' },
    'tencent:coding-plan': { openai: 'https://api.lkeap.cloud.tencent.com/coding/v3', anthropic: 'https://api.lkeap.cloud.tencent.com/coding/anthropic' },
    'xfyun:astron': { openai: 'https://maas-coding-api.cn-huabei-1.xf-yun.com/v2', anthropic: 'https://maas-coding-api.cn-huabei-1.xf-yun.com/anthropic' },
    'stepfun:step-plan-cn': { openai: 'https://api.stepfun.com/step_plan/v1', anthropic: 'https://api.stepfun.com/step_plan' },
    'stepfun:step-plan-global': { openai: 'https://api.stepfun.ai/step_plan/v1', anthropic: 'https://api.stepfun.ai/step_plan' },
    'stepfun:api-cn': { openai: 'https://api.stepfun.com/v1', anthropic: 'https://api.stepfun.com' },
    'stepfun:api-global': { openai: 'https://api.stepfun.ai/v1', anthropic: 'https://api.stepfun.ai' },
    'siliconflow:api': { openai: 'https://api.siliconflow.cn/v1', anthropic: 'https://api.siliconflow.cn/' },
    'opencode-go:go': { openai: 'https://opencode.ai/inference/go/openai/v1', anthropic: 'https://opencode.ai/inference/go/anthropic' },
    'opencode-go:console': { openai: 'https://opencode.ai/inference/openai/v1', anthropic: 'https://opencode.ai/inference/anthropic' },
    'anthropic:api': { openai: 'https://api.anthropic.com/v1/', anthropic: 'https://api.anthropic.com/v1' }
  };

  const CUSTOM_PROVIDERS_KEY = 'apikey-vault.custom-providers.v1';
  let customProviders = loadCustomProviders();

  function loadCustomProviders() {
    try {
      const raw = localStorage.getItem(CUSTOM_PROVIDERS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (provider) =>
          provider &&
          typeof provider.id === 'string' &&
          Array.isArray(provider.plans) &&
          provider.plans.length > 0
      );
    } catch (error) {
      return [];
    }
  }

  function saveCustomProviders() {
    try {
      localStorage.setItem(CUSTOM_PROVIDERS_KEY, JSON.stringify(customProviders));
    } catch (error) {
      /* ignore */
    }
  }

  function allProviders() {
    return PROVIDERS.concat(customProviders);
  }

  function saveCustomProviderFromForm(form) {
    const name = $('#entry-name', form)?.value.trim() || '';
    const service = $('#entry-service', form)?.value.trim() || '';
    if (!name && !service) return '';
    const label = service || name;
    const baseUrls = {
      openai: $('#entry-base-url', form)?.value.trim() || '',
      anthropic: $('#entry-base-url-anthropic', form)?.value.trim() || ''
    };
    const plan = {
      id: 'custom',
      label: '自定义',
      name: name || label,
      url: $('#entry-url', form)?.value.trim() || '',
      base_url: baseUrls.openai,
      base_url_anthropic: baseUrls.anthropic,
      tags: parseTags($('#entry-tags', form)?.value || ''),
      notes: $('#entry-notes', form)?.value || ''
    };
    const existing = customProviders.find(
      (provider) => provider.label === label && provider.service === (service || label)
    );
    if (existing) {
      existing.plans = [plan];
      existing.defaultPlan = 'custom';
      saveCustomProviders();
      return existing.id;
    }
    const id = `custom-${Date.now().toString(36)}`;
    customProviders.push({
      id,
      group: '自定义',
      label,
      service: service || label,
      defaultPlan: 'custom',
      plans: [plan]
    });
    saveCustomProviders();
    return id;
  }

  const QUICK_PROVIDER_IDS = ['minimax', 'glm', 'kimi', 'qwen', 'deepseek', 'opencode-go', 'openai'];

  const escapeMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => escapeMap[ch]);

  function initials(name) {
    const chars = Array.from(String(name || '?').trim());
    return (chars[0] || '?').toUpperCase();
  }

  function hashString(value) {
    let hash = 0;
    for (const char of String(value || '')) {
      hash = ((hash << 5) - hash + char.codePointAt(0)) >>> 0;
    }
    return hash;
  }

  function avatarStyle(entry) {
    const seed = state.privacyMode ? displayName(entry) : entry.service || entry.name || '?';
    const palette = AVATAR_PALETTES[hashString(seed) % AVATAR_PALETTES.length];
    return `--avatar-bg:${palette[0]};--avatar-fg:${palette[1]}`;
  }

  function avatarMarkup(entry, className = 'entry-avatar') {
    return `<span class="${className}" style="${avatarStyle(entry)}">${esc(initials(displayName(entry)))}</span>`;
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return String(iso);
    return date
      .toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      })
      .replace(/\//g, '-');
  }

  const QUOTA_STALE_TEXT = '已到重置时间，重新检查后更新';

  function parseTimeMs(value) {
    if (value === null || value === undefined || value === '') return NaN;
    if (typeof value === 'number') return value;
    const text = String(value).trim();
    if (/^\d+$/.test(text)) {
      const numeric = Number(text);
      return text.length <= 10 ? numeric * 1000 : numeric;
    }
    return Date.parse(text);
  }

  function formatResetAt(ms) {
    return formatDate(new Date(ms).toISOString());
  }

  function formatCountdown(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return '';
    const totalSeconds = Math.ceil(ms / 1000);
    if (totalSeconds < 60) return '不到 1 分钟';
    const totalMinutes = Math.floor(totalSeconds / 60);
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const minutes = totalMinutes % 60;
    if (days > 0) return `${days} 天 ${hours} 小时`;
    if (hours > 0) return `${hours} 小时 ${minutes} 分`;
    return `${minutes} 分钟`;
  }

  function quotaResetText(resetsAt, now = Date.now()) {
    const ms = parseTimeMs(resetsAt);
    if (!Number.isFinite(ms)) return '';
    const remaining = ms - now;
    const suffix =
      remaining <= 0 ? QUOTA_STALE_TEXT : remaining < 60000 ? '还剩不到 1 分钟' : `还剩 ${formatCountdown(remaining)}`;
    return `重置于 ${formatResetAt(ms)} · ${suffix}`;
  }

  function quotaResetMarkup(resetsAt) {
    const ms = parseTimeMs(resetsAt);
    if (!Number.isFinite(ms)) return '';
    const stale = Date.now() >= ms;
    return `<div class="test-quota-reset${stale ? ' stale' : ''}" data-resets-at="${esc(String(resetsAt))}">${esc(quotaResetText(resetsAt))}</div>`;
  }

  function quotaBlockMarkup(result) {
    const rows = ((result && result.quota) || [])
      .map((item) => {
        const reset = quotaResetMarkup(item.resets_at);
        return `
          <div class="test-quota-row">
            <div class="test-quota-line">
              <span>${esc(item.label || '额度')}</span>
              <span class="test-quota-value ${esc(item.status || 'valid')}">${esc(item.value || '—')}</span>
            </div>
            ${reset}
          </div>`;
      })
      .join('');
    if (!rows) return '';
    return `<div class="test-quota detail-check-quota">
      <div class="test-quota-head">
        <span class="test-quota-title">额度与余额</span>
        <span class="test-quota-updated">额度更新于 ${esc(formatDate(result.checked_at))}</span>
      </div>
      ${rows}
    </div>`;
  }

  function refreshQuotaCountdowns() {
    const nodes = $$('[data-resets-at]');
    if (!nodes.length) return;
    const now = Date.now();
    nodes.forEach((node) => {
      const ms = parseTimeMs(node.dataset.resetsAt);
      if (!Number.isFinite(ms)) return;
      const stale = now >= ms;
      node.classList.toggle('stale', stale);
      node.textContent = quotaResetText(ms, now);
    });
  }

  function formatBytes(bytes) {
    const value = Number(bytes || 0);
    if (value < 1024) return `${value} B`;
    if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
    return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  }

  function parseTags(value) {
    const tags = [];
    for (const part of String(value || '').split(/[,，;；\n]+/)) {
      const tag = part.trim();
      if (tag && !tags.includes(tag)) tags.push(tag);
      if (tags.length >= 30) break;
    }
    return tags;
  }

  function providerById(id) {
    return allProviders().find((provider) => provider.id === id) || null;
  }

  function planById(provider, planId) {
    if (!provider) return null;
    return provider.plans.find((plan) => plan.id === planId) || null;
  }

  function defaultPlanFor(provider) {
    if (!provider || !provider.plans.length) return null;
    return planById(provider, provider.defaultPlan) || provider.plans[0];
  }

  function providerOptionsMarkup() {
    const builtIn = PROVIDER_GROUPS.map((group) => {
      const options = PROVIDERS.filter((provider) => provider.group === group)
        .map(
          (provider) =>
            `<option value="${esc(provider.id)}">${esc(provider.label)}</option>`
        )
        .join('');
      return `<optgroup label="${esc(group)}">${options}</optgroup>`;
    }).join('');
    const customOptions = customProviders
      .map(
        (provider) =>
          `<option value="${esc(provider.id)}">${esc(provider.label)}</option>`
      )
      .join('');
    return (
      builtIn +
      `<optgroup label="自定义">` +
      `<option value="__custom__">＋ 新建自定义服务商…</option>` +
      customOptions +
      `</optgroup>`
    );
  }

  function planOptionsMarkup(provider, selectedId = '') {
    if (!provider) return '<option value="">先选择服务商</option>';
    return provider.plans
      .map(
        (plan) =>
          `<option value="${esc(plan.id)}" ${plan.id === selectedId ? 'selected' : ''}>${esc(plan.label)}</option>`
      )
      .join('');
  }

  function quickProviderMarkup() {
    return QUICK_PROVIDER_IDS.map((id) => {
      const provider = providerById(id);
      if (!provider) return '';
      return `<button type="button" class="provider-quick-chip" data-provider="${esc(id)}">${esc(provider.label)}</button>`;
    }).join('');
  }

  function isAnthropicUrl(url) {
    const value = String(url || '').toLowerCase();
    return value.includes('/anthropic') || value.includes('api.anthropic.com');
  }

  function planBaseUrls(provider, plan) {
    const pair = BASE_URL_PAIRS[`${provider.id}:${plan.id}`];
    if (pair) return { openai: pair.openai || '', anthropic: pair.anthropic || '' };
    if (plan.base_url_anthropic) {
      return {
        openai: isAnthropicUrl(plan.base_url) ? '' : (plan.base_url || ''),
        anthropic: plan.base_url_anthropic
      };
    }
    const base = plan.base_url || '';
    return isAnthropicUrl(base)
      ? { openai: '', anthropic: base }
      : { openai: base, anthropic: '' };
  }

  function resolveEntryBaseUrls(entry) {
    let openai = entry.base_url || '';
    let anthropic = entry.base_url_anthropic || '';
    if (!anthropic && isAnthropicUrl(openai)) {
      anthropic = openai;
      openai = '';
    }
    return { openai, anthropic };
  }

  function applyProviderPlan(provider, plan, form) {
    if (!provider || !plan || !form) return;
    const nameInput = $('#entry-name', form);
    const serviceInput = $('#entry-service', form);
    const urlInput = $('#entry-url', form);
    const baseUrlInput = $('#entry-base-url', form);
    const anthropicBaseInput = $('#entry-base-url-anthropic', form);
    const tagsInput = $('#entry-tags', form);
    const notesInput = $('#entry-notes', form);
    const hint = $('#provider-hint', form);
    const baseUrls = planBaseUrls(provider, plan);

    if (nameInput) nameInput.value = plan.name;
    if (serviceInput) serviceInput.value = provider.service;
    if (urlInput) urlInput.value = plan.url;
    if (baseUrlInput) baseUrlInput.value = baseUrls.openai;
    if (anthropicBaseInput) anthropicBaseInput.value = baseUrls.anthropic;
    if (tagsInput) {
      const merged = parseTags(tagsInput.value).filter(
        (tag) => !REGION_TAGS.includes(tag) && !['订阅', '按量'].includes(tag)
      );
      plan.tags.forEach((tag) => {
        if (!merged.includes(tag)) merged.push(tag);
      });
      tagsInput.value = merged.join(', ');
    }
    if (notesInput) notesInput.value = plan.notes;
    if (hint) {
      hint.textContent = `已填入管理页面、接口地址和备注，可继续修改。接入前请核对官网。`;
    }
    $('#entry-error', form)?.classList.add('hidden');
  }

  const TEST_STATUS = {
    valid: { label: '连接正常', badge: '正常', icon: 'check' },
    warning: { label: '需要留意', badge: '注意', icon: 'alert' },
    invalid: { label: '密钥失效', badge: '失效', icon: 'x' },
    unknown: { label: '无法确认', badge: '未知', icon: 'info' },
    unsupported: { label: '暂不支持检查', badge: '未检查', icon: 'info' }
  };

  function displayName(entry) {
    if (!state.privacyMode) return entry.name || '未命名';
    const alias = String(entry.alias || '').trim();
    if (alias) return alias;
    const id = String(entry.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase();
    return `凭据 ${id || '----'}`;
  }

  function privacyBlocked() {
    if (!state.privacyMode) return false;
    toast('隐私模式已开启', {
      detail: '先关闭隐私模式，再查看或编辑密钥。',
      type: 'info'
    });
    return true;
  }

  function loadPrivacyMode() {
    try {
      state.privacyMode = localStorage.getItem('apikey-vault.privacy') === '1';
    } catch (error) {
      state.privacyMode = false;
    }
  }

  function savePrivacyMode() {
    try {
      localStorage.setItem('apikey-vault.privacy', state.privacyMode ? '1' : '0');
    } catch (error) {
      /* ignore */
    }
  }

  function applyPrivacyMode() {
    document.body.classList.toggle('privacy-mode', state.privacyMode);
    if (els.privacyBtn) {
      els.privacyBtn.classList.toggle('active', state.privacyMode);
      els.privacyBtn.setAttribute('aria-pressed', String(state.privacyMode));
      els.privacyBtn.title = state.privacyMode
        ? '隐私模式已开启：只显示别名'
        : '隐私模式：只显示别名';
    }
    if (els.newBtn) els.newBtn.disabled = state.privacyMode;
    if (els.importBtn) els.importBtn.disabled = state.privacyMode;
    if (els.testAllBtn) els.testAllBtn.disabled = state.privacyMode || state.batchTesting;
    if (els.listTitle) els.listTitle.textContent = state.privacyMode ? '凭据库' : '密钥库';
    if (els.searchInput) {
      els.searchInput.placeholder = state.privacyMode ? '搜索别名' : '搜索名称、服务或标签';
    }
    if (state.screen === 'vault') renderAll();
  }

  function togglePrivacyMode() {
    if (state.batchTesting) {
      toast('正在检查密钥，完成后再切换隐私模式', { type: 'info' });
      return;
    }
    if (state.privacyMode) {
      confirmDisablePrivacy();
      return;
    }
    state.privacyMode = true;
    savePrivacyMode();
    state.query = '';
    state.activeTag = null;
    if (els.searchInput) els.searchInput.value = '';
    updateSearchClear();
    closeModal();
    hideSettingsMenu();
    applyPrivacyMode();
    toast('隐私模式已开启', {
      detail: '只显示别名，其他信息已隐藏。',
      type: 'info'
    });
  }

  function normalizeTestResult(result) {
    const checkedAt = (result && result.checked_at) || new Date().toISOString();
    if (!result || result.ok === false) {
      return {
        status: 'unknown',
        message: (result && result.error) || '检查失败，没有返回结果。',
        latency_ms: 0,
        checks: [],
        quota: [],
        checked_at: checkedAt
      };
    }
    const status = Object.prototype.hasOwnProperty.call(TEST_STATUS, result.status)
      ? result.status
      : 'unknown';
    return {
      status,
      message: result.message || '',
      latency_ms: Number(result.latency_ms) || 0,
      checks: Array.isArray(result.checks) ? result.checks : [],
      quota: Array.isArray(result.quota) ? result.quota : [],
      checked_at: checkedAt
    };
  }

  function healthTargets() {
    return state.entries.filter((entry) => entry && entry.has_secret);
  }

  function healthDotMarkup(entry) {
    if (!entry.has_secret) {
      return '<span class="health-dot" title="没有保存 API Key，不参与检查"></span>';
    }
    const result = state.testResults[entry.id];
    if (!result) {
      const checking = state.healthChecking;
      return `<span class="health-dot ${checking ? 'checking' : 'pending'}" title="${checking ? '正在检查' : '等待检查'}"></span>`;
    }
    const status = Object.prototype.hasOwnProperty.call(TEST_STATUS, result.status) ? result.status : 'unknown';
    const meta = TEST_STATUS[status];
    const title = state.privacyMode ? `连接状态：${meta.label}` : result.message || meta.label;
    return `<span class="health-dot ${esc(status)}" title="${esc(title)}"></span>`;
  }

  function collectHealthIssues() {
    return healthTargets()
      .map((entry) => ({ entry, result: state.testResults[entry.id] }))
      .filter(({ result }) => result && ['warning', 'invalid', 'unknown'].includes(result.status));
  }

  function invalidateHealthCheck() {
    state.healthChecked = false;
    state.pendingHealthModal = null;
    renderHealthStatus();
  }

  function renderHealthStatus() {
    if (!els.healthPill || !els.healthLabel) return;
    if (els.statusCount) els.statusCount.textContent = `${state.entries.length} 条`;

    const targets = healthTargets();
    let tone = 'idle';
    let label = targets.length ? '等待检查' : '暂无密钥';
    let title = '密钥连接状态';

    if (state.healthChecking) {
      tone = 'checking';
      label = state.healthTotal ? `正在检查 ${state.healthDone}/${state.healthTotal}` : '正在检查';
      title = '正在检查密钥连接';
    } else if (state.healthChecked) {
      const issues = collectHealthIssues();
      if (issues.length) {
        const hasInvalid = issues.some(({ result }) => result.status === 'invalid');
        tone = hasInvalid ? 'issue' : 'warning';
        label = `${issues.length} 个密钥异常`;
        title = issues
          .map(({ entry, result }) => `${displayName(entry)}：${result.message || (TEST_STATUS[result.status] || TEST_STATUS.unknown).label}`)
          .join('\n');
      } else if (targets.length) {
        const unconfirmed = targets.filter((entry) => state.testResults[entry.id]?.status === 'unsupported').length;
        if (unconfirmed) {
          tone = 'idle';
          label = '部分密钥未确认';
          title = `${targets.length - unconfirmed} 个密钥正常，${unconfirmed} 个服务商不支持自动检查`;
        } else {
          tone = 'ok';
          label = '全部密钥正常';
          title = `已检查 ${targets.length} 个密钥，连接均正常`;
        }
      } else {
        tone = 'idle';
        label = state.entries.length ? '无需检查' : '暂无密钥';
        title = state.entries.length ? '当前记录都没有保存 API Key，不参与检查' : '添加密钥后会检查连接';
      }
    } else if (targets.length) {
      title = '等待检查密钥连接';
    }

    els.healthPill.dataset.tone = tone;
    els.healthPill.title = title;
    els.healthLabel.textContent = label;
  }

  function throttle(fn, wait) {
    let last = 0;
    let timer = null;
    return (...args) => {
      const now = Date.now();
      const remaining = wait - (now - last);
      if (remaining <= 0) {
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
        last = now;
        fn(...args);
      } else if (!timer) {
        timer = setTimeout(() => {
          last = Date.now();
          timer = null;
          fn(...args);
        }, remaining);
      }
    };
  }

  function debounce(fn, wait) {
    let timer = null;
    return (...args) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  }

  function api() {
    return window.pywebview && window.pywebview.api;
  }

  async function call(method, ...args) {
    if (!api()) return { ok: false, error: '界面还没有连接到本地后端。' };
    try {
      const result = await api()[method](...args);
      return result == null ? { ok: false, error: '后端没有返回结果。' } : result;
    } catch (error) {
      return { ok: false, error: String((error && error.message) || error) };
    }
  }

  // ------------------------------------------------------------------------
  // 启动与视图切换
  // ------------------------------------------------------------------------

  function cacheElements() {
    els = {
      splash: $('#splash'),
      authView: $('#auth-view'),
      authCard: $('#auth-card'),
      vaultView: $('#vault-view'),
      healthPill: $('#health-pill'),
      healthLabel: $('#health-label'),
      statusCount: $('#status-count'),
      countChip: $('#count-chip'),
      content: $('.content'),
      listPane: $('.list-pane'),
      listResizer: $('#list-resizer'),
      searchInput: $('#search-input'),
      searchClear: $('#search-clear'),
      tagFilters: $('#tag-filters'),
      entryList: $('#entry-list'),
      detailPane: $('#detail-pane'),
      newBtn: $('#new-btn'),
      importBtn: $('#import-btn'),
      lockBtn: $('#lock-btn'),
      menuBtn: $('#menu-btn'),
      privacyBtn: $('#privacy-btn'),
      testAllBtn: $('#test-all-btn'),
      listTitle: $('#list-title'),
      batchBanner: $('#batch-banner'),
      batchText: $('#batch-text'),
      batchBarFill: $('#batch-bar-fill'),
      batchCancel: $('#batch-cancel'),
      settingsMenu: $('#settings-menu'),
      dataLink: $('#data-link'),
      modalRoot: $('#modal-root'),
      toastRoot: $('#toast-root')
    };
  }

  function hideSplash() {
    if (!els.splash) return;
    els.splash.classList.add('fading');
    setTimeout(() => {
      if (els.splash && els.splash.parentNode) els.splash.remove();
    }, 380);
  }

  function splashError(message) {
    if (!els.splash) return;
    const sub = els.splash.querySelector('.splash-sub');
    const spinner = els.splash.querySelector('.spinner');
    if (sub) sub.textContent = message;
    if (spinner) spinner.style.display = 'none';
  }

  async function boot() {
    if (state.booted || state.booting || !api()) return;
    state.booting = true;
    // 如果 pywebview 的 API 尚未完全就绪，最多等 6 秒后重试，避免永远停在启动页。
    const info = await Promise.race([
      call('bootstrap'),
      new Promise((resolve) => setTimeout(() => resolve({ ok: false, timeout: true }), 6000))
    ]);
    if (!info.ok) {
      state.booting = false;
      return;
    }
    state.booted = true;
    applyMeta(info);
    // 如果是页面刷新，强制回到锁定状态，避免绕过主密码。
    if (info.unlocked) {
      await call('lock');
      info.unlocked = false;
    }
    if (info.vault_exists) {
      await showAuth('login', { refresh: false });
    } else {
      await showAuth('setup', { refresh: false });
    }
    hideSplash();
  }

  function applyMeta(info) {
    if (!info || !info.ok) return;
    if (Object.prototype.hasOwnProperty.call(info, 'hint')) state.hint = info.hint || '';
    if (info.data_path) state.dataPath = info.data_path;
    if (info.version) state.version = info.version;
    if (info.clipboard_seconds) state.clipboardSeconds = Number(info.clipboard_seconds) || 30;
    if (info.idle_seconds) state.idleSeconds = Number(info.idle_seconds) || 300;
    const versionLabel = $('.auth-meta-right');
    if (versionLabel) versionLabel.textContent = `Windows 本地版 · v${state.version}`;
  }

  async function showAuth(mode = 'login', options = {}) {
    state.screen = 'auth';
    state.authMode = mode;
    clearVaultState();
    clearToasts();
    closeModal();
    hideSettingsMenu();
    els.vaultView.classList.add('hidden');
    els.authView.classList.remove('hidden');
    if (options.refresh !== false) {
      const info = await call('bootstrap');
      if (info.ok) applyMeta(info);
    }
    renderAuth(mode, options);
    hideSplash();
  }

  function clearVaultState() {
    state.entries = [];
    state.selectedId = null;
    state.query = '';
    state.activeTag = null;
    state.testResults = {};
    state.batchTesting = false;
    state.batchCancel = true;
    state.healthChecked = false;
    state.healthChecking = false;
    state.healthDone = 0;
    state.healthTotal = 0;
    state.autoCheckPending = false;
    state.pendingHealthModal = null;
    if (els.batchBanner) els.batchBanner.classList.add('hidden');
    if (els.searchInput) els.searchInput.value = '';
    if (els.searchClear) els.searchClear.classList.add('hidden');
    if (els.entryList) els.entryList.innerHTML = '';
    if (els.detailPane) els.detailPane.innerHTML = '';
    if (els.tagFilters) els.tagFilters.innerHTML = '';
  }

  function showVault(options = {}) {
    state.screen = 'vault';
    closeModal();
    hideSettingsMenu();
    els.authView.classList.add('hidden');
    els.vaultView.classList.remove('hidden');
    if (options.ui && Number.isFinite(Number(options.ui.list_width))) {
      state.listWidth = clampListWidth(Number(options.ui.list_width));
    }
    applyListWidth(state.listWidth);
    state.query = '';
    state.activeTag = null;
    if (els.searchInput) els.searchInput.value = '';
    updateSearchClear();
    state.selectedId = null;
    state.healthChecked = false;
    state.healthChecking = false;
    state.healthDone = 0;
    state.healthTotal = 0;
    state.autoCheckPending = false;
    state.pendingHealthModal = null;
    state.testResults = {};
    renderAll();
    applyPrivacyMode();
    hideSplash();
    if (options.firstRun) {
      setTimeout(() => openEditor(null), 280);
    } else {
      setTimeout(() => {
        if (state.screen === 'vault' && !state.modal) els.searchInput.focus();
      }, 180);
    }
    scheduleAutoHealthCheck();
  }

  function scheduleAutoHealthCheck() {
    if (!healthTargets().length) {
      state.healthChecked = true;
      renderHealthStatus();
      return;
    }
    state.autoCheckPending = true;
    setTimeout(maybeStartAutoHealthCheck, 450);
  }

  function maybeStartAutoHealthCheck() {
    if (!state.autoCheckPending) return;
    if (state.screen !== 'vault') {
      state.autoCheckPending = false;
      return;
    }
    if (state.modal) return;
    if (state.batchTesting) {
      state.autoCheckPending = false;
      return;
    }
    if (!healthTargets().length) {
      state.autoCheckPending = false;
      state.healthChecked = true;
      renderHealthStatus();
      return;
    }
    state.autoCheckPending = false;
    runAllTests({ auto: true });
  }

  // ------------------------------------------------------------------------
  // 认证页面
  // ------------------------------------------------------------------------

  function renderAuth(mode, options = {}) {
    const notice = options.notice
      ? `<div class="notice">${icon('info', 15)}<span>${esc(options.notice)}</span></div>`
      : '';
    const error = options.error ? esc(options.error) : '';
    els.authCard.classList.toggle('setup-card', mode === 'setup');

    if (mode === 'setup') {
      els.authCard.innerHTML = `
        <h1 class="auth-title">创建保险库</h1>
        <p class="auth-sub">设置主密码。所有记录都会加密保存在本机。</p>
        ${notice}
        <form id="auth-form" class="auth-form" novalidate>
          <div class="form-fields">
            <div class="field-block">
              <label class="field-label" for="setup-password">主密码 <span class="optional">至少 8 个字符</span></label>
              <div class="input-wrap">
                <input id="setup-password" type="password" placeholder="设置主密码" autocomplete="new-password" autofocus>
                <button type="button" class="input-action" data-toggle-password aria-label="显示密码">${icon('eye', 17)}</button>
              </div>
            </div>
            <div class="field-block">
              <label class="field-label" for="setup-confirm">确认主密码</label>
              <div class="input-wrap">
                <input id="setup-confirm" type="password" placeholder="再输入一次" autocomplete="new-password">
                <button type="button" class="input-action" data-toggle-password aria-label="显示密码">${icon('eye', 17)}</button>
              </div>
            </div>
            <div class="field-block">
              <label class="field-label" for="setup-hint">密码提示 <span class="optional">可选，会明文保存</span></label>
              <div class="input-wrap">
                <input id="setup-hint" type="text" placeholder="一句只有你自己看得懂的提示" autocomplete="off">
              </div>
            </div>
          </div>
          <div class="setup-warning">${icon('alert', 15)}<span>主密码不会保存，丢失后无法找回。</span></div>
          <div class="form-error ${error ? '' : 'hidden'}" id="auth-error">${error}</div>
          <button type="submit" class="btn btn-primary auth-submit" id="auth-submit">
            <span class="btn-label">创建保险库</span>${icon('arrowRight', 16)}
          </button>
        </form>
        <div class="auth-card-foot">
          <span class="mini-secure">${icon('shield', 13)} AES-256-GCM · 仅保存在本机</span>
          <button type="button" class="link-btn" data-open-data>存储位置</button>
        </div>
      `;
    } else {
      els.authCard.innerHTML = `
        <h1 class="auth-title">解锁保险库</h1>
        <p class="auth-sub">输入主密码，读取保存在这台电脑上的密钥。</p>
        ${notice}
        <form id="auth-form" class="auth-form" novalidate>
          <div class="field-block">
            <label class="field-label" for="login-password">主密码</label>
            <div class="input-wrap">
              <input id="login-password" type="password" placeholder="输入主密码" autocomplete="current-password" autofocus>
              <button type="button" class="input-action" data-toggle-password aria-label="显示密码">${icon('eye', 17)}</button>
            </div>
          </div>
          <div class="form-error ${error ? '' : 'hidden'}" id="auth-error">${error}</div>
          <button type="submit" class="btn btn-primary auth-submit" id="auth-submit">
            <span class="btn-label">解锁</span>${icon('arrowRight', 16)}
          </button>
        </form>
        ${state.hint ? `<div class="auth-hint"><span class="hint-label">密码提示</span><span>${esc(state.hint)}</span></div>` : ''}
        <div class="auth-card-foot">
          <span class="mini-secure">${icon('shield', 13)} AES-256-GCM · 仅保存在本机</span>
          <button type="button" class="link-btn" data-open-data>存储位置</button>
        </div>
      `;
    }

    bindAuthEvents(mode);
    const focusTarget = els.authCard.querySelector('input');
    if (focusTarget) setTimeout(() => focusTarget.focus(), 70);
  }

  function bindAuthEvents(mode) {
    $$('[data-toggle-password]', els.authCard).forEach((button) => {
      button.addEventListener('click', () => {
        const input = button.closest('.input-wrap')?.querySelector('input');
        if (!input) return;
        const willShow = input.type === 'password';
        input.type = willShow ? 'text' : 'password';
        button.innerHTML = icon(willShow ? 'eyeOff' : 'eye', 17);
        button.setAttribute('aria-label', willShow ? '隐藏密码' : '显示密码');
        input.focus();
      });
    });

    $$('[data-open-data]', els.authCard).forEach((button) => {
      button.addEventListener('click', () => openDataModal());
    });

    const form = $('#auth-form', els.authCard);
    if (!form) return;
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (mode === 'setup') await submitSetup(form);
      else await submitLogin(form);
    });
    const passwordInput = form.querySelector('input');
    if (passwordInput) {
      passwordInput.addEventListener('input', () => {
        const error = $('#auth-error', form);
        if (error) error.classList.add('hidden');
      });
    }
  }

  async function submitLogin(form) {
    const passwordInput = $('#login-password', form);
    const errorEl = $('#auth-error', form);
    const submit = $('#auth-submit', form);
    const password = passwordInput.value;
    if (!password) {
      showAuthError(errorEl, '请输入主密码。');
      passwordInput.focus();
      return;
    }
    setButtonLoading(submit, true, '正在解锁…');
    const result = await call('unlock', password);
    if (!result.ok) {
      setButtonLoading(submit, false);
      showAuthError(errorEl, result.error || '解锁失败。');
      passwordInput.focus();
      passwordInput.select();
      return;
    }
    state.entries = Array.isArray(result.entries) ? result.entries : [];
    state.hint = result.hint || state.hint;
    state.dataPath = result.data_path || state.dataPath;
    showVault({ ui: result.ui });
  }

  async function submitSetup(form) {
    const passwordInput = $('#setup-password', form);
    const confirmInput = $('#setup-confirm', form);
    const hintInput = $('#setup-hint', form);
    const errorEl = $('#auth-error', form);
    const submit = $('#auth-submit', form);
    const password = passwordInput.value;
    if (password.length < 8) {
      showAuthError(errorEl, '主密码至少需要 8 个字符。');
      passwordInput.focus();
      return;
    }
    if (password !== confirmInput.value) {
      showAuthError(errorEl, '两次输入的主密码不一致。');
      confirmInput.focus();
      return;
    }
    setButtonLoading(submit, true, '正在创建…');
    const result = await call('create_vault', password, hintInput.value.trim());
    if (!result.ok) {
      setButtonLoading(submit, false);
      showAuthError(errorEl, result.error || '创建失败。');
      return;
    }
    state.entries = [];
    state.hint = result.hint || hintInput.value.trim();
    state.dataPath = result.data_path || state.dataPath;
    showVault({ firstRun: true, ui: result.ui });
  }

  function showAuthError(errorEl, message) {
    if (!errorEl) return;
    errorEl.textContent = message;
    errorEl.classList.remove('hidden');
  }

  function setButtonLoading(button, loading, label = '处理中…') {
    if (!button) return;
    if (loading) {
      if (!button.dataset.originalHtml) button.dataset.originalHtml = button.innerHTML;
      button.disabled = true;
      button.classList.add('is-loading');
      button.innerHTML = `<span class="btn-spinner"></span><span class="btn-label">${esc(label)}</span>`;
    } else {
      button.disabled = false;
      button.classList.remove('is-loading');
      if (button.dataset.originalHtml) {
        button.innerHTML = button.dataset.originalHtml;
        delete button.dataset.originalHtml;
      }
    }
  }

  // ------------------------------------------------------------------------
  // 列表 / 详情
  // ------------------------------------------------------------------------

  function searchText(entry) {
    if (state.privacyMode) {
      return `${entry.alias || ''}\n${displayName(entry)}`.toLowerCase();
    }
    return [
      entry.name,
      entry.alias,
      entry.service,
      entry.username,
      entry.url,
      entry.base_url,
      entry.base_url_anthropic,
      entry.notes,
      ...(entry.tags || [])
    ]
      .join('\n')
      .toLowerCase();
  }

  function filteredEntries() {
    let list = state.entries.slice();
    if (state.activeTag) list = list.filter((entry) => (entry.tags || []).includes(state.activeTag));
    const query = state.query.trim().toLowerCase();
    if (query) list = list.filter((entry) => searchText(entry).includes(query));
    list.sort((a, b) =>
      String(a.name || '').localeCompare(String(b.name || ''), 'zh-CN', { sensitivity: 'base' })
    );
    return list;
  }

  function normalizeActiveTag() {
    if (!state.activeTag) return;
    const exists = state.entries.some((entry) => (entry.tags || []).includes(state.activeTag));
    if (!exists) state.activeTag = null;
  }

  function ensureSelection(list) {
    if (state.selectedId && list.some((entry) => entry.id === state.selectedId)) return false;
    const nextId = list[0]?.id || null;
    if (state.selectedId === nextId) return false;
    state.selectedId = nextId;
    return true;
  }

  function renderAll() {
    normalizeActiveTag();
    const list = filteredEntries();
    ensureSelection(list);
    renderStatus(list);
    renderTagFilters();
    renderEntryList(list);
    renderDetail();
  }

  function applyFilters() {
    normalizeActiveTag();
    const list = filteredEntries();
    const previousId = state.selectedId;
    ensureSelection(list);
    renderStatus(list);
    renderTagFilters();
    renderEntryList(list);
    if (previousId !== state.selectedId || !state.selectedId) {
      renderDetail();
    }
  }

  function renderStatus(list) {
    if (els.countChip) {
      els.countChip.textContent = String(list.length);
      els.countChip.title = `当前显示 ${list.length} 条，共 ${state.entries.length} 条`;
    }
    renderHealthStatus();
  }

  function renderTagFilters() {
    if (!els.tagFilters) return;
    if (state.privacyMode) {
      els.tagFilters.innerHTML = '';
      els.tagFilters.classList.add('hidden');
      return;
    }
    const counts = new Map();
    state.entries.forEach((entry) => {
      (entry.tags || []).forEach((tag) => counts.set(tag, (counts.get(tag) || 0) + 1));
    });
    if (counts.size === 0) {
      els.tagFilters.innerHTML = '';
      els.tagFilters.classList.add('hidden');
      return;
    }
    els.tagFilters.classList.remove('hidden');
    const tags = Array.from(counts.entries()).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN')
    );
    els.tagFilters.innerHTML =
      `<button type="button" class="tag-filter ${state.activeTag ? '' : 'active'}" data-tag="" title="显示全部">全部</button>` +
      tags
        .map(
          ([tag, count]) =>
            `<button type="button" class="tag-filter ${state.activeTag === tag ? 'active' : ''}" data-tag="${esc(tag)}" title="${esc(count)} 条记录">#${esc(tag)}</button>`
        )
        .join('');
  }

  function entryMetaMarkup(entry) {
    if (state.privacyMode) {
      return '<span class="ellipsis">隐私模式 · 仅显示别名</span>';
    }
    const bits = [];
    if (entry.service) bits.push(`<span class="ellipsis">${esc(entry.service)}</span>`);
    const tags = (entry.tags || []).slice(0, 2);
    if (tags.length) {
      if (bits.length) bits.push('<span class="dot"></span>');
      bits.push(`<span class="ellipsis">${tags.map((tag) => `#${esc(tag)}`).join(' · ')}</span>`);
    }
    if (!bits.length) bits.push('<span class="ellipsis">未填写服务</span>');
    return bits.join('');
  }

  function renderEntryList(list) {
    if (!els.entryList) return;
    const previousScroll = els.entryList.scrollTop;
    if (list.length === 0) {
      const hasFilters = state.query.trim() || state.activeTag;
      let title = hasFilters ? '没有匹配的密钥' : '还没有密钥';
      let subtitle = hasFilters
        ? '换个关键词，或者清除筛选。'
        : '添加第一条密钥，或从其他工具批量导入。';
      let emptyAction = `<button type="button" class="btn btn-primary btn-small" data-empty-action="${hasFilters ? 'clear-filters' : 'new'}" style="margin-top:8px">
            ${hasFilters ? '清除筛选' : `${icon('plus', 14)}添加密钥`}
          </button>`;
      if (state.privacyMode && !hasFilters) {
        title = '隐私模式已开启';
        subtitle = '关闭隐私模式后，才会显示添加和编辑入口。';
        emptyAction = '';
      }
      els.entryList.innerHTML = `
        <div class="entry-list-empty">
          <div class="empty-orb">${icon(state.privacyMode ? 'eyeOff' : 'key', 22)}</div>
          <div class="empty-title">${title}</div>
          <div class="empty-sub">${subtitle}</div>
          ${emptyAction}
        </div>
      `;
    } else {
      els.entryList.innerHTML = list
        .map((entry) => {
          const active = entry.id === state.selectedId;
          const label = displayName(entry);
          return `
            <div class="entry-row ${active ? 'active' : ''}" data-entry-id="${esc(entry.id)}" role="option" aria-selected="${active}" title="${esc(label)}">
              <span class="entry-health">${healthDotMarkup(entry)}</span>
              ${avatarMarkup(entry)}
              <div class="entry-main">
                <span class="entry-name">${esc(label)}</span>
                <span class="entry-sub">${entryMetaMarkup(entry)}</span>
              </div>
              <span class="entry-trail">
                ${!state.privacyMode && entry.has_secret ? `<button type="button" class="entry-copy" data-row-copy="${esc(entry.id)}" title="复制完整密钥" aria-label="复制 ${esc(entry.name)} 的密钥">${icon('copy', 14)}</button>` : ''}
                <span class="entry-chevron">${icon('chevronRight', 15)}</span>
              </span>
            </div>
          `;
        })
        .join('');
    }
    els.entryList.scrollTop = previousScroll;
  }

  function detailCheckMarkup(entry) {
    const result = state.testResults[entry.id];
    if (!result) {
      return `<div class="detail-check-empty">${
        state.healthChecking
          ? '正在检查，完成后会显示最新额度或余额。'
          : '还没有检查记录。点右上角「检查连接」获取额度或余额。'
      }</div>`;
    }
    const status = Object.prototype.hasOwnProperty.call(TEST_STATUS, result.status)
      ? result.status
      : 'unknown';
    const meta = TEST_STATUS[status];
    const quotaMarkup =
      quotaBlockMarkup(result) ||
      `<div class="detail-check-hint">${
        result.status === 'valid'
          ? '这次检查没有返回余额或额度信息，只验证了密钥有效性。'
          : '这次检查没有返回额度或余额信息，可查看上方结果说明。'
      }</div>`;
    return `
      <div class="detail-check-summary">
        <span class="health-dot ${esc(status)}"></span>
        <div class="detail-check-main">
          <div class="detail-check-title">${esc(meta.label)}</div>
          <div class="detail-check-message">${esc(result.message || '服务商没有返回说明。')}</div>
        </div>
        <span class="detail-check-latency">${Number(result.latency_ms) || 0} ms</span>
      </div>
      ${quotaMarkup}
    `;
  }

  function renderDetail(options = {}) {
    if (!els.detailPane) return;
    const preserveScroll = Boolean(options.preserveScroll);
    const animate = options.animate !== false;
    const previousScroll = els.detailPane.scrollTop;
    const entry = state.entries.find((item) => item.id === state.selectedId);

    if (!entry) {
      const hasEntries = state.entries.length > 0;
      const hasFilters = state.query.trim() || state.activeTag;
      let title = '选择左侧的密钥';
      let subtitle = '查看详情、复制密钥，或检查连接状态。';
      let action = '';
      let quickProviders = '';
      if (!hasEntries) {
        if (state.privacyMode) {
          title = '隐私模式已开启';
          subtitle = '关闭隐私模式后，才会显示添加入口和真实记录信息。';
        } else {
          title = '从一个密钥开始';
          subtitle = '添加第一条密钥，之后可以随时复制或检查连接。';
          action = `<button type="button" class="btn btn-primary btn-small" data-empty-action="new">${icon('plus', 14)}添加密钥</button>`;
          quickProviders = `
            <div class="provider-quick">
              <div class="provider-quick-label">常用服务商</div>
              <div class="provider-quick-list">${quickProviderMarkup()}</div>
            </div>`;
        }
      } else if (hasFilters) {
        title = '没有找到匹配的密钥';
        subtitle = '换个关键词，或清除筛选条件。';
        action = `<button type="button" class="btn btn-secondary btn-small" data-empty-action="clear-filters">清除筛选</button>`;
      }
      els.detailPane.innerHTML = `
        <div class="detail-empty">
          <div class="detail-empty-card">
            <div class="illusion">${icon('key', 24)}</div>
            <div class="detail-empty-title">${title}</div>
            <div class="detail-empty-sub">${subtitle}</div>
            ${action ? `<div class="detail-empty-cta">${action}</div>` : ''}
            ${quickProviders}
          </div>
        </div>
      `;
      return;
    }

    if (state.privacyMode) {
      const label = displayName(entry);
      els.detailPane.innerHTML = `
        <div class="detail-inner">
          <div class="detail-header">
            ${avatarMarkup(entry, 'detail-avatar')}
            <div class="detail-heading">
              <h2 class="detail-name">${esc(label)}</h2>
              <div class="detail-sub"><span>隐私模式</span><span class="dot"></span><span>只显示别名</span></div>
            </div>
            <div class="detail-actions">
              <button type="button" class="btn btn-secondary btn-small" data-detail-action="privacy-off">${icon('eye', 14)}<span>退出隐私模式</span></button>
            </div>
          </div>
          <div class="divider"></div>
          <div class="privacy-card">
            <div class="privacy-card-icon">${icon('eyeOff', 24)}</div>
            <div class="privacy-card-title">当前处于隐私模式</div>
            <p>服务商、密钥预览、账号、地址和备注都会隐藏，只显示别名。所有字段仍加密保存在本机。</p>
            <button type="button" class="btn btn-secondary btn-small" data-detail-action="privacy-off">${icon('eye', 14)}关闭隐私模式</button>
          </div>
        </div>
      `;
      return;
    }

    const tags = entry.tags || [];
    const tagMarkup = tags
      .slice(0, 5)
      .map((tag) => `<span class="tag">${esc(tag)}</span>`)
      .join('');
    const extraTag =
      tags.length > 5 ? `<span class="tag">+${tags.length - 5}</span>` : '';
    const subParts = [];
    if (entry.service) subParts.push(`<span>${esc(entry.service)}</span>`);
    if (tagMarkup) {
      if (subParts.length) subParts.push('<span class="dot"></span>');
      subParts.push(tagMarkup + extraTag);
    }
    const testResult = state.testResults[entry.id];
    if (testResult) {
      if (subParts.length) subParts.push('<span class="dot"></span>');
      const meta = TEST_STATUS[testResult.status] || TEST_STATUS.unknown;
      subParts.push(`<span class="test-badge ${esc(testResult.status)}">${esc(meta.badge)}</span>`);
    }
    if (!subParts.length) subParts.push('<span>本地记录</span>');

    let secretCard = '';
    if (!entry.has_secret) {
      secretCard = `<div class="secret-card"><div class="secret-empty">还没有保存密钥，点“编辑”补充。</div></div>`;
    } else {
      secretCard = `
        <div class="secret-card">
          <button type="button" class="secret-value masked" data-detail-action="copy" title="点击复制完整密钥">${esc(entry.secret_preview || '••••••••')}</button>
          <div class="secret-actions">
            <button type="button" class="btn btn-primary btn-small" data-detail-action="copy">${icon('copy', 14)}<span>复制</span></button>
          </div>
        </div>
      `;
    }

    const usernameMarkup = entry.username
      ? `<div class="meta-value">${esc(entry.username)}</div>`
      : `<div class="meta-value empty">未填写</div>`;

    const urlMarkup = entry.url
      ? `<button type="button" class="url-link" data-detail-action="open-url" data-url="${esc(entry.url)}" title="${esc(entry.url)}">${icon('external', 12)}<span>${esc(entry.url)}</span></button>`
      : `<div class="meta-value empty">未填写</div>`;

    const baseUrls = resolveEntryBaseUrls(entry);
    const baseUrlBlocks = [];
    if (baseUrls.openai) {
      baseUrlBlocks.push(`
        <div class="meta-item full">
          <div class="meta-label">OpenAI 接口地址</div>
          <div class="base-url-row">
            <span class="meta-value mono base-url-value">${esc(baseUrls.openai)}</span>
            <button type="button" class="btn btn-secondary btn-small" data-detail-action="copy-base-url" data-url="${esc(baseUrls.openai)}">${icon('copy', 13)}<span>复制</span></button>
          </div>
        </div>`);
    }
    if (baseUrls.anthropic) {
      baseUrlBlocks.push(`
        <div class="meta-item full">
          <div class="meta-label">Anthropic 接口地址</div>
          <div class="base-url-row">
            <span class="meta-value mono base-url-value">${esc(baseUrls.anthropic)}</span>
            <button type="button" class="btn btn-secondary btn-small" data-detail-action="copy-base-url" data-url="${esc(baseUrls.anthropic)}">${icon('copy', 13)}<span>复制</span></button>
          </div>
        </div>`);
    }
    if (!baseUrlBlocks.length) {
      baseUrlBlocks.push(`
        <div class="meta-item full">
          <div class="meta-label">接口地址</div>
          <div class="meta-value empty">未填写</div>
        </div>`);
    }

    const notesMarkup = entry.notes
      ? `<div class="notes-card">${esc(entry.notes)}</div>`
      : `<div class="notes-card" style="color:var(--subtle)">—</div>`;

    const innerStyle = animate ? '' : ' style="animation:none"';

    els.detailPane.innerHTML = `
      <div class="detail-inner"${innerStyle}>
        <div class="detail-header">
          ${avatarMarkup(entry, 'detail-avatar')}
          <div class="detail-heading">
            <h2 class="detail-name">${esc(entry.name)}</h2>
            <div class="detail-sub">${subParts.join('')}</div>
          </div>
          <div class="detail-actions">
            ${entry.has_secret ? `<button type="button" class="btn btn-secondary btn-small" data-detail-action="test">${icon('activity', 14)}<span>检查连接</span></button>` : ''}
            <button type="button" class="btn btn-secondary btn-small" data-detail-action="edit">${icon('edit', 14)}<span>编辑</span></button>
            <button type="button" class="icon-btn danger" data-detail-action="delete" title="删除记录" aria-label="删除记录">${icon('trash', 16)}</button>
          </div>
        </div>

        <div class="divider"></div>

        <div class="section">
          <div class="section-label">
            <span>密钥</span>
            <span class="label-note">${entry.has_secret ? '只显示首尾，点击复制' : '未保存'}</span>
          </div>
          ${secretCard}
        </div>

        <div class="section">
          <div class="section-label">
            <span>上次检查</span>
          </div>
          ${detailCheckMarkup(entry)}
        </div>

        <div class="section">
          <div class="meta-grid">
            <div class="meta-item">
              <div class="meta-label">账号</div>
              ${usernameMarkup}
            </div>
            <div class="meta-item">
              <div class="meta-label">管理页面</div>
              ${urlMarkup}
            </div>
            ${baseUrlBlocks.join('')}
          </div>
        </div>

        <div class="section">
          <div class="section-label">备注</div>
          ${notesMarkup}
        </div>

        <div class="detail-divider"></div>
        <div class="detail-footer">
          <div class="meta-pair">
            <span>创建 ${formatDate(entry.created_at)}</span>
            <span class="meta-sep"></span>
            <span>更新 ${formatDate(entry.updated_at)}</span>
          </div>
          <span>${icon('shield', 12)} AES-256-GCM</span>
        </div>
      </div>
    `;

    if (preserveScroll) els.detailPane.scrollTop = previousScroll;
    else els.detailPane.scrollTop = 0;
  }

  function selectEntry(entryId) {
    if (state.screen !== 'vault') return;
    if (state.selectedId === entryId) {
      scrollSelectedIntoView();
      return;
    }
    const entry = state.entries.find((item) => item.id === entryId);
    if (!entry) return;
    state.selectedId = entryId;
    $$('.entry-row', els.entryList).forEach((row) => {
      const active = row.dataset.entryId === entryId;
      row.classList.toggle('active', active);
      row.setAttribute('aria-selected', String(active));
    });
    renderDetail();
    scrollSelectedIntoView();
  }

  function moveSelection(delta) {
    const list = filteredEntries();
    if (!list.length) return;
    let index = list.findIndex((entry) => entry.id === state.selectedId);
    if (index < 0) index = 0;
    const next = (index + delta + list.length) % list.length;
    selectEntry(list[next].id);
  }

  function scrollSelectedIntoView() {
    const active = els.entryList?.querySelector('.entry-row.active');
    if (active) active.scrollIntoView({ block: 'nearest' });
  }

  async function copySelectedSecret(entryId) {
    if (state.privacyMode) {
      privacyBlocked();
      return;
    }
    const id = entryId || state.selectedId;
    if (!id) return;
    const result = await call('copy_secret', id);
    if (result.ok) {
      toast('已复制密钥', {
        detail: `${result.seconds || state.clipboardSeconds} 秒后自动清除剪贴板`,
        type: 'success'
      });
    } else {
      toast('复制失败', { detail: result.error || '无法写入剪贴板。', type: 'error' });
    }
  }

  // ------------------------------------------------------------------------
  // 连接检查
  // ------------------------------------------------------------------------

  async function testEntryConnection(entryId, options = {}) {
    if (state.privacyMode) {
      privacyBlocked();
      return;
    }
    const entry = state.entries.find((item) => item.id === entryId);
    if (!entry) return;
    if (!entry.has_secret) {
      toast('这条记录没有保存密钥', { detail: '先在编辑中补充 API Key。', type: 'info' });
      return;
    }
    const button = options.button;
    if (button) {
      button.disabled = true;
      button.innerHTML = `<span class="btn-spinner"></span><span>检查中…</span>`;
    }
    const result = normalizeTestResult(await call('test_connection', entry.id));
    state.testResults[entry.id] = result;
    entry.updated_at = result.checked_at;
    renderEntryList(filteredEntries());
    renderDetail({ preserveScroll: true });
    renderHealthStatus();
    openTestResultModal(entry, result);
  }

  function openTestResultModal(entry, result) {
    const meta = TEST_STATUS[result.status] || TEST_STATUS.unknown;
    const iconName = meta.icon === 'x' ? 'x' : meta.icon;
    const checks = (result.checks || [])
      .map((item) => {
        const status = TEST_STATUS[item.status] ? item.status : 'unknown';
        const itemMeta = TEST_STATUS[status];
        return `
          <div class="test-check ${esc(status)}">
            <span class="test-dot ${esc(status)}"></span>
            <span class="test-check-label">${esc(item.label || '检查项')}</span>
            <span class="test-check-detail">${esc(item.detail || itemMeta.badge)}</span>
          </div>`;
      })
      .join('');
    const quotaBlock = quotaBlockMarkup(result);
    const canDelete = result.status === 'invalid';
    const content = `
      <div class="modal-header">
        <div class="modal-header-main">
          <div class="modal-eyebrow">连接检查</div>
          <h2 class="modal-title">${esc(meta.label)}</h2>
          <div class="modal-sub">${esc(entry.name)}${entry.service ? ` · ${esc(entry.service)}` : ''}</div>
        </div>
        <button type="button" class="modal-close" data-close aria-label="关闭">${icon('x', 16)}</button>
      </div>
      <div class="test-result-status ${esc(result.status)}">
        <div class="test-result-icon">${icon(iconName, 18)}</div>
        <div class="test-result-text">
          <div class="test-result-title">${esc(meta.label)}</div>
          <div class="test-result-message">${esc(result.message || '服务商没有返回说明。')}</div>
        </div>
        <div class="test-latency">${result.latency_ms || 0} ms</div>
      </div>
      ${checks ? `<div class="test-checks">${checks}</div>` : ''}
      ${quotaBlock}
      <div class="test-note">
        只使用这条记录的密钥向服务商发送只读请求。没有余额接口的平台，只能确认密钥是否有效。
      </div>
      <div class="modal-footer">
        <div class="footer-note">${canDelete ? '只有服务商明确返回 401 / 403 才会标记为失效。' : '余额不足、限流或网络异常都不会被当作失效。'}</div>
        <div class="modal-actions">
          ${canDelete ? `<button type="button" class="btn btn-ghost-danger" data-test-delete>${icon('trash', 14)}删除记录</button>` : ''}
          <button type="button" class="btn btn-secondary" data-test-again>${icon('activity', 14)}重新检查</button>
          <button type="button" class="btn btn-primary" data-close>关闭</button>
        </div>
      </div>
    `;
    const overlay = createModal(content, { size: 'modal-sm', dismissible: true });
    overlay.querySelector('[data-test-again]')?.addEventListener('click', () => {
      closeModal();
      testEntryConnection(entry.id);
    });
    overlay.querySelector('[data-test-delete]')?.addEventListener('click', () => {
      closeModal();
      openDeleteModal(entry.id);
    });
  }

  function updateBatchProgress(done, total) {
    state.healthDone = done;
    state.healthTotal = total;
    if (els.batchText) {
      els.batchText.textContent = state.batchCancel
        ? `正在取消…（${done}/${total}）`
        : `正在检查 ${done}/${total}`;
    }
    if (els.batchBarFill) {
      els.batchBarFill.style.width = `${total ? Math.round((done / total) * 100) : 0}%`;
    }
    renderHealthStatus();
  }

  function cancelBatchTesting() {
    if (!state.batchTesting) return;
    state.batchCancel = true;
    if (els.batchCancel) els.batchCancel.disabled = true;
    updateBatchProgress(state.healthDone, state.healthTotal);
  }

  async function runAllTests(options = {}) {
    const auto = Boolean(options.auto);
    if (state.privacyMode && !auto) {
      privacyBlocked();
      return;
    }
    if (state.batchTesting) {
      if (!auto) toast('正在检查全部密钥', { detail: '等这一轮检查结束后再试。', type: 'info' });
      return;
    }
    const entries = healthTargets();
    if (!entries.length) {
      if (!auto) {
        toast('没有可检查的密钥', { detail: '先添加一条 API Key。', type: 'info' });
      } else {
        state.healthChecked = true;
        renderHealthStatus();
      }
      return;
    }
    if (!auto) {
      closeModal();
      hideSettingsMenu();
    }
    state.batchTesting = true;
    state.healthChecking = true;
    state.healthChecked = false;
    state.healthDone = 0;
    state.healthTotal = entries.length;
    state.batchCancel = false;
    const total = entries.length;
    const summary = { valid: 0, warning: 0, invalid: 0, unknown: 0, unsupported: 0, ids: [] };
    let done = 0;
    const queue = entries.slice();
    if (!auto && els.batchBanner) els.batchBanner.classList.remove('hidden');
    if (els.batchCancel) {
      els.batchCancel.disabled = auto;
      els.batchCancel.classList.toggle('hidden', auto);
    }
    if (els.testAllBtn) els.testAllBtn.disabled = true;
    if (els.privacyBtn) els.privacyBtn.disabled = true;
    renderAll();
    updateBatchProgress(0, total);

    const worker = async () => {
      while (queue.length && !state.batchCancel) {
        const entry = queue.shift();
        if (!entry) break;
        const result = normalizeTestResult(await call('test_connection', entry.id));
        state.testResults[entry.id] = result;
        entry.updated_at = result.checked_at;
        const key = Object.prototype.hasOwnProperty.call(TEST_STATUS, result.status)
          ? result.status
          : 'unknown';
        summary[key] += 1;
        summary.ids.push(entry.id);
        done += 1;
        updateBatchProgress(done, total);
        renderEntryList(filteredEntries());
        if (state.selectedId === entry.id) renderDetail({ preserveScroll: true });
      }
    };

    const workerCount = Math.min(3, entries.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));

    const cancelled = state.batchCancel;
    state.batchTesting = false;
    state.batchCancel = false;
    state.healthChecking = false;
    state.healthChecked = !cancelled;
    if (els.batchBanner) els.batchBanner.classList.add('hidden');
    if (els.batchCancel) {
      els.batchCancel.disabled = false;
      els.batchCancel.classList.remove('hidden');
    }
    if (els.testAllBtn) els.testAllBtn.disabled = state.privacyMode;
    if (els.privacyBtn) els.privacyBtn.disabled = false;
    if (state.screen !== 'vault') return;
    renderAll();
    if (auto) {
      if (cancelled) return;
      const issues = collectHealthIssues();
      if (issues.length) queueHealthModal(issues);
      return;
    }
    openBatchSummaryModal(summary, cancelled);
  }

  function queueHealthModal(issues) {
    state.pendingHealthModal = issues;
    setTimeout(showPendingHealthModal, 260);
  }

  function showPendingHealthModal() {
    if (!state.pendingHealthModal) return;
    if (state.screen !== 'vault' || state.modal) return;
    const issues = state.pendingHealthModal.filter(({ entry }) =>
      state.entries.some((item) => item.id === entry.id)
    );
    state.pendingHealthModal = null;
    if (!issues.length) return;
    openAutoHealthModal(issues);
  }

  function openAutoHealthModal(issues) {
    const invalidCount = issues.filter(({ result }) => result.status === 'invalid').length;
    const warningCount = issues.filter(({ result }) => result.status === 'warning').length;
    const unknownCount = issues.filter(({ result }) => result.status === 'unknown').length;
    const rows = issues
      .map(({ entry, result }) => {
        const status = Object.prototype.hasOwnProperty.call(TEST_STATUS, result.status) ? result.status : 'unknown';
        const meta = TEST_STATUS[status];
        return `
          <div class="health-issue">
            <span class="health-dot ${esc(status)}"></span>
            <div class="health-issue-main">
              <div class="health-issue-name">${esc(displayName(entry))}</div>
              <div class="health-issue-message">${esc(result.message || meta.label)}</div>
            </div>
            <span class="health-issue-badge ${esc(status)}">${esc(meta.badge)}</span>
          </div>`;
      })
      .join('');
    const counts = [
      invalidCount ? `${invalidCount} 个失效` : '',
      warningCount ? `${warningCount} 个需要注意` : '',
      unknownCount ? `${unknownCount} 个无法确认` : ''
    ].filter(Boolean).join(' · ');
    const content = `
      <div class="modal-header">
        <div class="modal-header-main">
          <div class="modal-eyebrow" ${invalidCount ? 'style="color:var(--danger)"' : ''}>自动检查</div>
          <h2 class="modal-title">${issues.length} 个密钥需要处理</h2>
          <div class="modal-sub">${counts ? `${esc(counts)}。` : ''}记录不会被自动删除。</div>
        </div>
        <button type="button" class="modal-close" data-close aria-label="关闭">${icon('x', 16)}</button>
      </div>
      <div class="health-issues">${rows}</div>
      <div class="test-note">
        “失效”只依据服务商返回 401 / 403；余额不足、限流或网络错误会标记为“注意”或“无法确认”。
      </div>
      <div class="modal-footer">
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-close>稍后处理</button>
          <button type="button" class="btn btn-secondary" data-health-again>${icon('activity', 14)}重新检查</button>
          <button type="button" class="btn btn-primary" data-health-view>查看记录</button>
        </div>
      </div>
    `;
    const overlay = createModal(content, { size: 'modal-sm', dismissible: true });
    overlay.querySelector('[data-health-view]')?.addEventListener('click', () => {
      const first = issues[0]?.entry;
      closeModal();
      if (!first) return;
      state.query = '';
      state.activeTag = null;
      if (els.searchInput) els.searchInput.value = '';
      updateSearchClear();
      applyFilters();
      selectEntry(first.id);
    });
    overlay.querySelector('[data-health-again]')?.addEventListener('click', () => {
      closeModal();
      runAllTests({ auto: true });
    });
  }

  function openBatchSummaryModal(summary, cancelled) {
    const total = summary.valid + summary.warning + summary.invalid + summary.unknown + summary.unsupported;
    const content = `
      <div class="modal-header">
        <div class="modal-header-main">
          <div class="modal-eyebrow">检查结果</div>
          <h2 class="modal-title">${cancelled ? '检查已取消' : '检查完成'}</h2>
          <div class="modal-sub">共检查 ${total} 个密钥。异常只做标记，不会自动删除。</div>
        </div>
        <button type="button" class="modal-close" data-close aria-label="关闭">${icon('x', 16)}</button>
      </div>
      <div class="test-summary-grid">
        <div class="summary-item valid"><b>${summary.valid}</b><span>正常</span></div>
        <div class="summary-item warning"><b>${summary.warning}</b><span>注意</span></div>
        <div class="summary-item invalid"><b>${summary.invalid}</b><span>失效</span></div>
        <div class="summary-item unknown"><b>${summary.unknown + summary.unsupported}</b><span>未确认</span></div>
      </div>
      <div class="test-note">
        失效只包含服务商明确返回 401 / 403 的密钥。余额不足、限流、网络错误和无法检查的记录都会保留。
      </div>
      <div class="modal-footer">
        <div class="footer-note">检查会逐条向服务商官方接口发送只读请求。</div>
        <div class="modal-actions">
          ${summary.invalid > 0 ? `<button type="button" class="btn btn-danger" data-remove-invalid>${icon('trash', 14)}移除 ${summary.invalid} 个失效密钥</button>` : ''}
          <button type="button" class="btn btn-secondary" data-close>关闭</button>
        </div>
      </div>
    `;
    const overlay = createModal(content, { size: 'modal-sm', dismissible: true });
    overlay.querySelector('[data-remove-invalid]')?.addEventListener('click', () => {
      closeModal();
      openRemoveInvalidModal(summary.ids);
    });
  }

  function openRemoveInvalidModal(ids) {
    const targets = (ids || [])
      .map((id) => state.entries.find((entry) => entry.id === id))
      .filter((entry) => entry && state.testResults[entry.id]?.status === 'invalid');
    if (!targets.length) {
      toast('没有需要移除的密钥', { type: 'info' });
      return;
    }
    const names = targets
      .slice(0, 20)
      .map((entry) => `<li>${esc(displayName(entry))}</li>`)
      .join('');
    const more = targets.length > 20 ? `<div class="field-help">还有 ${targets.length - 20} 条未显示</div>` : '';
    const content = `
      <div class="modal-header">
        <div class="modal-header-main">
          <h2 class="modal-title">移除 ${targets.length} 个失效密钥？</h2>
          <div class="modal-sub">只会删除本次检查中明确返回 401 / 403 的记录，删除后无法恢复。</div>
        </div>
        <button type="button" class="modal-close" data-close aria-label="关闭">${icon('x', 16)}</button>
      </div>
      <div class="delete-zone" style="margin-top:0">
        <div class="delete-zone-title">${icon('alert', 15)}即将删除</div>
        <ul class="test-remove-list">${names}</ul>
        ${more}
      </div>
      <div class="form-error hidden" id="remove-invalid-error"></div>
      <div class="modal-footer">
        <div class="footer-note">余额不足、限流或无法检查的记录不会删除。</div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-close>取消</button>
          <button type="button" class="btn btn-danger" id="remove-invalid-confirm">${icon('trash', 14)}确认移除</button>
        </div>
      </div>
    `;
    const overlay = createModal(content, { size: 'modal-sm', dismissible: true });
    const confirm = $('#remove-invalid-confirm', overlay);
    const errorEl = $('#remove-invalid-error', overlay);
    confirm.addEventListener('click', async () => {
      setButtonLoading(confirm, true, '正在移除…');
      let removed = 0;
      const failures = [];
      for (const entry of targets) {
        const result = await call('delete_entry', entry.id);
        if (result.ok) {
          removed += 1;
          delete state.testResults[entry.id];
        } else {
          failures.push(`${displayName(entry)}：${result.error || '删除失败'}`);
        }
      }
      if (failures.length) {
        setButtonLoading(confirm, false);
        errorEl.textContent = `已移除 ${removed} 个，${failures.length} 个失败：\n${failures.join('\n')}`;
        errorEl.classList.remove('hidden');
        await refreshEntries();
        return;
      }
      closeModal();
      await refreshEntries();
      toast(`已移除 ${removed} 个失效密钥`, {
        detail: '其余记录保持不变。',
        type: 'success'
      });
    });
  }

  function confirmDisablePrivacy() {
    if (!state.privacyMode) return;
    const content = `
      <div class="modal-header">
        <div class="modal-header-main">
          <h2 class="modal-title">退出隐私模式？</h2>
          <div class="modal-sub">退出后会重新显示完整记录。</div>
        </div>
        <button type="button" class="modal-close" data-close aria-label="关闭">${icon('x', 16)}</button>
      </div>
      <div class="delete-zone" style="margin-top:0">
        <div class="delete-zone-title">${icon('alert', 15)}请确认旁边没有其他人</div>
        <p>确认屏幕周围安全，再关闭隐私模式。</p>
      </div>
      <div class="modal-footer">
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-close>保持隐私模式</button>
          <button type="button" class="btn btn-danger" id="privacy-confirm">退出隐私模式</button>
        </div>
      </div>
    `;
    const overlay = createModal(content, { size: 'modal-sm', dismissible: true });
    $('#privacy-confirm', overlay)?.addEventListener('click', () => {
      closeModal();
      state.privacyMode = false;
      savePrivacyMode();
      applyPrivacyMode();
      toast('隐私模式已关闭', { detail: '已恢复显示完整记录信息。', type: 'info' });
    });
  }

  // ------------------------------------------------------------------------
  // 编辑 / 删除
  // ------------------------------------------------------------------------

  function openEditor(entryId = null, providerId = null, planId = null) {
    if (state.screen !== 'vault') return;
    if (state.batchTesting) {
      toast('正在检查全部密钥', { detail: '等检查结束后再编辑。', type: 'info' });
      return;
    }
    if (state.privacyMode) {
      privacyBlocked();
      return;
    }
    const entry = entryId ? state.entries.find((item) => item.id === entryId) : null;
    const entryBaseUrls = entry ? resolveEntryBaseUrls(entry) : { openai: '', anthropic: '' };
    const providerField = entry
      ? ''
      : `
          <div class="form-field">
            <label class="form-label" for="entry-provider">服务商模板</label>
            <select class="form-input form-select" id="entry-provider">
              <option value="">选择模板…</option>
              ${providerOptionsMarkup()}
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="entry-plan">套餐 / 计费</label>
            <select class="form-input form-select" id="entry-plan" disabled>
              <option value="">先选择服务商</option>
            </select>
          </div>
          <div class="form-field full">
            <div class="field-help" id="provider-hint">模板信息按 2026-12 整理，接入前请核对官网。</div>
          </div>
          <div class="form-field full hidden" id="custom-provider-row">
            <label class="checkbox-row"><input type="checkbox" id="custom-provider-remember"><span>保存为自定义服务商模板，下次可直接选择</span></label>
            <div class="field-help">不保存密钥。</div>
          </div>`;

    const content = `
      <div class="modal-header">
        <div class="modal-header-main">
          <h2 class="modal-title">${entry ? '编辑密钥' : '添加密钥'}</h2>
          <div class="modal-sub">内容只会写入本地加密文件，不会上传。</div>
        </div>
        <button type="button" class="modal-close" data-close aria-label="关闭">${icon('x', 16)}</button>
      </div>
      <form id="entry-form" novalidate>
        <div class="form-grid">
          ${providerField}
          <div class="form-field">
            <label class="form-label" for="entry-name"><span>名称 <span class="optional" style="color:var(--danger)">*</span></span></label>
            <input class="form-input" id="entry-name" name="name" type="text" value="${esc(entry?.name || '')}" placeholder="例如：OpenAI API" autocomplete="off" autofocus>
          </div>
          <div class="form-field">
            <label class="form-label" for="entry-service">服务商</label>
            <input class="form-input" id="entry-service" name="service" type="text" value="${esc(entry?.service || '')}" placeholder="例如：OpenAI" autocomplete="off">
          </div>
          <div class="form-field full">
            <label class="form-label" for="entry-alias">隐私别名 <span class="optional">隐私模式下只显示这个名称</span></label>
            <input class="form-input" id="entry-alias" name="alias" type="text" value="${esc(entry?.alias || '')}" placeholder="留空会自动显示为“凭据 XXXX”" autocomplete="off">
            <div class="field-help">不要包含服务商名称；和其他字段一起加密保存。</div>
          </div>
          <div class="form-field">
            <label class="form-label" for="entry-username">账号</label>
            <input class="form-input" id="entry-username" name="username" type="text" value="${esc(entry?.username || '')}" placeholder="可选" autocomplete="off">
          </div>
          <div class="form-field">
            <label class="form-label" for="entry-url">管理页面</label>
            <div class="input-with-action">
              <input class="form-input" id="entry-url" name="url" type="text" value="${esc(entry?.url || '')}" placeholder="https://" autocomplete="off">
              <button type="button" class="input-inline-action" data-open-url-input aria-label="打开管理页面">${icon('external', 16)}</button>
            </div>
          </div>
          <div class="form-field" id="entry-base-url-field">
            <label class="form-label" for="entry-base-url">OpenAI 接口地址</label>
            <input class="form-input" id="entry-base-url" name="base_url" type="text" value="${esc(entryBaseUrls.openai)}" placeholder="https://api.example.com/v1" autocomplete="off" spellcheck="false">
          </div>
          <div class="form-field" id="entry-base-url-anthropic-field">
            <label class="form-label" for="entry-base-url-anthropic">Anthropic 接口地址</label>
            <input class="form-input" id="entry-base-url-anthropic" name="base_url_anthropic" type="text" value="${esc(entryBaseUrls.anthropic)}" placeholder="https://api.example.com/anthropic" autocomplete="off" spellcheck="false">
          </div>
          <div class="form-field full" id="entry-base-help">
            <div class="field-help">填编程工具或 SDK 使用的地址；没有对应协议时留空。</div>
          </div>
          <div class="form-field full" id="entry-secret-field">
            <label class="form-label" for="entry-secret">API Key / 密码 <span class="optional">${entry?.has_secret ? '留空保持不变' : '只显示首尾'}</span></label>
            <div class="input-with-action">
              <input class="form-input" id="entry-secret" name="secret" type="password" value="" placeholder="${entry?.has_secret ? '粘贴新密钥以替换，留空保持原值' : '粘贴 API Key 或密码'}" autocomplete="off" spellcheck="false">
              <button type="button" class="input-inline-action" data-reveal-input aria-label="显示密钥">${icon('eye', 16)}</button>
            </div>
            <div class="field-help">${entry?.has_secret ? '已保存的密钥不会回填到输入框。' : '保存后完整密钥不会再显示，只保留首尾。'}</div>
            ${entry?.has_secret ? `<label class="clear-secret-row"><input type="checkbox" id="entry-clear-secret"><span>清除现有密钥</span></label>` : ''}
          </div>
          <div class="form-field full">
            <label class="form-label" for="entry-tags">标签 <span class="optional">用逗号分隔</span></label>
            <input class="form-input" id="entry-tags" name="tags" type="text" value="${esc((entry?.tags || []).join(', '))}" placeholder="可选，例如：工作, 客户A, 测试" autocomplete="off">
            <div class="field-help">模板默认带 国内/国外 与 订阅/按量；其余标签按需自己加，用来筛选。</div>
          </div>
          <div class="form-field full">
            <label class="form-label" for="entry-notes">备注</label>
            <textarea class="form-textarea" id="entry-notes" name="notes" placeholder="可选，记录用途、额度或续期提醒">${esc(entry?.notes || '')}</textarea>
          </div>
        </div>
        <div class="form-error hidden" id="entry-error"></div>
        <div class="modal-footer">
          <div class="kbd-hint"><span class="kbd">Ctrl</span><span>+</span><span class="kbd">Enter</span><span>保存</span></div>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" id="entry-test">${icon('activity', 14)}<span>保存并检查</span></button>
            <button type="button" class="btn btn-secondary" data-close>取消</button>
            <button type="submit" class="btn btn-primary" id="entry-save">${icon('check', 15)}<span>保存</span></button>
          </div>
        </div>
      </form>
    `;

    const overlay = createModal(content, { size: 'modal-entry', dismissible: false });
    const form = $('#entry-form', overlay);
    const nameInput = $('#entry-name', form);
    const errorEl = $('#entry-error', form);
    const secretInput = $('#entry-secret', form);
    const revealButton = $('[data-reveal-input]', form);
    const clearSecret = $('#entry-clear-secret', form);
    const submit = $('#entry-save', form);
    const providerSelect = $('#entry-provider', form);
    const planSelect = $('#entry-plan', form);
    const providerHint = $('#provider-hint', form);
    const customRow = $('#custom-provider-row', form);
    const customRemember = $('#custom-provider-remember', form);
    const testButton = $('#entry-test', form);
    const openUrlButton = $('[data-open-url-input]', form);

    const syncCustomRow = () => {
      const isCustom = providerSelect?.value === '__custom__';
      if (customRow) customRow.classList.toggle('hidden', !isCustom);
      if (!isCustom && customRemember) customRemember.checked = false;
    };

    const buildPayload = ({ saveTemplate = false } = {}) => {
      let providerId = providerSelect ? providerSelect.value : (entry?.provider_id || '');
      let planId = planSelect ? planSelect.value : (entry?.plan_id || '');
      if (providerSelect?.value === '__custom__') {
        providerId = 'custom';
        planId = 'custom';
        if (saveTemplate && customRemember?.checked) {
          const savedId = saveCustomProviderFromForm(form);
          if (savedId) providerId = savedId;
        }
      }
      return {
        id: entry?.id || null,
        name: nameInput.value.trim(),
        alias: $('#entry-alias', form).value.trim(),
        provider_id: providerId,
        plan_id: planId,
        service: $('#entry-service', form).value.trim(),
        username: $('#entry-username', form).value.trim(),
        url: $('#entry-url', form).value.trim(),
        base_url: $('#entry-base-url', form).value.trim(),
        base_url_anthropic: $('#entry-base-url-anthropic', form).value.trim(),
        secret: secretInput.value,
        clear_secret: Boolean(clearSecret?.checked),
        tags: parseTags($('#entry-tags', form).value),
        notes: $('#entry-notes', form).value
      };
    };

    const persistEntry = async (button, loadingLabel) => {
      const name = nameInput.value.trim();
      if (!name) {
        errorEl.textContent = '请填写名称。';
        errorEl.classList.remove('hidden');
        nameInput.focus();
        return null;
      }
      const payload = buildPayload({ saveTemplate: true });
      setButtonLoading(button, true, loadingLabel);
      const result = await call('save_entry', payload);
      if (!result.ok) {
        setButtonLoading(button, false);
        errorEl.textContent = result.error || '保存失败。';
        errorEl.classList.remove('hidden');
        return null;
      }
      closeModal();
      delete state.testResults[result.entry.id];
      if (!entry) {
        state.query = '';
        state.activeTag = null;
        els.searchInput.value = '';
        updateSearchClear();
      }
      const refreshed = await refreshEntries(result.entry.id);
      return refreshed ? result : null;
    };

    openUrlButton?.addEventListener('click', () => {
      const url = $('#entry-url', form).value.trim();
      if (!url) {
        toast('还没有填写管理页面', { detail: '先粘贴一个 https:// 地址。', type: 'info' });
        return;
      }
      call('open_url', url).then((result) => {
        if (!result.ok) toast('无法打开网址', { detail: result.error, type: 'error' });
      });
    });

    testButton?.addEventListener('click', async () => {
      const payload = buildPayload();
      if ((!payload.secret && !entry?.has_secret) || (payload.clear_secret && !payload.secret)) {
        toast('请先填写 API Key', { detail: '保存并检查需要一条密钥。', type: 'info' });
        return;
      }
      const saved = await persistEntry(testButton, '保存并检查…');
      if (!saved) return;
      scrollSelectedIntoView();
      toast('已保存', { detail: '正在检查连接…', type: 'info' });
      await testEntryConnection(saved.entry.id);
    });

    syncCustomRow();

    const setPlanOptions = (provider, selectedId = '') => {
      if (!planSelect) return;
      planSelect.disabled = !provider;
      planSelect.innerHTML = provider
        ? planOptionsMarkup(provider, selectedId)
        : '<option value="">先选择服务商</option>';
    };

    providerSelect?.addEventListener('change', () => {
      if (providerSelect.value === '__custom__') {
        setPlanOptions(null);
        if (planSelect) {
          planSelect.disabled = true;
          planSelect.innerHTML = '<option value="custom">自定义</option>';
        }
        if (providerHint) {
          providerHint.textContent = '填写名称、服务和接口地址；可保存为模板。';
        }
        syncCustomRow();
        return;
      }
      const provider = providerById(providerSelect.value);
      if (!provider) {
        setPlanOptions(null);
        if (providerHint) {
          providerHint.textContent = '模板信息按 2026-12 整理，接入前请核对官网。';
        }
        syncCustomRow();
        return;
      }
      const plan = defaultPlanFor(provider);
      setPlanOptions(provider, plan?.id || '');
      if (plan) applyProviderPlan(provider, plan, form);
      syncCustomRow();
    });

    planSelect?.addEventListener('change', () => {
      const provider = providerById(providerSelect?.value || '');
      const plan = planById(provider, planSelect.value);
      if (plan) applyProviderPlan(provider, plan, form);
    });

    if (providerSelect && providerId) {
      const provider = providerById(providerId);
      if (provider) {
        providerSelect.value = provider.id;
        const plan = planById(provider, planId) || defaultPlanFor(provider);
        setPlanOptions(provider, plan?.id || '');
        if (plan) applyProviderPlan(provider, plan, form);
      }
    }

    revealButton.addEventListener('click', () => {
      const showing = secretInput.type === 'text';
      secretInput.type = showing ? 'password' : 'text';
      revealButton.innerHTML = icon(showing ? 'eye' : 'eyeOff', 16);
      revealButton.setAttribute('aria-label', showing ? '显示密钥' : '隐藏密钥');
      secretInput.focus();
    });

    clearSecret?.addEventListener('change', () => {
      secretInput.disabled = clearSecret.checked;
      if (clearSecret.checked) {
        secretInput.value = '';
        secretInput.type = 'password';
        revealButton.innerHTML = icon('eye', 16);
      }
    });

    nameInput.addEventListener('input', () => errorEl.classList.add('hidden'));

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const saved = await persistEntry(submit, '保存中…');
      if (!saved) return;
      scrollSelectedIntoView();
      toast('已保存', { detail: saved.entry.name, type: 'success' });    });

    form.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        form.requestSubmit();
      }
    });
  }

  function openImportModal() {
    if (state.screen !== 'vault') return;
    if (state.batchTesting) {
      toast('正在检查全部密钥', { detail: '等检查结束后再导入。', type: 'info' });
      return;
    }
    if (state.privacyMode) {
      privacyBlocked();
      return;
    }

    const content = `
      <div class="modal-header">
        <div class="modal-header-main">
          <h2 class="modal-title">导入密钥</h2>
          <div class="modal-sub">每行一条：名称 + 分隔符 + API Key。内容只在本机解析。</div>
        </div>
        <button type="button" class="modal-close" data-close aria-label="关闭">${icon('x', 16)}</button>
      </div>

      <div class="import-help">
        <div class="import-help-title">支持的格式</div>
        <pre>OpenAI: sk-proj-xxxxxxxx
GitHub - ghp_xxxxxxxx
Anthropic。sk-ant-xxxxxxxx</pre>
        <div>分隔符支持冒号、破折号、句号、竖线、制表符；以 # 开头的行会被忽略。一次最多导入 500 条。</div>
      </div>

      <div class="form-field full">
        <label class="form-label" for="import-text">粘贴文本</label>
        <textarea class="form-textarea import-textarea" id="import-text" placeholder="OpenAI: sk-proj-...&#10;GitHub - ghp_...&#10;Anthropic。sk-ant-..." spellcheck="false"></textarea>
      </div>

      <div class="import-preview" id="import-preview">
        <div class="import-placeholder">粘贴内容后，这里会自动显示解析预览（密钥只显示首尾）。</div>
      </div>

      <div class="form-error hidden" id="import-error"></div>

      <div class="modal-footer">
        <div class="footer-note">完整密钥只保存在加密文件中，界面只显示首尾。</div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-close>取消</button>
          <button type="button" class="btn btn-primary" id="import-submit" disabled>${icon('check', 15)}<span>导入</span></button>
        </div>
      </div>
    `;

    const overlay = createModal(content, { dismissible: false });
    const textArea = $('#import-text', overlay);
    const previewEl = $('#import-preview', overlay);
    const errorEl = $('#import-error', overlay);
    const submit = $('#import-submit', overlay);
    let previewTimer = null;
    let previewSeq = 0;
    let importableCount = 0;

    const setError = (message) => {
      if (message) {
        errorEl.textContent = message;
        errorEl.classList.remove('hidden');
      } else {
        errorEl.classList.add('hidden');
      }
    };

    const renderPreview = (result) => {
      const items = result.items || [];
      const errors = result.errors || [];
      importableCount = items.length;
      submit.disabled = items.length === 0;
      submit.innerHTML = `${icon('check', 15)}<span>导入${items.length ? ` ${items.length} 条` : ''}</span>`;

      let html = '';
      if (items.length === 0 && errors.length === 0) {
        html = '<div class="import-placeholder">没有识别到内容。请按“名称: API Key”的格式粘贴。</div>';
      } else {
        html += '<div class="import-summary">';
        html += `<span>识别到 <b>${items.length}</b> 条</span>`;
        if (result.skipped) {
          html += `<span class="import-warning">${result.skipped} 行无法识别</span>`;
        }
        html += '</div>';

        if (items.length) {
          html += '<div class="import-rows">';
          html += items
            .slice(0, 12)
            .map(
              (item) => `
                <div class="import-row">
                  <span class="import-line">${item.line}</span>
                  <span class="import-name" title="${esc(item.name)}">${esc(item.name)}</span>
                  <span class="import-mask">${esc(item.preview)}</span>
                </div>
              `
            )
            .join('');
          if (items.length > 12) {
            html += `<div class="import-more">还有 ${items.length - 12} 条未在预览中显示</div>`;
          }
          html += '</div>';
        }

        if (errors.length) {
          html += '<div class="import-errors">';
          html += errors
            .slice(0, 3)
            .map(
              (error) =>
                `<div>第 ${error.line} 行：${esc(error.message)}</div>`
            )
            .join('');
          if (errors.length > 3) {
            html += `<div>还有 ${errors.length - 3} 行无法识别</div>`;
          }
          html += '</div>';
        }
      }
      previewEl.innerHTML = html;
      if (items.length === 0) {
        submit.disabled = true;
        submit.innerHTML = `${icon('check', 15)}<span>导入</span>`;
      }
    };

    const updatePreview = async () => {
      const text = textArea.value;
      if (!text.trim()) {
        previewSeq += 1;
        importableCount = 0;
        submit.disabled = true;
        submit.innerHTML = `${icon('check', 15)}<span>导入</span>`;
        setError('');
        previewEl.innerHTML =
          '<div class="import-placeholder">粘贴内容后，这里会自动显示解析预览（密钥只显示首尾）。</div>';
        return;
      }
      const seq = ++previewSeq;
      setError('');
      const result = await call('preview_import', text);
      if (seq !== previewSeq) return;
      if (!result.ok) {
        setError(result.error || '解析失败。');
        importableCount = 0;
        submit.disabled = true;
        return;
      }
      renderPreview(result);
    };

    textArea.addEventListener('input', () => {
      if (previewTimer) clearTimeout(previewTimer);
      previewTimer = setTimeout(updatePreview, 220);
    });

    textArea.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        if (!submit.disabled) submit.click();
      }
    });

    submit.addEventListener('click', async () => {
      if (submit.disabled) return;
      const text = textArea.value;
      setButtonLoading(submit, true, '正在导入…');
      const result = await call('import_entries', text);
      if (!result.ok) {
        setButtonLoading(submit, false);
        setError(result.error || '导入失败。');
        return;
      }
      closeModal();
      state.query = '';
      state.activeTag = null;
      els.searchInput.value = '';
      updateSearchClear();
      state.entries = Array.isArray(result.entries) ? result.entries : [];
      state.selectedId = result.ids?.[0] || null;
      normalizeActiveTag();
      invalidateHealthCheck();
      renderAll();
      scrollSelectedIntoView();
      toast(`已导入 ${result.count} 条记录`, {
        detail: result.skipped ? `另有 ${result.skipped} 行无法识别，已跳过。` : '完整密钥只会显示首尾。',
        type: 'success'
      });
    });

    setTimeout(() => textArea.focus(), 80);
  }

  async function refreshEntries(selectId) {
    const result = await call('list_entries');
    if (!result.ok) {
      toast('读取记录失败', { detail: result.error || '', type: 'error' });
      if (result.error && result.error.includes('锁定')) window.onAutoLock?.();
      return false;
    }
    state.entries = Array.isArray(result.entries) ? result.entries : [];
    if (selectId) state.selectedId = selectId;
    normalizeActiveTag();
    invalidateHealthCheck();
    renderAll();
    return true;
  }

  function openDeleteModal(entryId) {
    const entry = state.entries.find((item) => item.id === entryId);
    if (!entry) return;
    const list = filteredEntries();
    const index = list.findIndex((item) => item.id === entry.id);
    const nextId = list[index + 1]?.id || list[index - 1]?.id || null;

    const overlay = createModal(
      `
        <div class="modal-header">
          <div class="modal-header-main">
            <h2 class="modal-title">删除这条记录？</h2>
            <div class="modal-sub">删除后只能从 vault.bin.bak 自动备份中找回（如果存在）。</div>
          </div>
          <button type="button" class="modal-close" data-close aria-label="关闭">${icon('x', 16)}</button>
        </div>
        <div class="delete-zone" style="margin-top:0">
          <div class="delete-zone-title">${icon('alert', 15)}即将删除「${esc(entry.name)}」</div>
          <p>这会永久移除这条记录。请确认已经不再使用，或已备份保险库文件。</p>
        </div>
        <div class="form-error hidden" id="delete-error"></div>
        <div class="modal-footer">
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" data-close>取消</button>
            <button type="button" class="btn btn-danger" id="delete-confirm">${icon('trash', 14)}删除记录</button>
          </div>
        </div>
      `,
      { size: 'modal-sm', dismissible: true }
    );

    const confirm = $('#delete-confirm', overlay);
    const errorEl = $('#delete-error', overlay);
    confirm.addEventListener('click', async () => {
      setButtonLoading(confirm, true, '删除中…');
      const result = await call('delete_entry', entry.id);
      if (!result.ok) {
        setButtonLoading(confirm, false);
        errorEl.textContent = result.error || '删除失败。';
        errorEl.classList.remove('hidden');
        return;
      }
      closeModal();
      const refreshed = await refreshEntries(nextId);
      if (refreshed) {
        scrollSelectedIntoView();
        toast('已删除', { detail: entry.name, type: 'success' });
      }
    });
  }

  // ------------------------------------------------------------------------
  // 数据 / 备份
  // ------------------------------------------------------------------------

  async function openDataModal() {
    if (state.screen === 'vault' && state.privacyMode) {
      privacyBlocked();
      return;
    }
    const result = await call('get_data_info');
    if (!result.ok) {
      toast('无法读取数据信息', { detail: result.error || '', type: 'error' });
      return;
    }
    const info = result;
    const exists = Boolean(info.exists);
    const backupExists = Boolean(info.backup_exists);
    const statusText = exists
      ? `保险库已存在 · ${formatBytes(info.size)}`
      : '尚未创建保险库';
    const backupText = backupExists
      ? `自动备份存在 · ${formatBytes(info.backup_size)}`
      : '暂无自动备份';
    const content = `
      <div class="modal-header">
        <div class="modal-header-main">
          <h2 class="modal-title">存储与备份</h2>
          <div class="modal-sub">数据只保存在本机。复制 vault.bin 就是完整备份。</div>
        </div>
        <button type="button" class="modal-close" data-close aria-label="关闭">${icon('x', 16)}</button>
      </div>

      <div class="path-card">
        <div class="path-label">保险库文件</div>
        <div class="path-value" id="data-path">${esc(info.path)}</div>
        <div class="path-status">
          <span class="status-dot" style="background:${exists ? 'var(--success)' : 'var(--subtle)'};box-shadow:none"></span>
          <span class="${exists ? 'ok' : 'muted'}" id="data-status">${statusText}</span>
          <span>·</span>
          <span id="backup-status">${backupText}</span>
        </div>
        <div class="path-actions">
          <button type="button" class="btn btn-secondary btn-small" data-data-action="open-folder">${icon('folder', 14)}打开所在文件夹</button>
          <button type="button" class="btn btn-secondary btn-small" data-data-action="copy-path">${icon('copy', 14)}复制路径</button>
        </div>
      </div>

      <div class="data-note">
        备份同样受主密码保护。删除本地数据会连同自动备份一起移除，无法恢复。
      </div>

      <div class="data-grid">
        <button type="button" class="data-action" data-data-action="backup" ${exists ? '' : 'disabled'}>
          <span class="data-action-icon">${icon('download', 16)}</span>
          <span class="data-action-text">
            <span class="data-action-title">导出备份</span>
            <span class="data-action-sub">另存一份加密的 vault.bin</span>
          </span>
        </button>
        <button type="button" class="data-action danger" data-data-action="delete" ${exists || backupExists ? '' : 'disabled'}>
          <span class="data-action-icon">${icon('trash', 16)}</span>
          <span class="data-action-text">
            <span class="data-action-title">删除本地数据</span>
            <span class="data-action-sub">连同自动备份一起删除</span>
          </span>
        </button>
      </div>

      <div class="delete-zone hidden" id="delete-zone">
        <div class="delete-zone-title">${icon('alert', 15)}永久删除本地数据</div>
        <p>这会删除 vault.bin 和 vault.bin.bak。请输入“删除”两个字确认。</p>
        <div class="delete-confirm-row">
          <input class="form-input" id="delete-phrase" type="text" placeholder="输入：删除" autocomplete="off">
          <button type="button" class="btn btn-danger" data-data-action="confirm-delete">永久删除</button>
          <button type="button" class="btn btn-secondary" data-data-action="cancel-delete">取消</button>
        </div>
        <div class="form-error hidden" id="delete-error" style="margin-top:10px"></div>
      </div>

      <div class="data-footer-status" id="data-footer-status"></div>

      <div class="modal-footer">
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-close>完成</button>
        </div>
      </div>    `;

    const overlay = createModal(content, { size: 'modal-sm', dismissible: true });
    const deleteZone = $('#delete-zone', overlay);
    const deletePhrase = $('#delete-phrase', overlay);
    const deleteError = $('#delete-error', overlay);

    overlay.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-data-action]');
      if (!button) return;
      const action = button.dataset.dataAction;

      if (action === 'open-folder') {
        const res = await call('open_data_folder');
        if (!res.ok) toast('无法打开文件夹', { detail: res.error, type: 'error' });
        return;
      }

      if (action === 'copy-path') {
        const res = await call('copy_text', info.path);
        toast(res.ok ? '路径已复制' : '复制失败', {
          detail: res.ok ? info.path : res.error,
          type: res.ok ? 'success' : 'error'
        });
        return;
      }

      if (action === 'backup') {
        setButtonLoading(button, true, '正在备份…');
        const res = await call('backup');
        setButtonLoading(button, false);
        if (res.cancelled) return;
        if (res.ok) {
          toast('备份完成', { detail: res.path, type: 'success' });
          const footer = $('#data-footer-status', overlay);
          if (footer) footer.textContent = `最近备份：${res.path}`;
        } else {
          toast('备份失败', { detail: res.error, type: 'error' });
        }
        return;
      }

      if (action === 'delete') {
        deleteZone.classList.remove('hidden');
        deletePhrase.focus();
        return;
      }

      if (action === 'cancel-delete') {
        deleteZone.classList.add('hidden');
        deletePhrase.value = '';
        deleteError.classList.add('hidden');
        return;
      }

      if (action === 'confirm-delete') {
        if (deletePhrase.value.trim() !== '删除') {
          deleteError.textContent = '请输入“删除”两个字以确认。';
          deleteError.classList.remove('hidden');
          deletePhrase.focus();
          return;
        }
        setButtonLoading(button, true, '删除中…');
        const res = await call('delete_all_data', '删除');
        if (!res.ok) {
          setButtonLoading(button, false);
          deleteError.textContent = res.error || '删除失败。';
          deleteError.classList.remove('hidden');
          return;
        }
        closeModal();
        state.hint = '';
        toast('本地数据已删除', { detail: '保险库和自动备份都已移除。', type: 'success' });
        await showAuth('setup', {
          notice: '本地保险库数据已删除。你可以重新创建一个新的保险库。',
          refresh: true
        });
      }
    });

    deletePhrase?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        overlay.querySelector('[data-data-action="confirm-delete"]')?.click();
      }
    });
  }

  // ------------------------------------------------------------------------
  // 修改主密码 / 关于
  // ------------------------------------------------------------------------

  function openChangePasswordModal() {
    if (state.privacyMode) {
      privacyBlocked();
      return;
    }
    const content = `
      <div class="modal-header">
        <div class="modal-header-main">
          <h2 class="modal-title">修改主密码</h2>
          <div class="modal-sub">保存后旧密码立即失效，保险库会使用新密码重新加密。</div>
        </div>
        <button type="button" class="modal-close" data-close aria-label="关闭">${icon('x', 16)}</button>
      </div>
      <form id="password-form" novalidate>
        <div class="form-grid">
          <div class="form-field full">
            <label class="form-label" for="current-password">当前主密码</label>
            <div class="input-with-action">
              <input class="form-input" id="current-password" type="password" placeholder="输入当前主密码" autocomplete="current-password" autofocus>
              <button type="button" class="input-inline-action" data-reveal-input aria-label="显示密码">${icon('eye', 16)}</button>
            </div>
          </div>
          <div class="form-field">
            <label class="form-label" for="new-password">新主密码 <span class="optional">至少 8 个字符</span></label>
            <div class="input-with-action">
              <input class="form-input" id="new-password" type="password" placeholder="设置新密码" autocomplete="new-password">
              <button type="button" class="input-inline-action" data-reveal-input aria-label="显示密码">${icon('eye', 16)}</button>
            </div>
          </div>
          <div class="form-field">
            <label class="form-label" for="confirm-password">确认新主密码</label>
            <div class="input-with-action">
              <input class="form-input" id="confirm-password" type="password" placeholder="再输入一次" autocomplete="new-password">
              <button type="button" class="input-inline-action" data-reveal-input aria-label="显示密码">${icon('eye', 16)}</button>
            </div>
          </div>
          <div class="form-field full">
            <label class="form-label" for="password-hint">密码提示 <span class="optional">可选，会明文保存</span></label>
            <input class="form-input" id="password-hint" type="text" value="${esc(state.hint)}" placeholder="一句只有你自己看得懂的提示" autocomplete="off">
          </div>
        </div>
        <div class="form-error hidden" id="password-error"></div>
        <div class="modal-footer">
          <div class="footer-note">没有找回功能，请确认新密码已经记牢。</div>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" data-close>取消</button>
            <button type="submit" class="btn btn-primary" id="password-save">${icon('check', 15)}保存</button>
          </div>
        </div>
      </form>
    `;
    const overlay = createModal(content, { size: 'modal-sm', dismissible: false });
    const form = $('#password-form', overlay);
    const errorEl = $('#password-error', overlay);
    const submit = $('#password-save', overlay);

    $$('[data-reveal-input]', form).forEach((button) => {
      button.addEventListener('click', () => {
        const input = button.closest('.input-with-action').querySelector('input');
        const showing = input.type === 'text';
        input.type = showing ? 'password' : 'text';
        button.innerHTML = icon(showing ? 'eye' : 'eyeOff', 16);
        input.focus();
      });
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const current = $('#current-password', form).value;
      const password = $('#new-password', form).value;
      const confirm = $('#confirm-password', form).value;
      const hint = $('#password-hint', form).value.trim();
      if (!current) {
        errorEl.textContent = '请输入当前主密码。';
        errorEl.classList.remove('hidden');
        return;
      }
      if (password.length < 8) {
        errorEl.textContent = '新主密码至少需要 8 个字符。';
        errorEl.classList.remove('hidden');
        return;
      }
      if (password !== confirm) {
        errorEl.textContent = '两次输入的新主密码不一致。';
        errorEl.classList.remove('hidden');
        return;
      }
      setButtonLoading(submit, true, '正在重新加密…');
      const result = await call('change_password', current, password, hint);
      if (!result.ok) {
        setButtonLoading(submit, false);
        errorEl.textContent = result.error || '修改失败。';
        errorEl.classList.remove('hidden');
        return;
      }
      state.hint = hint;
      closeModal();
      toast('主密码已修改', { detail: '保险库已使用新密码重新加密。', type: 'success' });
    });
  }

  function openShortcutsModal() {
    const rows = [
      ['新增记录', 'Ctrl', 'N'],
      ['批量导入', 'Ctrl', 'I'],
      ['搜索', 'Ctrl', 'F'],
      ['编辑所选记录', 'Ctrl', 'E'],
      ['复制所选密钥', 'Ctrl', 'C'],
      ['立即锁定', 'Ctrl', 'L'],
      ['切换列表记录', '↑', '↓'],
      ['关闭窗口 / 弹窗', 'Esc']
    ];
    const content = `
      <div class="modal-header">
        <div class="modal-header-main">
          <h2 class="modal-title">键盘快捷键</h2>
        </div>
        <button type="button" class="modal-close" data-close aria-label="关闭">${icon('x', 16)}</button>
      </div>
      <div class="info-rows">
        ${rows
          .map(
            (row) => `
            <div class="info-row">
              <div class="info-label">${row[0]}</div>
              <div class="info-value">${row.slice(1).map((key) => `<span class="kbd">${key}</span>`).join(' ')}</div>
            </div>
          `
          )
          .join('')}
      </div>
      <div class="modal-footer">
        <div class="footer-note">复制密钥后 ${state.clipboardSeconds} 秒清除剪贴板；闲置 ${Math.round(state.idleSeconds / 60)} 分钟自动锁定。</div>
        <div class="modal-actions"><button type="button" class="btn btn-secondary" data-close>关闭</button></div>
      </div>
    `;
    createModal(content, { size: 'modal-xs', dismissible: true });
  }

  function openAboutModal() {
    if (state.privacyMode) {
      privacyBlocked();
      return;
    }
    const content = `
      <div class="modal-header">
        <div class="modal-header-main">
          <h2 class="modal-title">关于</h2>
        </div>
        <button type="button" class="modal-close" data-close aria-label="关闭">${icon('x', 16)}</button>
      </div>
      <div class="about-brand">
        <div class="about-logo">
          <svg viewBox="0 0 34 34" fill="none" aria-hidden="true">
            <rect x="1" y="1" width="32" height="32" rx="9" fill="#245C47"/>
            <rect x="1.5" y="1.5" width="31" height="31" rx="8.5" stroke="rgba(255,255,255,0.18)"/>
            <path d="M17 6.2 26 10v6.1c0 4.4-3.8 7.6-9 9.8-5.2-2.2-9-5.4-9-9.8V10Z" stroke="#F7F4ED" stroke-width="1.6" stroke-linejoin="round"/>
            <circle cx="17" cy="14.1" r="2.4" stroke="#F7F4ED" stroke-width="1.4"/>
            <path d="M17 16.5v3.2" stroke="#F7F4ED" stroke-width="1.4" stroke-linecap="round"/>
          </svg>
        </div>
        <div>
          <div class="about-name">API Key Vault</div>
          <div class="about-version">v${esc(state.version)} · Windows 本地版</div>
        </div>
      </div>
      <div class="about-block">
        <div>使用 AES-256-GCM 和 scrypt 的本地加密保险库。没有账号、云端同步或遥测。</div>
        <div style="margin-top:8px">复制密钥后 30 秒清除剪贴板；闲置 5 分钟自动锁定。</div>
        <div style="margin-top:8px">数据文件：<span style="font-family:var(--font-mono);font-size:9.5px;overflow-wrap:anywhere">${esc(state.dataPath || '尚未创建')}</span></div>
      </div>
      <div class="modal-footer">
        <div class="modal-actions">
          <button type="button" class="btn btn-primary" data-open-data>${icon('database', 15)}存储与备份</button>
          <button type="button" class="btn btn-secondary" data-close>关闭</button>
        </div>
      </div>
    `;
    const overlay = createModal(content, { size: 'modal-sm', dismissible: true });
    const dataButton = $('[data-open-data]', overlay);
    dataButton?.addEventListener('click', () => {
      closeModal();
      openDataModal();
    });
  }

  // ------------------------------------------------------------------------
  // 通用 Modal
  // ------------------------------------------------------------------------

  function createModal(content, options = {}) {
    closeModal();
    state.previousFocus = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `<div class="modal ${esc(options.size || '')}" role="dialog" aria-modal="true" tabindex="-1">${content}</div>`;
    els.modalRoot.appendChild(overlay);
    state.modal = overlay;

    $$('[data-close]', overlay).forEach((button) => button.addEventListener('click', closeModal));

    if (options.dismissible) {
      overlay.addEventListener('mousedown', (event) => {
        if (event.target === overlay) closeModal();
      });
    }

    const focusTarget =
      overlay.querySelector('[autofocus]') ||
      overlay.querySelector('input, textarea') ||
      overlay.querySelector('.modal');
    if (focusTarget) setTimeout(() => focusTarget.focus(), 60);
    return overlay;
  }

  function closeModal() {
    if (!state.modal) return;
    state.modal.remove();
    state.modal = null;
    if (state.previousFocus && typeof state.previousFocus.focus === 'function') {
      try {
        state.previousFocus.focus();
      } catch (error) {
        /* ignore */
      }
    }
    state.previousFocus = null;
    if (state.autoCheckPending) {
      setTimeout(maybeStartAutoHealthCheck, 300);
    }
    if (state.pendingHealthModal) {
      setTimeout(showPendingHealthModal, 280);
    }
  }

  // ------------------------------------------------------------------------
  // 设置菜单
  // ------------------------------------------------------------------------

  function hideSettingsMenu() {
    if (!els.settingsMenu) return;
    els.settingsMenu.classList.add('hidden');
    els.menuBtn?.setAttribute('aria-expanded', 'false');
  }

  function toggleSettingsMenu() {
    if (!els.settingsMenu.classList.contains('hidden')) {
      hideSettingsMenu();
      return;
    }
    els.settingsMenu.innerHTML = `
      <button type="button" class="menu-item" data-menu="test-all">
        ${icon('activity', 15)}<span class="menu-label">检查全部密钥</span>
      </button>
      <button type="button" class="menu-item" data-menu="privacy">
        ${icon('eyeOff', 15)}<span class="menu-label">隐私模式</span><span class="menu-shortcut">${state.privacyMode ? '已开启' : '关闭'}</span>
      </button>
      <div class="menu-separator"></div>
      <button type="button" class="menu-item" data-menu="import">
        ${icon('upload', 15)}<span class="menu-label">批量导入</span><span class="menu-shortcut">Ctrl I</span>
      </button>
      <button type="button" class="menu-item" data-menu="change-password">
        ${icon('lock', 15)}<span class="menu-label">修改主密码</span>
      </button>
      <button type="button" class="menu-item" data-menu="data">
        ${icon('database', 15)}<span class="menu-label">存储与备份</span>
      </button>
      <div class="menu-separator"></div>
      <button type="button" class="menu-item" data-menu="shortcuts">
        ${icon('keyboard', 15)}<span class="menu-label">快捷键</span>
      </button>
      <button type="button" class="menu-item" data-menu="about">
        ${icon('info', 15)}<span class="menu-label">关于</span><span class="menu-shortcut">v${esc(state.version)}</span>
      </button>
      <div class="menu-separator"></div>
      <button type="button" class="menu-item" data-menu="lock">
        ${icon('lock', 15)}<span class="menu-label">锁定保险库</span><span class="menu-shortcut">Ctrl L</span>
      </button>
    `;
    els.settingsMenu.classList.remove('hidden');
    els.menuBtn.setAttribute('aria-expanded', 'true');
    const rect = els.menuBtn.getBoundingClientRect();
    const width = 224;
    const left = Math.max(16, Math.min(window.innerWidth - width - 16, rect.right - width));
    els.settingsMenu.style.left = `${left}px`;
    els.settingsMenu.style.top = `${rect.bottom + 9}px`;
  }

  function bindSettingsMenu() {
    els.menuBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleSettingsMenu();
    });
    els.settingsMenu.addEventListener('click', (event) => {
      const item = event.target.closest('[data-menu]');
      if (!item) return;
      const action = item.dataset.menu;
      hideSettingsMenu();
      if (action === 'test-all') runAllTests();
      else if (action === 'privacy') togglePrivacyMode();
      else if (action === 'import') openImportModal();
      else if (action === 'change-password') openChangePasswordModal();
      else if (action === 'data') openDataModal();
      else if (action === 'shortcuts') openShortcutsModal();
      else if (action === 'about') openAboutModal();
      else if (action === 'lock') lockVault();
    });
    document.addEventListener('pointerdown', (event) => {
      if (els.settingsMenu.classList.contains('hidden')) return;
      if (els.settingsMenu.contains(event.target) || els.menuBtn.contains(event.target)) return;
      hideSettingsMenu();
    });
  }

  // ------------------------------------------------------------------------
  // 搜索 / 筛选
  // ------------------------------------------------------------------------

  function updateSearchClear() {
    if (!els.searchInput || !els.searchClear) return;
    els.searchClear.classList.toggle('hidden', !els.searchInput.value);
  }

  function clearFilters() {
    state.query = '';
    state.activeTag = null;
    els.searchInput.value = '';
    updateSearchClear();
    applyFilters();
    els.searchInput.focus();
  }

  function bindSearch() {
    const applySoon = debounce(() => applyFilters(), 70);
    els.searchInput.addEventListener('input', () => {
      state.query = els.searchInput.value;
      updateSearchClear();
      applySoon();
    });
    els.searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && els.searchInput.value) {
        event.preventDefault();
        state.query = '';
        els.searchInput.value = '';
        updateSearchClear();
        applyFilters();
      }
      if (event.key === 'Enter') {
        const list = filteredEntries();
        if (list.length) {
          event.preventDefault();
          selectEntry(state.selectedId || list[0].id);
          els.searchInput.blur();
        }
      }
    });
    els.searchClear.addEventListener('click', clearFilters);
    els.tagFilters.addEventListener('click', (event) => {
      const button = event.target.closest('[data-tag]');
      if (!button) return;
      state.activeTag = button.dataset.tag || null;
      applyFilters();
    });
  }

  // ------------------------------------------------------------------------
  // 列表宽度
  // ------------------------------------------------------------------------

  function clampListWidth(width) {
    let max = LIST_WIDTH_MAX;
    if (window.innerWidth <= 900) max = 360;
    else if (window.innerWidth <= 1100) max = 420;
    max = Math.min(max, Math.max(LIST_WIDTH_MIN, Math.round(window.innerWidth * 0.48)));
    const value = Number(width);
    const safe = Number.isFinite(value) ? Math.round(value) : LIST_WIDTH_DEFAULT;
    return Math.min(Math.max(safe, LIST_WIDTH_MIN), max);
  }

  function applyListWidth(width = state.listWidth) {
    state.listWidth = clampListWidth(width);
    if (els.content) els.content.style.setProperty('--list-width', `${state.listWidth}px`);
    if (els.listResizer) {
      els.listResizer.setAttribute('aria-valuemin', String(LIST_WIDTH_MIN));
      els.listResizer.setAttribute('aria-valuemax', String(LIST_WIDTH_MAX));
      els.listResizer.setAttribute('aria-valuenow', String(state.listWidth));
    }
  }

  let listWidthSaveTimer = null;

  function persistListWidth() {
    clearTimeout(listWidthSaveTimer);
    listWidthSaveTimer = setTimeout(() => {
      call('set_ui_pref', 'list_width', state.listWidth);
    }, 250);
  }

  function loadListWidth() {
    state.listWidth = clampListWidth(LIST_WIDTH_DEFAULT);
    applyListWidth(state.listWidth);
  }

  function bindListResizer() {
    const resizer = els.listResizer;
    if (!resizer) return;
    let drag = null;

    const finish = () => {
      if (!drag) return;
      drag = null;
      resizer.classList.remove('dragging');
      document.body.classList.remove('resizing-list');
      persistListWidth();
    };

    resizer.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      resizer.focus({ preventScroll: true });
      drag = {
        startX: event.clientX,
        startWidth: els.listPane?.getBoundingClientRect().width || state.listWidth
      };
      resizer.setPointerCapture?.(event.pointerId);
      resizer.classList.add('dragging');
      document.body.classList.add('resizing-list');
    });

    resizer.addEventListener('pointermove', (event) => {
      if (!drag) return;
      applyListWidth(drag.startWidth + event.clientX - drag.startX);
    });

    resizer.addEventListener('pointerup', finish);
    resizer.addEventListener('pointercancel', finish);
    resizer.addEventListener('lostpointercapture', finish);

    resizer.addEventListener('dblclick', () => {
      applyListWidth(LIST_WIDTH_DEFAULT);
      persistListWidth();
    });

    resizer.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'Home') applyListWidth(LIST_WIDTH_MIN);
      else if (event.key === 'End') applyListWidth(LIST_WIDTH_MAX);
      else applyListWidth(state.listWidth + (event.key === 'ArrowRight' ? 16 : -16));
      persistListWidth();
    });

    window.addEventListener('resize', () => applyListWidth(state.listWidth));
  }

  // ------------------------------------------------------------------------
  // 事件绑定
  // ------------------------------------------------------------------------

  function bindStaticEvents() {
    els.newBtn.addEventListener('click', () => openEditor(null));
    els.importBtn.addEventListener('click', () => openImportModal());
    els.lockBtn.addEventListener('click', () => lockVault());
    els.dataLink.addEventListener('click', () => openDataModal());
    els.privacyBtn.addEventListener('click', togglePrivacyMode);
    els.testAllBtn.addEventListener('click', runAllTests);
    els.batchCancel.addEventListener('click', cancelBatchTesting);
    bindSearch();
    bindSettingsMenu();

    els.entryList.addEventListener('click', (event) => {
      const copyButton = event.target.closest('[data-row-copy]');
      if (copyButton) {
        event.preventDefault();
        event.stopPropagation();
        copySelectedSecret(copyButton.dataset.rowCopy);
        return;
      }
      const emptyAction = event.target.closest('[data-empty-action]');
      if (emptyAction) {
        if (emptyAction.dataset.emptyAction === 'new') openEditor(null);
        else clearFilters();
        return;
      }
      const row = event.target.closest('[data-entry-id]');
      if (row) selectEntry(row.dataset.entryId);
    });

    els.entryList.addEventListener('dblclick', (event) => {
      if (event.target.closest('[data-row-copy]')) return;
      const row = event.target.closest('[data-entry-id]');
      if (row) openEditor(row.dataset.entryId);
    });

    els.detailPane.addEventListener('click', (event) => {
      const providerButton = event.target.closest('[data-provider]');
      if (providerButton) {
        openEditor(null, providerButton.dataset.provider);
        return;
      }
      const emptyAction = event.target.closest('[data-empty-action]');
      if (emptyAction) {
        if (emptyAction.dataset.emptyAction === 'new') openEditor(null);
        else clearFilters();
        return;
      }
      const button = event.target.closest('[data-detail-action]');
      if (!button) return;
      const action = button.dataset.detailAction;
      if (action === 'test') testEntryConnection(state.selectedId, { button });
      else if (action === 'privacy-off') confirmDisablePrivacy();
      else if (action === 'edit') openEditor(state.selectedId);
      else if (action === 'delete') openDeleteModal(state.selectedId);
      else if (action === 'copy') copySelectedSecret(state.selectedId);
      else if (action === 'copy-base-url') {
        const baseUrl = button.dataset.url || '';
        call('copy_text', baseUrl).then((result) => {
          toast(result.ok ? '接口地址已复制' : '复制失败', {
            detail: result.ok ? baseUrl : result.error,
            type: result.ok ? 'success' : 'error'
          });
        });
      }
      else if (action === 'open-url') {
        const url = button.dataset.url || '';
        call('open_url', url).then((result) => {
          if (!result.ok) toast('无法打开网址', { detail: result.error, type: 'error' });
        });
      }
    });

    els.menuBtn.setAttribute('aria-expanded', 'false');
    document.addEventListener('keydown', handleGlobalKeydown, true);
    document.addEventListener('contextmenu', (event) => {
      if (!event.target.closest('input, textarea')) event.preventDefault();
    });
    window.addEventListener('beforeunload', () => {
      // 后端 closing 事件会清理剪贴板；这里只是避免页面刷新。
      hideSettingsMenu();
    });
  }

  function handleGlobalKeydown(event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      const entryForm = document.getElementById('entry-form');
      if (entryForm) {
        event.preventDefault();
        event.stopPropagation();
        entryForm.requestSubmit();
        return;
      }
    }

    if (event.key === 'F5' || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'r')) {
      event.preventDefault();
      return;
    }

    if (event.key === 'Escape') {
      if (state.modal) {
        event.preventDefault();
        closeModal();
        return;
      }
      if (els.settingsMenu && !els.settingsMenu.classList.contains('hidden')) {
        event.preventDefault();
        hideSettingsMenu();
        return;
      }
      if (document.activeElement === els.searchInput && els.searchInput.value) {
        event.preventDefault();
        clearFilters();
        return;
      }
      return;
    }

    if (state.screen !== 'vault' || state.modal) return;
    const mod = event.ctrlKey || event.metaKey;

    if (mod && event.key.toLowerCase() === 'i') {
      event.preventDefault();
      openImportModal();
      return;
    }
    if (mod && event.key.toLowerCase() === 'n') {
      event.preventDefault();
      openEditor(null);
      return;
    }
    if (mod && event.key.toLowerCase() === 'f') {
      event.preventDefault();
      els.searchInput.focus();
      els.searchInput.select();
      return;
    }
    if (mod && event.key.toLowerCase() === 'l') {
      event.preventDefault();
      lockVault();
      return;
    }
    if (mod && event.key.toLowerCase() === 'e') {
      event.preventDefault();
      if (state.selectedId) openEditor(state.selectedId);
      return;
    }
    if (mod && event.key.toLowerCase() === 'c') {
      const active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) return;
      if (window.getSelection()?.toString()) return;
      if (state.selectedId) {
        event.preventDefault();
        copySelectedSecret(state.selectedId);
      }
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const active = document.activeElement;
      if (active && active.tagName === 'TEXTAREA') return;
      if (window.getSelection()?.toString()) return;
      event.preventDefault();
      moveSelection(event.key === 'ArrowDown' ? 1 : -1);
    }
  }

  // ------------------------------------------------------------------------
  // 锁定 / 自动锁定 / 活动检测
  // ------------------------------------------------------------------------

  async function lockVault() {
    if (state.screen !== 'vault') return;
    hideSettingsMenu();
    closeModal();
    await call('lock');
    clearVaultState();
    await showAuth('login', { notice: '保险库已锁定。', refresh: true });
  }

  function handleAutoLock(reason) {
    if (state.screen !== 'vault') return;
    closeModal();
    hideSettingsMenu();
    clearVaultState();
    showAuth('login', {
      notice: reason || '长时间没有操作，保险库已自动锁定。',
      refresh: true
    });
  }

  window.onAutoLock = () =>
    handleAutoLock('长时间没有操作，保险库已自动锁定。');

  function startSessionPolling() {
    sessionTimer = setInterval(async () => {
      if (state.screen !== 'vault') return;
      const result = await call('session_state');
      if (result.ok && !result.unlocked) handleAutoLock(result.reason);
    }, 2500);
  }

  function startActivityTracking() {
    const recordActivity = throttle(() => {
      if (state.screen === 'vault') call('touch');
    }, 15000);
    ['pointerdown', 'keydown', 'mousemove', 'wheel'].forEach((name) => {
      document.addEventListener(name, recordActivity, { passive: true });
    });
  }

  // ------------------------------------------------------------------------
  // Toast
  // ------------------------------------------------------------------------

  function clearToasts() {
    if (els.toastRoot) els.toastRoot.innerHTML = '';
  }

  function toast(title, options = {}) {
    const type = options.type || 'success';
    const detail = options.detail || '';
    const element = document.createElement('div');
    element.className = 'toast';
    const iconName = type === 'error' ? 'alert' : type === 'info' ? 'info' : 'check';
    element.innerHTML = `
      <div class="toast-icon ${type === 'error' ? 'error' : type === 'info' ? 'info' : ''}">${icon(iconName, 14)}</div>
      <div class="toast-content">
        <div class="toast-title">${esc(title)}</div>
        ${detail ? `<div class="toast-detail">${esc(detail)}</div>` : ''}
      </div>
    `;
    while (els.toastRoot.children.length >= 4) {
      els.toastRoot.firstElementChild.remove();
    }
    els.toastRoot.appendChild(element);
    const remove = () => {
      element.classList.add('removing');
      setTimeout(() => element.remove(), 230);
    };
    const timer = setTimeout(remove, options.duration || 3600);
    element.addEventListener('click', () => {
      clearTimeout(timer);
      remove();
    });
  }

  // ------------------------------------------------------------------------
  // 初始化
  // ------------------------------------------------------------------------

  function start() {
    cacheElements();
    bindStaticEvents();
    loadListWidth();
    bindListResizer();
    loadPrivacyMode();
    applyPrivacyMode();
    startActivityTracking();
    startSessionPolling();
    setInterval(refreshQuotaCountdowns, 30000);
    state.initialized = true;

    // pywebview 注入 API 的时机可能早于/晚于页面脚本：
    // 事件 + 轮询双保险，避免偶尔停在启动画面。
    window.addEventListener('pywebviewready', boot);
    const apiWatch = setInterval(() => {
      if (state.booted) {
        clearInterval(apiWatch);
        return;
      }
      if (api()) boot();
    }, 250);
    setTimeout(boot, 30);
    setTimeout(() => {
      if (!state.booted) {
        splashError('正在准备本地保险库，请稍候…');
      }
    }, 12000);

    window.addEventListener('error', (event) => {
      if (!event.message) return;
      call('report_js_error', `${event.message}\n${event.filename}:${event.lineno}`);
    });
    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason && (event.reason.stack || event.reason.message || event.reason);
      if (reason) call('report_js_error', String(reason));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
