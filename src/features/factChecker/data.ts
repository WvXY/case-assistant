export const sampleFactCheckEmail = (team: string) => `Hello Alex,

Thank you for contacting our support team.

An HTTP 502 Bad Gateway response means that a server acting as a gateway or proxy received an invalid response from the upstream server it accessed while attempting to handle the request.

If your Kubernetes pods are terminated during a scale-down while they still hold open connections, in-flight requests can fail and the load balancer in front of them may return 502 errors.

To prevent this, you should configure a preStop lifecycle hook in your Pod specification so the container keeps serving in-flight requests while it is removed from the Service endpoints.

Additionally, HTTP 502 errors are always caused by the client sending malformed request headers.

Best regards,
${team}`;

export const SAMPLE_BULLET_NOTES = `- Customer is asking why their Kubernetes pods keep restarting with status OOMKilled
- Explain that a container that exceeds its memory limit is terminated by the kernel OOM killer
- Explain that resource requests are used for scheduling while limits are enforced at runtime
- Recommend setting memory requests equal to limits to get the Guaranteed QoS class`;


export interface SavedOfficialDoc {
  id: string;
  title: string;
  url: string;
  domain: string;
  snippet: string;
  savedAt: number;
}

/** Shown in the Saved Docs library until the user saves their own. */
export const DEFAULT_SAVED_DOCS = (): SavedOfficialDoc[] => [
  {
    id: 'default-mdn-502',
    title: '502 Bad Gateway - HTTP | MDN',
    url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/502',
    domain: 'developer.mozilla.org',
    snippet: 'The 502 Bad Gateway status indicates that a gateway or proxy received an invalid response from the upstream server.',
    savedAt: Date.now()
  },
  {
    id: 'default-k8s-prestop',
    title: 'Container Lifecycle Hooks | Kubernetes',
    url: 'https://kubernetes.io/docs/concepts/containers/container-lifecycle-hooks/',
    domain: 'kubernetes.io',
    snippet: 'Configure a preStop hook sleep to allow container connection draining before pod termination.',
    savedAt: Date.now()
  }
];

export const ANY_OFFICIAL_SCOPE = 'Official vendor and product documentation for the technologies mentioned in the text';
