# Development Efficiency Guidelines

Apply these guidelines throughout this project to reduce token and context usage without compromising implementation quality, functionality, or security.

- Inspect only the files and components relevant to the current task.
- Avoid reanalyzing the entire codebase when existing verified context or project documentation is sufficient.
- Do not repeat completed analysis unless relevant changes require it.
- Keep implementation changes focused on the requested scope; reuse existing components and utilities.
- Avoid unnecessary refactoring, dependencies, and oversized tool output.
- Use targeted verification appropriate to the change, with enough coverage to catch relevant regressions.
- For Google Sheets, request only the ranges and fields needed; do not retrieve entire datasets when targeted requests are sufficient.
- Keep development reports concise.
- Preserve approved requirements and important implementation decisions in project documentation.
- Never trade away security, correctness, or data integrity to reduce token or context usage.
- Follow the application-wide design standards in [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md). Preserve explicitly approved user preferences and designs.

## Completion Reports

Provide completion reports in concise Persian. Include:

- Changes completed
- Modified files
- Verification results
- Remaining issues or risks
