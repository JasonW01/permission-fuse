# 权限保险丝 / Permission Fuse

权限保险丝是一个 imToken 10 周年 AI 共创参赛原型：它把 dApp、AI Agent、订阅扣款等长期权限变成用户能看懂、能调节、能撤销的「保险丝」。

The project is a Level 1 mock-only interactive prototype. It does not connect to a wallet, sign messages, broadcast transactions, or use real assets.

## 作品说明 / Project

中文：权限保险丝用四步流程展示长期授权的安全边界：选择场景、设置额度/周期/到期/允许对象、生成可读权限卡、演练一次越界请求。它适合解释 AI Agent、订阅扣款和自动化交易权限为什么需要“可见、可调、可撤销”。

English: Permission Fuse is a four-step prototype for making long-lived wallet permissions visible, adjustable, and revocable. It covers scenario selection, fuse limits, a readable permission card, and a breach rehearsal for blocked requests.

最终完成度 / Final completion status: 可交互原型

实现等级 / Implementation level: Level 1 Mock Adapter prototype

## 运行 / Run

中文：直接用浏览器打开 `index.html` 或 `src/index.html`。无需安装依赖、无需启动服务。

English: Open `index.html` or `src/index.html` directly in a browser. No install step or dev server is required.

## 部署 / Deploy

中文：这是静态网页。可把整个目录上传到 GitHub Pages、Vercel、Netlify 或任意静态托管服务。根目录 `index.html` 会跳转到 `src/index.html`。

English: This is a static website. You can deploy the directory to GitHub Pages, Vercel, Netlify, or any static host. The root `index.html` redirects to `src/index.html`.

## Safety Boundary

- Mock data only.
- No real mnemonic, private key, wallet password, or keystore.
- No wallet connection, RPC, external API, signing, or broadcasting.
- Policy results are local fixtures and should not be treated as security guarantees.

## Token Core Mapping

使用层级
Level 1：Mock Adapter 原型。当前按 Token Core 能力边界设计接口，未真实调用。

引用包
`tcx-wasm`：浏览器桥接包，未来可把权限签署接入本地 Token Core 能力。

`tcx-eth`：ETH 账户消息签名与交易签名能力。

`tcx-keystore`：keystore 创建/导入能力，未来可结合 Passkey PRF envelope 做本地权限解锁。

能力映射
权限声明签署：`tcx-wasm` / `tcx-eth`，能力 `sign_message`，当前实现 Mock。

受限交易签署：`tcx-wasm` / `tcx-eth`，能力 `sign_tx`，当前实现 Mock。

本地权限解锁：`tcx-wasm` / `tcx-keystore`，能力 `create_keystore` 的 `prfKey` 模式，当前实现为概念映射。

边界与安全
权限执行、额度检查、风险评分、合约验证、交易模拟和广播都不是当前 Token Core 实现；本原型只展示本地 Mock 策略和可读确认。
