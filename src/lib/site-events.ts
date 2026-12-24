/**
 * 站点事件推送（ovo_system 内容生产线 v1.3 站点对接契约）
 *
 * 站点作为执行端：mod 的创建/修改/发布/下架/删除操作触发事件，经 HTTPS webhook
 * 回写 ovo_system 编排端状态机（POST /api/content-pipeline/site-events）。
 *
 * 契约要点：
 * - 信封 { eventId, type, occurredAt, source, ref, payload? }；payload 仅摘要级，禁止正文
 * - 鉴权 HMAC-SHA256：hex(secret, `${eventId}.${type}.${ref}.${occurredAt}`)，放 x-ovo-signature 头
 * - fire-and-forget：失败只 warn 不阻断 mod 操作；事件不缓冲重放（丢事件 = 编排端状态延迟，可接受）
 *
 * 环境变量（缺省 = 推送关闭，安静跳过）：
 * - OVO_PIPELINE_EVENTS_URL  编排端汇入端点，如 http://127.0.0.1:19527/api/content-pipeline/site-events
 * - OVO_PIPELINE_EVENTS_SECRET  与渠道 capabilities.eventSecret 一致的共享密钥
 * - OVO_PIPELINE_EVENTS_SOURCE 站点注册表 id（= ChannelProfile.siteRef）
 */
import { createHmac, randomUUID } from "node:crypto";

export type SiteEventType =
  | "post.created"
  | "post.updated"
  | "post.published"
  | "post.unpublished"
  | "post.deleted";

export type SiteEventPayload = {
  slug?: string;
  title?: string;
  url?: string;
  channelId?: string;
  published?: boolean;
};

export function emitSiteEvent(
  type: SiteEventType,
  ref: string,
  payload: SiteEventPayload = {},
): void {
  const url = process.env.OVO_PIPELINE_EVENTS_URL;
  const secret = process.env.OVO_PIPELINE_EVENTS_SECRET;
  const source = process.env.OVO_PIPELINE_EVENTS_SOURCE;
  if (!url || !secret || !source) return;

  const eventId = randomUUID();
  const occurredAt = new Date().toISOString();
  const signature = `sha256=${createHmac("sha256", secret)
    .update(`${eventId}.${type}.${ref}.${occurredAt}`)
    .digest("hex")}`;

  void fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-ovo-signature": signature,
    },
    body: JSON.stringify({ eventId, type, occurredAt, source, ref, payload }),
    signal: AbortSignal.timeout(3000),
  }).catch((error) => {
    console.warn(`[site-events] ${type} ${ref} 推送失败：`, (error as Error).message);
  });
}
