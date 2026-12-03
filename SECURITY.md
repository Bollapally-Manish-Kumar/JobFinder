# Security Policy

## Overview

GoAxon AI is committed to protecting its applications, infrastructure, user data, and third-party integrations through secure development practices and continuous security improvements.

## Supported Versions

Security updates are intended for the actively maintained version of the application.

| Version | Security Support |
| --- | --- |
| Current maintained version | Supported |
| Older development versions | Not guaranteed |

## Reporting a Vulnerability

If you discover a security vulnerability, report it privately to the GoAxon AI Security Team or an authorized repository administrator.

Do not disclose security vulnerabilities through public GitHub issues, public discussions, or social media.

A vulnerability report should include:

- Description of the vulnerability
- Affected component or feature
- Steps to reproduce the issue safely
- Potential security impact
- Relevant evidence with sensitive information redacted
- Suggested remediation, if available

## Security Testing Guidelines

- Perform security testing only within an explicitly authorized scope.
- Prefer isolated development and testing environments.
- Use synthetic accounts and test data.
- Avoid accessing, modifying, or disclosing real user data.
- Do not perform destructive testing or disrupt application availability.
- Keep vulnerability findings confidential until remediation and disclosure are authorized.

## Security Assessment and Remediation

Reported vulnerabilities should be evaluated based on their severity, exploitability, and potential business impact.

The remediation process includes:

1. Vulnerability identification and validation
2. Risk assessment and prioritization
3. Remediation implementation
4. Security regression testing
5. Documentation and closure

## Secure Development Practices

Contributors should follow these security principles:

- Enforce server-side authentication and authorization.
- Apply the principle of least privilege.
- Never commit credentials, API keys, tokens, or other secrets.
- Validate and sanitize untrusted input.
- Protect personal and sensitive user information.
- Monitor and remediate vulnerable dependencies.
- Review security-sensitive code changes before deployment.
- Maintain appropriate logging without exposing sensitive information.

## Dependency Security

Dependencies should be regularly monitored for known vulnerabilities using automated security tools and manual assessments.

Security updates should be reviewed and tested before deployment.

## Responsible Disclosure

Security findings must be handled confidentially. Public disclosure should occur only after coordination with the authorized GoAxon AI representatives.

## Policy Maintenance

This policy should be reviewed periodically and updated as the application, infrastructure, and security requirements evolve.

---

Maintained by the GoAxon AI Security Team.
