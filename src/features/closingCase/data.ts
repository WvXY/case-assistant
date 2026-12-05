import type { ClosingCaseResult, ClosingLanguageCode } from '@/src/lib/gemini';

export const CLOSING_LANGUAGES: ClosingLanguageCode[] = ['EN', 'JP', 'TC', 'SC', 'KR'];

export const LANGUAGE_META: Record<ClosingLanguageCode, { short: string; label: string }> = {
  EN: { short: 'EN', label: 'English' },
  JP: { short: 'JP', label: '日本語 (Japanese)' },
  TC: { short: 'TC', label: '繁體中文 (Traditional Chinese)' },
  SC: { short: 'SC', label: '简体中文 (Simplified Chinese)' },
  KR: { short: 'KR', label: '한국어 (Korean)' }
};

/** The closing email for one language, falling back to the closest available version. */
export function emailForLanguage(res: ClosingCaseResult, lang: ClosingLanguageCode): string {
  switch (lang) {
    case 'EN': return res.closingEmailEN || res.closingEmail;
    case 'JP': return res.closingEmailJP || res.closingEmail;
    case 'TC': return res.closingEmailTC || res.closingEmailCN || res.closingEmail;
    case 'SC': return res.closingEmailSC || res.closingEmailCN || res.closingEmail;
    case 'KR': return res.closingEmailKR || res.closingEmailEN || res.closingEmail;
    default: return res.closingEmail;
  }
}

export type SampleKind = 'NORMAL_EN' | 'NORMAL_JP' | 'GHOST';

export const INSTRUCTION_CHIPS = [
  { label: 'Thank customer', text: 'Thank the customer for their patience, partnership, and collaboration throughout our investigation.' },
  { label: 'Contact if reoccurs', text: 'Let the customer know they can contact us if this issue reoccurs.' },
  { label: 'Here to help', text: 'Reassure them that we are always here and happy to help anytime.' },
  { label: '15-day reopen', text: 'Remind them they can reply to reopen within 15 days; after that, open a new case.' },
  { label: 'Questionnaire invite', text: 'Invite them to complete the upcoming simple questionnaire to share their feedback.' }
];

// Realistic mixed case notes sample with English customer inbound
export const SAMPLE_NORMAL_CASE_NOTES = `=== Case #48920194 - MySQL Database Out-of-Memory & Replication Lag ===
Customer: Kenji Sato (CyberWave Inc., Account ID: cyberwave-prod)
Priority: P2
Initial Inbound:
"Hi Support, our MySQL 8.0 read replica 'db-replica-tokyo' is throwing frequent out-of-memory errors and replication lag has grown to over 3,600 seconds. Our read-heavy services are serving stale data. Can you check whether the buffer pool is undersized or if there is a replication deadlock?"

[Official Support Response sent on 2026-07-20 14:15 JST by Support]:
"Hello Kenji, thank you for reaching out to our support team.
I have reviewed your database instance metrics and logs:
1. Memory Utilization: We observed that memory hit 98.4% during peak table joins around 12:30 JST due to join_buffer_size and sort_buffer_size being configured above recommended parameters for your 4 vCPU / 16GB tier.
2. Replication Lag: Binary log replication threads were blocked by an unindexed full-table update on 'order_events'.
Recommendations provided:
- Adjusted innodb_buffer_pool_size to 11811160064 bytes (approx 70% of memory).
- Added composite index on (tenant_id, created_at) to avoid table lock contention.
- Verified replication lag dropped back to 0 seconds.
Official doc reference: https://dev.mysql.com/doc/refman/8.0/en/replication-administration-status.html"

[Customer Reply on 2026-07-21 11:20 JST]:
"Thank you! We applied the recommended buffer adjustments and added the composite index in our staging and production databases. Memory usage has stabilized at 68% and replication lag has remained at 0 seconds for the past 18 hours. Everything is operating normally now. You may proceed to close this case. Thanks for the quick and thorough assistance!"`;

// Mixed-language sample: Japanese customer inbound + English internal engineer notes
export const SAMPLE_JP_MIXED_CASE_NOTES = `=== Case #49201855 - API 504 Gateway Timeout ===
Customer: 佐藤 健一 (Account ID: tokyo-fintech-api)
Priority: P2
Initial Inbound:
"サポートご担当者様、お世話になっております。弊社の API サービス 'payment-gateway' において、昨日から断続的に 504 Gateway Timeout が発生しております。原因の調査をお願いいたします。"

[Internal Engineer Telemetry Notes (English)]:
- Checked application request logs & proxy latency metrics for the affected service.
- Found downstream database connection pool exhaustion during traffic spikes (max_connections=100 reached).
- Advised customer to cap application concurrency and increase database max_connections to 500.
- Docs shared: https://dev.mysql.com/doc/refman/8.0/en/too-many-connections.html

[Customer Reply on 2026-07-22 15:40 JST]:
"ご案内いただいたコネクションプールの設定変更と max_connections の調整を実施したところ、504 エラーは完全に解消し、昨日から安定して稼働しております。本ケースはクローズしていただいて問題ございません。迅速なご対応ありがとうございました。"`;

export const SAMPLE_GHOST_CASE_NOTES = `=== Case #50192841 - Load Balancer HTTP 502 Bad Gateway ===
Customer: David Lin (NovaPay Tech, Account ID: novapay-prod)
Priority: P2
Initial Inbound:
"Hello, our load balancer is randomly returning HTTP 502 Bad Gateway errors on path /api/v2/checkout. It happens approximately 2-3 times an hour. We need urgent investigation on why backend connections are being dropped."

[Official Support Response sent on 2026-07-16 16:30 JST]:
"Hello David, thank you for contacting our support team.
We inspected your load balancer access logs and Kubernetes cluster events between 14:00 and 16:00 JST.
Key findings:
1. The 502 errors correlate with 'backend_timeout' where the container application took longer than the 30-second backend timeout to return HTTP headers during GC pauses.
2. In addition, the upstream pods were receiving SIGTERM during autoscaling scale-down events without a preStop hook sleep, causing abrupt socket closures.
Actions recommended:
- Added preStop sleep lifecycle hook (sleep 15) to allow graceful connection draining before termination.
- Increased the backend timeout to 60 seconds.
- Reference guide: https://kubernetes.io/docs/concepts/containers/container-lifecycle-hooks/
Please let us know once you have tested this configuration."

[Internal Case Telemetry Notes]:
- Customer has not replied to our initial investigation and recommendations for 6 consecutive business days.
- Reminder ping sent on 2026-07-19 with no customer acknowledgment.
- All health checks report healthy. Closing case due to lack of customer response as per standard no-response close policy.`;
