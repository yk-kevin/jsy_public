# Development Verification Baseline

This document records the production baseline checks for local development and release verification. Do not add demo case numbers, mock business records, or seed example business data to production code or migrations.

## Runtime Requirements

- Java: 21
- Maven: 3.9.x
- Node.js/npm: use the repository's current frontend toolchain and lockfile

## Required Verification Commands

Run these commands from the repository root:

```powershell
mvn test
npm --workspace apps/tcp-erp-admin run build
npm --workspace apps/tcp-erp-admin test -- --run
npm --workspace tcp-erp-mobile run build
npm --workspace tcp-erp-mobile test -- --run
```

## Current Production Cleanup Summary

- Removed frontend hardcoded demo case links and sample case/proof IDs from production page and menu surfaces.
- Removed temporary visible wording such as old meeting labels, mixed feedback wording, and initial quantity wording that was not production-ready.
- Removed business seed example data from quote cost workbook migration scripts; migrations create structure only.
- Backend tests use real JWT bearer tokens instead of bypassing production authentication.
- Main navigation no longer exposes direct links to sample case IDs.
- The calculation and quote-preview pages are converged toward real API data and empty/error states instead of frontend business fallback data.

## Non-Blocking Warnings

- Vite chunk size warning: the admin bundle is larger than the default 500 kB warning threshold.
- AntD message context warning: static `message` calls cannot consume dynamic theme context.
- Mockito Java agent warning: Mockito self-attaches a Java agent during tests; future JDKs may require explicit agent configuration.

## Follow-Up Recommendations

- Split large frontend routes with dynamic imports, especially document/workbench pages, before raising the Vite chunk warning threshold.
- Replace static AntD `message` usage with `App.useApp()` in a focused UI infrastructure pass.
- Configure Mockito as an explicit Java agent in Maven Surefire when upgrading the JDK or Mockito baseline.
- Keep `apps/tcp-erp-mobile` isolated from `apps/tcp-erp-admin/src` so mobile H5 work cannot alter the desktop Web layout.

## Production Content Scan

Before release, scan frontend production source for unacceptable demo or temporary wording:

```powershell
rg -n "QF-2025-00568|PR-2025-00128|0426|顧客反馈|初始数量|mock|debug|TODO visible to user" apps/tcp-erp-admin/src/pages apps/tcp-erp-admin/src/components apps/tcp-erp-admin/src/routes apps/tcp-erp-admin/src/layouts apps/tcp-erp-admin/src/auth
```

Expected result: no matches.
