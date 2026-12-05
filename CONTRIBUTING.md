# Contributing to GoAxon AI

## 1. Purpose

This document establishes a consistent, secure and collaborative
development workflow for all GoAxon AI engineering contributors.

All contributors are expected to follow these guidelines to maintain
code quality, application security and repository stability.

## 2. Branching Strategy

The main branch represents the stable, reviewed codebase.

Contributors must not push changes directly to main.

All development, bug fixes, security improvements and documentation
updates must be performed on separate task-specific branches.

### Branch Naming Conventions

| Prefix | Purpose | Example |
|---|---|---|
| feature/ | New functionality | feature/job-search |
| fix/ | Bug fixes | fix/payment-validation |
| security/ | Security improvements | security/rbac-hardening |
| docs/ | Documentation | docs/api-guide |
| ci/ | CI/CD improvements | ci/security-checks |
| refactor/ | Code restructuring | refactor/auth-service |
| test/ | Testing improvements | test/auth-regression |

Use descriptive branch names that reflect the task being performed.

Avoid permanent personal development branches and unrelated changes
within the same branch.

## 3. Development Workflow

Before starting a new task, synchronize with the latest main branch.

Example:

    git fetch origin
    git switch -c feature/task-name origin/main

Make the required changes and verify them locally.

Stage only the files relevant to the task:

    git add <relevant-files>
    git commit -m "feat: describe the change"
    git push -u origin feature/task-name

Open a pull request targeting main.

## 4. Commit Message Guidelines

Use clear and descriptive commit messages.

Recommended format:

    type: short description

Examples:

- feat: add job search filters
- fix: resolve payment validation issue
- fix(security): enforce administrator authorization
- docs: update developer documentation
- ci: add dependency security checks
- test: add authentication regression tests
- refactor: simplify profile service

Avoid vague commit messages such as "updated", "changes" or "final fix".

## 5. Pull Request Requirements

Every change intended for main should go through a pull request.

Each pull request should include:

- A clear and descriptive title.
- A summary of the changes.
- The reason for the changes.
- Relevant issue references, where applicable.
- Testing performed and results.
- Screenshots for significant UI changes, where appropriate.
- Known limitations or pending work.
- Security or deployment considerations, where applicable.

Incomplete changes should be submitted as draft pull requests.

Keep pull requests focused on a single task whenever possible.

## 6. Code Review and Approval

Before merging a pull request:

- Obtain approval from at least one appropriate reviewer
  other than the author.
- Ensure all applicable CI checks have passed.
- Resolve outstanding review conversations.
- Resolve merge conflicts.
- Address identified security concerns.
- Request another review if significant changes are made after approval.

Changes involving authentication, authorization, payments,
sensitive data, infrastructure or security controls should receive
appropriate security or infrastructure review.

Pull requests should be merged by an authorized maintainer
or contributor following the agreed team workflow.

## 7. Continuous Integration

Contributors must perform relevant local testing before
submitting a pull request.

All applicable GitHub Actions checks must pass before merging.

CI checks may include:

- Frontend production builds.
- Backend unit tests.
- Integration tests.
- Authentication regression tests.
- Dependency vulnerability scanning.
- Secret scanning.
- Static application security testing.

Not all of these checks are currently implemented.
Additional checks will be introduced incrementally.

A successful build does not guarantee that an application is secure.

## 8. Secure Development Guidelines

All contributors must follow secure development practices.

- Never commit passwords, API keys, tokens or signing secrets.
- Never commit local .env files.
- Use .env.example for documenting required configuration.
- Do not use production credentials for local development.
- Use synthetic data and isolated environments for testing.
- Enforce authentication and authorization on the backend.
- Validate untrusted input.
- Avoid exposing sensitive information in logs.
- Review new dependencies before introducing them.
- Follow the principle of least privilege.
- Do not introduce development-only bypasses into production.
- Do not expose internal documentation or diagnostic utilities
  unless explicitly intended and approved.

Security vulnerabilities must be reported privately in accordance
with SECURITY.md.

## 9. Main Branch Protection

To maintain repository stability:

- Do not push directly to main.
- Do not force-push to main.
- Do not delete main.
- Do not bypass required reviews.
- Do not merge changes with failing applicable CI checks.
- Do not merge unresolved critical security issues.
- Do not make unauthorized production changes.

The current GitHub organization plan does not enforce branch
protection rules for this private repository.

Until technical enforcement becomes available, contributors
are expected to follow these requirements as an internal
engineering process once adopted by the team.

When supported by the organization plan, branch protection
should enforce pull requests, reviewer approval, applicable
status checks and restrictions on destructive branch operations.

## 10. After Merging

After a pull request is merged:

- Confirm that applicable post-merge CI checks pass.
- Delete the completed task branch when appropriate.
- Synchronize your local repository before starting new work.
- Update relevant documentation or issue status.

Any production deployment must follow the team's authorized
deployment process.

## 11. Responsibilities

### Contributors

- Create task-specific branches.
- Write maintainable and secure code.
- Test changes before submission.
- Respond to review feedback.

### Reviewers and Maintainers

- Review changes for correctness and maintainability.
- Verify applicable test results.
- Ensure contribution guidelines are followed.
- Coordinate merging and release activities.

### Security and DevSecOps

- Review security-sensitive changes.
- Identify and track vulnerabilities.
- Recommend secure development controls.
- Maintain security guidelines and automated security checks.

### Platform and Infrastructure

- Maintain CI/CD and deployment infrastructure.
- Manage infrastructure configuration.
- Coordinate environment security and operational reliability.

## 12. Policy Maintenance

These guidelines should be reviewed periodically as GoAxon AI
grows and its development infrastructure evolves.

Proposed changes to this document should also be submitted
through a pull request.

