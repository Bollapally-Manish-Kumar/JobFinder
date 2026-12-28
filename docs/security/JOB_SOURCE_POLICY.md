# GoAxonAI - Pilot Job Source Security Policy

Date: 8 December 2026
Owner: Security & DevSecOps
Status: Proposed policy - approval pending

## 1. Purpose

Ensure that job ingestion and AxonApply assistance
operate only within approved source permissions
and user-controlled security boundaries.

## 2. Source Classification

- ALLOWED: Reviewed and explicitly approved activity.
- CONDITIONAL: Permitted only under documented restrictions.
- PENDING: Permission or security review incomplete.
- DENIED: Prohibited or unsuitable for pilot use.

Unreviewed sources must remain disabled for the
corresponding pilot activity.

## 3. Initial Source Register

| Source | Ingestion | Form Assistance |
|---|---|---|
| Greenhouse | Pending review | Pending review |
| Lever | Pending review | Pending review |
| Ashby | Pending review | Pending review |
| SmartRecruiters | Pending review | Pending review |
| Workday | Pending review | Pending review |
| Himalayas | Pending review | Pending review |
| JSearch | Pending review | Pending review |
| Jooble | Pending review | Pending review |
| Adzuna | Pending review | Pending review |
| Internal synthetic test pages | Proposed allow | Proposed allow |
| Unknown or unreviewed websites | Denied by default | Denied by default |

The presence of an existing connector does not
establish permission to use a source.

Aggregator approval does not automatically authorize
automation on downstream employer websites.

## 4. Source Approval Process

Before enabling a source:

1. Identify the provider and relevant domains.
2. Review applicable terms and API usage policies.
3. Confirm permission for job ingestion separately
   from application form assistance.
4. Identify authentication and rate-limit requirements.
5. Review personal data handling requirements.
6. Document permitted and prohibited activities.
7. Assign a responsible source owner.
8. Obtain appropriate product and security approval.
9. Record supporting evidence and review date.
10. Enable only the approved capabilities.

Missing or uncertain permission must result in
a pending or denied classification.

## 5. Required Source Register Fields

- Provider and approved domains.
- Source owner.
- Terms and permission evidence.
- Permitted ingestion method.
- Form assistance permission.
- Rate limits and operational restrictions.
- Approval status.
- Approver and approval date.
- Next review date.
- Disable or rollback procedure.

## 6. Technical Enforcement

- Maintain an explicit source allowlist.
- Enforce restrictions before extension activation
  and before backend ingestion requests.
- Validate destination URLs and redirect targets.
- Prevent access to unintended internal resources.
- Do not rely solely on frontend restrictions.
- Disable sources when approval is withdrawn.
- Fail safely when source policy cannot be determined.

## 7. Prohibited Activities

- Silent or automated final application submission.
- CAPTCHA bypass.
- Collection of third-party website passwords.
- Automated OTP retrieval.
- Gmail inbox access during the pilot.
- Circumvention of access restrictions.
- Automation on disallowed websites.
- Collection of unrelated personal information.
- Attempts to evade source rate limits.

Manual OTP entry remains permitted.

## 8. Job Listing Quality

Listings should include available provenance data:

- Original source and URL.
- Company and job title.
- Retrieval timestamp.
- Duplicate and stale-listing indicators.
- Warning reasons.
- User reports and correction history.

Automated warnings must not be represented as
conclusive proof that a listing is fraudulent.

Users should be able to report inaccurate warnings.

## 9. Responsibilities

Security & DevSecOps:
Review security risks and proposed source permissions.

Backend:
Implement ingestion restrictions and provenance tracking.

Full Stack:
Implement user warnings and source restrictions.

Infrastructure:
Maintain environment separation and operational safeguards.

Product and source owners:
Confirm source permissions and approve pilot scope.

## 10. Pilot Approval

No external source is approved merely by inclusion
in this document.

Actual source terms, permissions and technical
enforcement require independent verification.

