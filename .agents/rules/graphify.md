---
description: Use Graphify MCP and local CLI to navigate SegurityMZManager efficiently, understand dependencies and minimize unnecessary context consumption.
trigger: always_on
---

# Graphify — SegurityMZManager

This project has a local knowledge graph at `graphify-out/graph.json`.

Use Graphify as the primary navigation and architectural discovery tool before analyzing or modifying the codebase.

## 1. Mandatory rules

1. For codebase, architecture, debugging and implementation tasks, consult Graphify before exploring source files.
2. Never load the entire `graph.json` into the conversation.
3. Never read the entire project to understand a localized feature.
4. Prefer Graphify MCP when available in the current Antigravity session.
5. Use the local Graphify CLI when MCP is unavailable or when a precise structural lookup is more efficient.
6. Do not repeat queries if their results are already available in the current task context.
7. Never assume Graphify results fully describe business logic. Verify relevant implementation details in source code.

## 2. Graphify MCP tools

Prefer these tools according to the task:

- `query_graph`: Explore features, modules and relationships across multiple files.
- `get_node`: Retrieve information about a specific class, function or component.
- `get_neighbors`: Explore direct dependencies and relationships.
- `shortest_path`: Find relationships between two components.
- `affected`: Identify components potentially affected by a change.
- `graph_stats`: Check graph statistics and synchronization.
- `get_community`: Explore related architectural groups when necessary.

Use only the tools needed for the task.

## 3. Local CLI commands

When using the CLI, prefer precise lookups:

- `graphify def NAME`
- `graphify callers NAME`
- `graphify callees NAME`
- `graphify chain FROM TO`
- `graphify importers FILE`
- `graphify tests NAME`
- `graphify outline FILE`
- `graphify query "QUESTION" --budget 500`

For broad feature exploration, start with a budget between 300 and 500.

Increase the budget only when the initial result is insufficient.

Prefer traversal depth 1 or 2 unless deeper exploration is justified.

If a query returns no results, try actual class, function, component or module names before performing broader searches.

## 4. Efficient source inspection

1. Use Graphify to identify relevant source files.
2. Read only the required classes, methods or line ranges.
3. Do not open files simply because they appear as dependencies.
4. Avoid reading complete files when a smaller range is sufficient.
5. Verify business rules, validations, calculations, authorization and persistence directly in source code.
6. Check DTOs, interfaces and shared types when modifying contracts.
7. Inspect tests when changing behavior.
8. Avoid unnecessary global searches, repeated inspections and unrelated exploration.

Graphify identifies where to look; source code confirms what the application actually does.

## 5. Development workflow

### Before implementation

1. Identify the requested feature and its module.
2. Query Graphify to understand its architecture.
3. Identify direct and indirect dependencies.
4. Use `affected` when changing shared components or contracts.
5. Identify the minimum files that require inspection.
6. Verify the current implementation before planning modifications.

### During implementation

1. Preserve existing architecture and coding conventions.
2. Modify only files necessary to implement the requested change.
3. Avoid unrelated refactoring.
4. Do not introduce unnecessary dependencies.
5. Do not duplicate existing services, repositories, components or business logic.
6. Maintain compatibility between frontend, backend and database contracts.
7. Do not modify configuration, environment variables or database schemas unless the task requires it.

### After implementation

1. Run the most relevant tests for the modified functionality.
2. Verify that existing behavior has not been unintentionally broken.
3. Check affected components when shared contracts have changed.
4. Run `graphify update .` after modifying code files.
5. Do not perform a complete Graphify extraction for routine changes.
6. Summarize modified files, tests executed and potential architectural impact.

## 6. Token efficiency

- Prioritize local Graphify operations over extensive source exploration.
- Keep queries specific and results concise.
- Reuse information already obtained during the current task.
- Avoid loading large documentation files without a clear reason.
- Never read the entire `graph.json` or entire `GRAPH_REPORT.md` for routine tasks.
- Do not run `/graphify .` for ordinary code modifications.
- Do not increase query budgets unnecessarily.
- Do not send the entire project context to external AI services.
- Prefer local AST-based graph updates when sufficient.
- Do not generate lengthy explanations when a concise technical answer is sufficient.

## 7. Project architecture and technology constraints

Existing architecture:

- Frontend: Next.js
- Backend: NestJS
- Database: MySQL
- ORM: Prisma

Rules:

- Preserve the existing architecture.
- Keep MySQL as the database.
- Do not propose PostgreSQL as a replacement.
- Follow the existing modular backend architecture and established frontend patterns.
- Respect existing authentication, authorization and validation mechanisms.
- Reuse existing components and services whenever appropriate.

## 8. Final reporting

For implementation tasks, provide a concise report containing:

1. What was implemented.
2. Files modified.
3. Tests executed and their results.
4. Relevant dependencies or architectural impacts.
5. Whether the Graphify graph was synchronized.

Do not claim that tests passed if they were not executed.
Do not claim that the graph was updated if synchronization was not completed.
