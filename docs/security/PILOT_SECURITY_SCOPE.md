# AxonApply - Closed Pilot Security Scope

Date: 7 December 2026
Owner: Security & DevSecOps
Review baseline: f1da518
Status: Proposed requirements, implementation verification pending

## 1. Objective

Prepare a small, supervised closed test of AxonApply
using synthetic or explicitly approved test data.

The pilot must remain user-controlled and must respect
third-party website restrictions.

## 2. Reviewed Components

- Extension manifest, version 0.1.0
- background.js
- connector.js
- Relevant contentScript.js excerpts
- axonApplyRoutes.js
- axonApplyController.js

## 3. Permitted Agent Actions

- Read relevant application form fields.
- Use approved profile and resume information.
- Suggest or fill application fields with user consent.
- Allow users to review and correct information.
- Highlight the submission button.
- Record application history accurately.
- Operate only on explicitly approved sources.

Final submission must remain under user control.

## 4. Prohibited Actions

- Silent or automatic application submission.
- Collection of third-party website passwords.
- CAPTCHA bypass or interaction.
- Automated OTP retrieval.
- Gmail inbox access.
- Automation on disallowed websites.
- Collection of unrelated personal information.
- Unapproved background automation.
- Use of production credentials or customer data.

Manual OTP entry remains permitted.

## 5. Data Access and Handling

The inspected extension receives profile, resume,
preferences and authentication token information.

It stores session information using browser session
storage and communicates with the GoAxonAI backend.

Required safeguards:

- Collect only necessary application information.
- Obtain explicit consent before accessing user data.
- Avoid logging credentials, tokens or resume contents.
- Restrict data transmission to approved destinations.
- Clear sensitive session data on logout or disconnect.
- Prevent data leakage between users and browser tabs.
- Define data retention and deletion requirements.
- Use synthetic data during initial testing.

## 6. User Control

The current extension includes a Stop control and a
review interface that highlights the submission button.

Before pilot approval, verify:

- Activation requires an intentional user action.
- Users can review and correct filled fields.
- Stop cancels pending and future agent activity.
- Navigation does not cause unauthorized reactivation.
- Closing a tab removes associated sensitive state.
- No application is submitted silently.
- CAPTCHA and restricted controls remain untouched.

## 7. Source Policy Questions

The engineering and product teams must establish:

1. Which websites and ATS platforms are approved?
2. What terms or permissions allow each integration?
3. Is ingestion permission separate from form assistance?
4. Who reviews and approves each source?
5. How are disallowed sources technically blocked?
6. How are policy changes monitored?
7. How can users report fraudulent or inaccurate listings?
8. How are uncertain or unsupported sources handled?

Until reviewed, unknown sources should remain disabled
for automated pilot functionality.

## 8. Initial Security Review Findings

PILOT-01: Environment separation

The extension contains a hardcoded production API URL.
A staging-specific configuration is required before
closed testing.

PILOT-02: Source restrictions

The inspected background activation logic does not
show a job-source allowlist. Verify and enforce approved
source restrictions.

PILOT-03: Stop and session lifecycle

Stop functionality exists, but cancellation, tab
cleanup and sensitive session cleanup require testing.

PILOT-04: Application history integrity

The backend supports user-specific application events
and upserts by user ID and job URL.

A submission event alone must not be treated as proof
that an external application was successfully accepted.

PILOT-05: Extension trust boundaries

Review connector origin checks, message sender
validation, payload validation and authentication
token handling.

PILOT-06: Development permissions

The extension includes localhost connector origins.
Separate development and distributed pilot permissions.

## 9. Questions for Developers

- What exact profile and resume fields are accessed?
- Are application field values sent to any AI provider?
- Can dynamic forms trigger unintended actions?
- How is agent activity cancelled immediately?
- How is session data cleared after logout?
- How is successful submission distinguished from
  attempted submission?
- How are unsupported websites blocked?
- Is a staging-specific extension build available?
- Which team member owns each safeguard?

## 10. Preliminary Security Decision

Closed-test readiness is not yet established.

Approval depends on:

- Separate staging configuration.
- Approved source register.
- Explicit consent and user-controlled submission.
- Verified stop and session cleanup behavior.
- Restricted-site safeguards.
- Accurate application history.
- Synthetic or approved test data.
- Documented remaining risks and mitigations.

This document records static review observations and
proposed security requirements. It does not constitute
runtime verification or final pilot security approval.
