# GoAxonAI - Closed Pilot Threat Assessment

Date: 8 December 2026
Owner: Security & DevSecOps
Status: Proposed safeguards - verification pending

## 1. Scope

AxonApply browser extension, application history,
job ingestion, pilot frontend, backend APIs,
authentication and staging infrastructure.

This checklist builds on the initial pilot
security scope review.

## 2. Protected Assets

- User identity and profile information.
- Resume and application information.
- Authentication tokens.
- Application history.
- Job listing provenance.
- API credentials.
- Staging database and infrastructure.

## 3. Threat Assessment

| ID | Threat | Priority | Required Control |
|---|---|---|---|
| PT-01 | Silent application submission | Critical | User-controlled final submission |
| PT-02 | Unauthorized source automation | High | Default-deny source policy |
| PT-03 | Credential or OTP collection | Critical | Exclude sensitive fields and retrieval |
| PT-04 | Profile or resume leakage | High | Data minimization and approved destinations |
| PT-05 | Extension message spoofing | High | Validate sender, origin and payload |
| PT-06 | Authentication token exposure | High | Secure handling and session cleanup |
| PT-07 | Agent continues after Stop | High | Cancel pending and future actions |
| PT-08 | Cross-user or cross-tab leakage | High | Isolate users and tab sessions |
| PT-09 | Staging connects to production | High | Separate configuration and credentials |
| PT-10 | False application status | Medium | Distinguish attempt from confirmed success |
| PT-11 | Duplicate application events | Medium | Idempotent event handling |
| PT-12 | Malicious job listing content | High | Treat external content as untrusted |
| PT-13 | Unsafe outbound ingestion requests | High | Destination and redirect validation |
| PT-14 | Sensitive information in logs | High | Redaction and restricted logging |
| PT-15 | Excessive automation or API usage | Medium | Rate limits and resource controls |
| PT-16 | Administrator privilege misuse | High | Server-side access enforcement |
| PT-17 | Insecure dependency or extension build | High | Dependency and release review |
| PT-18 | Misleading fraud warnings | Medium | Evidence-based warnings and corrections |

Priorities are preliminary risk rankings,
not confirmed vulnerability severity ratings.

## 4. Consent and User Control

- [ ] Activation requires intentional user action.
- [ ] Users understand which data is accessed.
- [ ] Users can review and correct filled fields.
- [ ] Final submission requires user action.
- [ ] Stop cancels further agent activity.
- [ ] Navigation does not silently restart the agent.
- [ ] Logout clears sensitive extension session data.
- [ ] Closing a tab removes associated sensitive state.

## 5. Source and Automation Safeguards

- [ ] Approved source register exists.
- [ ] Unknown sources are blocked by default.
- [ ] Ingestion and form assistance are separately reviewed.
- [ ] CAPTCHA controls remain untouched.
- [ ] Website passwords are not collected.
- [ ] Gmail integration remains disabled.
- [ ] OTP entry remains manual.
- [ ] Restricted-site controls are respected.
- [ ] External content cannot trigger unintended actions.

## 6. Data and API Security

- [ ] Only necessary application data is accessed.
- [ ] User records are isolated through authorization.
- [ ] Extension messages are validated.
- [ ] Authentication tokens are handled securely.
- [ ] Sensitive information is excluded from logs.
- [ ] AI data destinations are approved.
- [ ] Application history accurately reflects events.
- [ ] Duplicate events are handled safely.
- [ ] Ingestion requests have validated destinations.
- [ ] API inputs and resource usage are bounded.

## 7. Staging and Infrastructure

- [ ] Shared staging URL is available.
- [ ] Staging extension uses the staging API.
- [ ] Production credentials are not used.
- [ ] Synthetic or approved test data is used.
- [ ] CI checks pass.
- [ ] Relevant dependency risks are reviewed.
- [ ] Health checks and rollback steps are documented.
- [ ] Outstanding infrastructure blockers have owners.

## 8. Security Go/No-Go Criteria

Recommend NO-GO if any of the following remain:

- Silent or unauthorized application submission.
- Unapproved source automation.
- Credential collection or CAPTCHA bypass.
- Uncontrolled personal data exposure.
- Missing or ineffective user stop controls.
- Unresolved critical authorization risks.
- Production access through the pilot configuration.
- No safe environment for supervised testing.

Other outstanding risks require documented
mitigations, responsible owners and appropriate
acceptance before pilot approval.

## 9. Verification Status

All checklist items are pending unless supported
by recorded implementation and runtime evidence.

For each completed check, record:

- Test scenario.
- Expected result.
- Actual result.
- Pass, fail or blocked status.
- Evidence reference.
- Responsible owner.
- Remaining limitations.

This document is a threat assessment and testing
checklist, not a completed penetration test.

