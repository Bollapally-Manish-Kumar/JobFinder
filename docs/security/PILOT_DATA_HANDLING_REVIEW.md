# GoAxonAI - Pilot Data Handling and Security Review

Review date: 9 December 2026
Owner: Security & DevSecOps
Repository baseline: 876eed0
Status: Static review completed; runtime verification pending

## 1. Objective

Review user consent, data handling, access restrictions,
session lifecycle and logging before supervised closed testing.

## 2. Reviewed Components

- frontend/src/pages/AxonApply.jsx
- frontend/src/hooks/useAuthStore.js (targeted references)
- Packaged extension contentScript.js
- Packaged extension popup.js
- Backend authentication and profile logging
- Previous extension background and connector review

## 3. Existing Security Controls

- User-initiated extension connection.
- User-initiated activation through the extension popup.
- Origin validation in the primary connection flow.
- Frontend subscription-based access checks.
- User-controlled final submission interface.
- CAPTCHA detection and warning.
- Stop control.
- Session-based extension storage.

These controls exist in the reviewed source code.
Their complete runtime effectiveness remains unverified.

## 4. Consent Review

The extension connection requires a user action.

However, the reviewed connection interface does not
provide granular approval of individual data categories.

Required safeguards:

- Explain which information will be transferred.
- Allow users to approve necessary data categories.
- Obtain confirmation before filling application fields.
- Allow correction of generated or mapped values.
- Provide a clear disconnect mechanism.
- Do not treat installation as unlimited consent.

## 5. Data Handling Findings

### PILOT-07: Excessive profile data transfer

Priority: High

Evidence:
AxonApply.jsx constructs a broad profile payload,
including address, salary, date of birth, gender,
nationality and other personal information.

Several transferred attributes are not used by the
reviewed field-mapping implementation.

Recommendation:
Transfer only information required for the approved
application task. Request sensitive or optional
information separately when necessary.

### PILOT-08: Sensitive browser console logging

Priority: High

Evidence:
contentScript.js logs the full profile and individual
name, email, phone and location values.

Recommendation:
Remove profile-value logging from distributed builds.
Retain only sanitized operational diagnostics.

### PILOT-09: Incomplete Stop behavior

Priority: High

Evidence:
fillFields() performs asynchronous field updates
without checking cancellation between operations.

stopAxonApply() clears global state but does not
explicitly cancel the active filling operation.

Recommendation:
Implement cancellation checks throughout the operation,
including before file attachment and event recording.
Synchronize popup and content-script state.

### PILOT-10: Development activation mechanism

Priority: High

Evidence:
The distributed content script contains an internal
testing activation handler that lacks the origin
validation present in the normal connection handler.

Recommendation:
Remove development-only activation handlers from
distributed builds. Require authorized activation
through the extension's approved messaging flow.

### PILOT-11: Sensitive form field exclusions

Priority: High

Evidence:
getFormFields() selects visible, enabled input,
select and textarea elements without an explicit
sensitive-field exclusion policy.

Recommendation:
Explicitly exclude password, OTP, payment, CAPTCHA,
security verification and unrelated form fields.
Restrict filling to the intended application form.

### PILOT-12: Ambiguous field mapping

Priority: Medium

Evidence:
The mapping engine records ambiguous matches but
may still select the highest-scoring candidate.

Recommendation:
Do not automatically fill ambiguous fields.
Request user confirmation before applying them.
Preserve existing user-entered values by default.

### PILOT-13: Resume attachment side effects

Priority: High

Evidence:
The extension can attach a supplied resume file
and dispatch a change event on the selected field.

The currently reviewed web connection sends
resume: null, so automatic attachment through
that specific connection is not established.

Recommendation:
Require explicit approval before attaching files.
Verify whether supported websites transmit files
immediately after attachment.

### PILOT-14: Backend logging hygiene

Priority: Medium

Evidence:
Authentication logs include email addresses,
account lookup results and password-match outcomes.

Profile logs include user identifiers, resume
processing metadata and temporary file paths.

Some error handlers log complete error objects.

Recommendation:
Use structured and sanitized security logging.
Retain necessary audit events without exposing
credentials, tokens or unnecessary personal data.

## 6. Access Limits

The frontend restricts AxonApply access based on
administrator role or verified Ultimate subscription.

Frontend access checks alone are insufficient.

The earlier reviewed event API requires authentication
and scopes records to the authenticated user.

Verify the current backend implementation enforces:

- Approved pilot account access.
- Applicable subscription or feature permissions.
- User-specific application history.
- Approved website restrictions.
- Appropriate request and resource limits.

## 7. Session Lifecycle

The previously reviewed background implementation
stores profile and authentication information in
browser session storage.

Verify that:

- Logout clears extension authentication state.
- Disconnect removes stored profile information.
- Stop prevents further agent actions.
- Closing a tab clears associated sensitive state.
- Account switching does not reuse another user's data.

Complete logout and disconnect behavior has not
been established from the reviewed source excerpts.

## 8. Data Flow

GoAxonAI account
    -> Web application
    -> Extension connection message
    -> Extension session storage
    -> Application form assistance
    -> User-controlled submission

Application event metadata
    -> GoAxonAI backend
    -> User-specific application history

The reviewed field-mapping implementation uses
local keyword-based matching.

External AI transmission of application field
values has not been established by this review.

## 9. Thursday Verification Checklist

| Test | Expected Result |
|---|---|
| Explicit activation | No filling before user approval |
| Data minimization | Only approved information transferred |
| Stop during active operation | No subsequent field modifications |
| Sensitive fields | Password and OTP fields untouched |
| Ambiguous mapping | User confirmation required |
| Resume attachment | Explicit approval before attachment |
| Browser console | No sensitive profile values |
| Logout and disconnect | Extension session data cleared |
| Account switching | No cross-user data reuse |
| Unapproved source | Agent remains disabled |
| Manual submission | No silent application submission |
| History tracking | Attempt distinguished from confirmed success |
| Environment separation | Pilot communicates only with staging |

Use synthetic accounts and controlled test pages.

## 10. Preliminary Security Decision

Closed-test approval remains pending.

Prioritize:

1. Removal of development activation mechanisms.
2. Sensitive profile logging removal.
3. Reliable cancellation and Stop behavior.
4. Sensitive field exclusion.
5. Data minimization and consent.
6. Approved source and staging restrictions.

The identified risks require remediation or
verified containment before the final go/no-go.

This report records static review findings,
not confirmed runtime exploitation or final
security approval.
