// Realistic notes with scattered thoughts, multiple timezones, and various link types
export const SAMPLE_RAW_NOTES = `Customer called in with urgent production outage.
Started seeing issues around 2026-10-02 18:30 UTC (which is 11:30 PDT / 03:30 JST next day).
Spike peaked at 2026-10-02 19:15 UTC.
Product: Kubernetes Ingress & Load Balancer.
Account ID: enterprise-payments-prod-991
Business impact: Checkout service returning 502 Bad Gateway for ~18% of user transactions, high revenue loss.

Observations & Logs:
- Load balancer logs show "backend_timeout" after the 30s backend timeout
- Ingress controller logs show upstream Envoy sidecar dropping connection abruptly
- Relevant log query: https://logs.example.com/search?q=service%3Dcheckout%20level%3Derror
- Public documentation consulted: https://kubernetes.io/docs/concepts/containers/container-lifecycle-hooks/
- Internal playbook checked: https://wiki.example.com/playbooks/ingress-502-troubleshooting
- Looked up previous bug: https://tracker.example.com/issues/39201948 (similar keepalive race condition)

Lab reproduction:
- Yes, reproduced in my test cluster by setting the backend timeout to 10s and sending heavy concurrent POST requests while terminating a pod.

Hypothesis:
Pods lack a preStop sleep hook and the container keepalive timeout is shorter than the load balancer backend timeout (30s), so the load balancer sends requests to pods that are already shutting down.

Need from engineering: confirm whether the recommended preStop hook is enough or if a platform fix is needed.`;

/** Unique http(s) links in the text. */
export function extractLinks(text: string): string[] {
  return Array.from(new Set(text.match(/(https?:\/\/[^\s)\]]+)/g) || []));
}

/** Rough completeness: "Label: value" lines in the output that are filled vs. empty. */
export function templateCompleteness(filledText: string): { filled: number; blank: number } | null {
  if (!filledText.trim()) return null;
  let filled = 0;
  let blank = 0;
  for (const line of filledText.split('\n')) {
    const t = line.trim();
    if (!t || /^https?:/i.test(t)) continue;
    const m = t.match(/^(?:[-*•]\s*|[a-z0-9]{1,2}[.)]\s*)?([^:]{1,80}):\s*(.*)$/i);
    if (!m) continue;
    const value = m[2].trim();
    if (value && value !== 'Yes/No') filled++;
    else blank++;
  }
  return filled + blank > 0 ? { filled, blank } : null;
}

/** Saves text as a dated .txt download named after `name`. */
export function downloadText(text: string, name: string) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'escalation';
  a.href = url;
  a.download = `${slug}-${new Date().toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const SMALL_BUTTON =
  'rounded-lg h-8 px-2 text-[12px] font-medium border border-border flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed';
