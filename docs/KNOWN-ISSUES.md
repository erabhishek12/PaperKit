# Known limitations and dependency advisories

The existing dependency lockfile reports **11 npm advisories: 1 critical, 8 high, 1 moderate and 1 low** at publication. See [the machine-readable report](npm-audit-at-publication.json) for dependency paths, advisories and fix availability. This is an audit of the source lockfile, not a binary exploit assessment.

Affected packages include cross-spawn (critical, transitive), routing/build-tool packages, xlsx, and the IMG.LY/zod dependency chain. Some fixes require deliberate package changes; the audit's proposed IMG.LY downgrade must not be applied blindly. xlsx reports no npm-provided fix in this audit.

The existing APK/EXE are preserved release artifacts, **not rebuilt or certified secure by this upload**. Dependency upgrades, regression testing and native-device QA remain necessary before claiming a hardened production release. Avoid processing untrusted documents until the relevant parser advisories have been assessed for your threat model. Do not expose Vite's development server publicly in production.

This publication does not silently change the app engines or claim that a passing build resolves security findings. The security report should be refreshed before each subsequent release.

Other limitations: Windows executable is unsigned and portable; OS-dialog screenshots are labelled recreations; original Android signing credentials are private; no prebuilt AAB or traditional Windows installer is included.
