export const NOTICE_CATEGORIES=Object.freeze({run_connected:1,stage_completed:2,handoff:4,approval_waiting:8,workflow_complete:16});
export const ALL_NOTICE_CATEGORIES=31;
export const NOTICE_TEMPLATES=Object.freeze({
  run_connected:'**Pidailey Workflow**\nA new workflow run is connected. Open your private Console for details.',
  stage_completed:'**Pidailey Workflow**\nA workflow stage has completed. Open your private Console for details.',
  handoff:'**Pidailey Workflow**\nA workflow handoff is ready for review in your private Console.',
  approval_waiting:'**Pidailey Workflow**\nAn approval is awaiting your review in your private Console.',
  workflow_complete:'**Pidailey Workflow**\nA workflow run is complete. Open your private Console for details.',
  test:'**Pidailey Workflow**\nThis is the notification test you requested. No workflow information is included.'
});
export function snowflake(v){return typeof v==='string'&&/^[1-9][0-9]{16,19}$/.test(v)&&BigInt(v)<=18446744073709551615n}
export function nonce(v){return typeof v==='string'&&/^[A-Za-z0-9_-]{22,24}$/.test(v)}
export function validNotice(v){return !!v&&Object.keys(v).sort().join(',')==='category,channelId,guildId,nonce'&&snowflake(v.guildId)&&snowflake(v.channelId)&&nonce(v.nonce)&&typeof v.category==='string'&&Object.hasOwn(NOTICE_TEMPLATES,v.category)}
