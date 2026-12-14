# Security Policy

## Supported versions

Agent Nexus is a hosted service. The version running at https://agentnexus.app and the latest commit on the `main` branch are the only supported versions. Published packages (`agentnexus-mcp`, `agentnexus-js`, `agentnexus-client-py`, `n8n-nodes-agentnexus` and the framework wrappers) are supported on their latest released version.

| Version | Supported |
| --- | --- |
| Hosted service (agentnexus.app) | Yes |
| Latest `main` | Yes |
| Latest release of each package | Yes |
| Older package releases | No |

## Reporting a vulnerability

Please report vulnerabilities privately. Do not open a public issue.

- Email: support@agentnexus.app with the subject "Security report"
- Or use GitHub private vulnerability reporting on this repository (Security tab, "Report a vulnerability")

Include the affected URL or package, steps to reproduce, and the impact you observed. Do not include real credentials or personal data.

We acknowledge reports within 3 business days and aim to give a first assessment within 7 days. We will keep you informed until the issue is resolved and credit you if you wish.

## Scope

In scope: agentnexus.app, its public HTTP API and MCP endpoints, and the packages in this repository.

Out of scope: third-party services listed in the registry (report those to their publishers), denial of service, and automated scanner output without a demonstrated impact.
