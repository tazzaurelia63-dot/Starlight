> 历史协议和可选自托管适配器。6.1.3 正在使用的公共站不部署本目录，也不将贺卡上传至下列任何历史前端。当前公网服务和迁移方式见 [主说明](../README.md)。

# 星光圣诞树 · 贺卡寄存 · 兼容第 4、5、6 版

## 6.1.1 同源安装

主目录的 `npm run serve` 使用 `local.mjs`，复用下述请求协议与校验逻辑，替换存储绑定为本机 SQLite。启动时和每隔 30 分钟清理到期行，读取时另行判断到期。仅服务 release 的固定文件清单。代理与持久化见 [部署步骤](../README.md)。进程日志避免包含卡片正文、对象标识及撤回凭据。服务切换不复制现存对象。

## 既有独立服务

本服务使用 Worker ESM 和 R2 的 BUCKET 绑定。6.1 星光拾忆入口为 https://vapor-mist-wave.pagey.site/ ，6.0.1 入口为 https://ember-flame-krypton.pagey.site/ ，6.0 Pagey 入口为 https://olive-drift-raven.pagey.site/ ，原 6.0 独立预览为 https://starlight-polar-night.focusedlion128.chatgpt.site/ ，5.0 前端为 https://garnet-pebble-breeze.pagey.site/ ，原前端为 https://canvas-quince-pigeon.pagey.site/ 。作品先在浏览器以 AES-256-GCM 加密。服务仅存储以 NG4 开头的编码密文、有效期与撤回凭据摘要。不要记录请求正文、解密片段或撤回凭据。完整链接持有者可读取内容。

- GET /v4/status 检查存储可用性。
- POST /v4/card 接收 text/plain，最多 975000 个 ASCII 字节。返回随机 ID、到期时间和仅发送者保留的删除凭据。
- GET /v4/card/{id} 匿名读回密文，每次检查 30 天期限，过期返回 410 或已清理后的 404。服务在到期读取和新建时分批清理，物理清除可能延迟。
- POST /v4/card/{id}/remove 验证撤回凭据，移除后读取返回 404。不能撤回已保存的副本。

每 UTC 日限制约 310 个在库作品，按对象前缀统计，非并发硬限额。来源检查用于浏览器跨域，不能代替服务端防滥用措施。大规模推广前需配置流量限制、生命周期和成本告警。

变更前端域名时同步更新 worker/index.js 与 scripts/test.mjs 的来源列表。继续为尚有效的旧版链接提供读取权限。保留 R2 存储与路径。服务端仅发布构建目录。用 node scripts/test.mjs、bash scripts/build.sh 和 node scripts/validate-artifact.mjs 依次验证、构建与检查。升级后从实际前端测试写入、回读、刷新和撤回，禁止使用真实私人照片做发布测试。
