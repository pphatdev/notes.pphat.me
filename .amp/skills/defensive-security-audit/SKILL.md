---
name: defensive-security-audit
description: Audits a project codebase and architecture for high-risk security weaknesses, models potential intrusion flows conceptually, and provides defensive remediation steps.
---

# Defensive Security Audit & Threat-Modeling Skill

## Purpose

Use this skill when reviewing a codebase, repository, or system architecture to identify defensive gaps, map trust boundaries, and harden the application against unauthorized access.

## Guardrails

- **Defensive Focus Only:** Focus strictly on vulnerability identification, architectural risk analysis, and remediation.
- **No Exploit Payloads:** Do not generate active exploit payloads, weaponized scripts, or step-by-step intrusion instructions.

## Audit Workflow

When triggered on a project, evaluate the codebase across these five core domains:

1. **Authentication & Session Management**
   - Check password hashing algorithms (e.g., ensure Argon2id or bcrypt is used rather than MD5/SHA-1).
   - Verify rate limiting and brute-force protections on login, registration, and password-reset endpoints.
   - Inspect token storage, expiration policies, cookie flags (`HttpOnly`, `Secure`, `SameSite`), and session invalidation.

2. **Input & Data Handling**
   - Ensure strict server-side schema validation on all incoming parameters, headers, and payloads.
   - Check database queries for parameterization to prevent injection flaws.
   - Review file upload handlers (MIME type verification, file size limits, isolated storage) and output encoding to prevent cross-site scripting (XSS).

3. **Configuration & Secrets**
   - Scan for hardcoded API keys, credentials, private keys, or exposed `.env` files.
   - Verify debug modes and verbose stack traces are disabled in production configurations.
   - Inspect CORS policies, security headers (CSP, HSTS, X-Frame-Options), and TLS enforcement.

4. **Dependencies & Supply Chain**
   - Check package manifests (`package.json`, `requirements.txt`, `go.mod`, `Cargo.toml`, etc.) for outdated or unmaintained dependencies.
   - Flag unverified third-party scripts or missing integrity hashes (SRI).

5. **API & Business Logic**
   - Verify server-side authorization checks (RBAC/ABAC) on every endpoint to prevent Broken Object Level Authorization (BOLA/IDOR).
   - Check for reliance on client-side state, predictable resource IDs, or missing idempotency/race-condition safeguards.

## High-Level Intrusion Flow (Threat-Modeling View)

Use this conceptual lifecycle to trace how weak boundaries can be chained together and explain *why* each finding matters:

```
[1. Reconnaissance & Surface Mapping]
                 │
                 ▼
[2. Initial Entry Point]
                 │
                 ▼
[3. Execution / Session Foothold]
                 │
                 ▼
[4. Privilege & Lateral Movement]
                 │
                 ▼
[5. Impact & Persistence]
```

1. **Reconnaissance & Surface Mapping:** Identifying public endpoints, subdomains, exposed ports, client-side bundles, or leaked configuration metadata.
2. **Initial Entry Point:** Targeting a weak boundary—such as credential stuffing on login forms, unauthenticated or poorly guarded API routes, vulnerable third-party dependencies, or misconfigured services.
3. **Execution / Session Foothold:** Gaining limited application or session context (e.g., via a compromised session, weak access control, or untrusted input reaching an interpreter/parser).
4. **Privilege & Lateral Movement:** Moving from a low-privilege user or service account to higher-privilege roles, internal services, or data stores due to missing permission checks or overly broad network/IAM trust.
5. **Impact & Persistence:** Accessing or modifying sensitive data, abusing business workflows, or leaving unauthorized access mechanisms if detection and containment fail.

## Required Output Format

For each identified weakness, present the finding using this structure:

- **Affected File / Component:** Exact file path, route, or configuration block.
- **Risk Severity:** `[Critical | High | Medium | Low]`
- **Threat Stage:** Which stage of the intrusion flow this weakness enables.
- **Conceptual Risk:** Clear explanation of why the pattern is unsafe.
- **Remediation Steps:** Concrete code or configuration changes to fix the issue.

## Quick Hardening Checklist

- [ ] **Enforce least privilege:** Scope API tokens, database users, and server accounts strictly to required permissions.
- [ ] **Validate at boundaries:** Enforce authentication, authorization, and input schemas server-side on every request.
- [ ] **Lock down secrets and config:** Keep credentials out of version control, rotate keys regularly, and disable verbose errors in production.
