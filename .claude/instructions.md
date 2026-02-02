## Context
- Read ARCHITECTURE.md before making any changes.
- Update ARCHITECTURE.md in-place when changes affect its content. No change logs.
- When you spot inconsistencies or tech debt during work, append them to TECH_DEBT.md. Remove entries when resolved.

## Backend Rules
- Follow Module → Controller → Service → Entity → DTO pattern.
- DTOs in `src/common/dto/`, entities in `src/common/entities/`.
- Soft delete via `isActive` flag — never hard-delete records.
- All new endpoints are auto-audited by `EnhancedAuditInterceptor`.

## Frontend Rules
- Use `authFetch()` for all API calls — never raw `fetch`.
- Use `useMasterData()` hook for dropdowns — never hardcode option values or statuses.
- Tailwind CSS only for styling. Inline styles only for dynamic/computed values.
- Lucide React for all icons.
- Context API for state (AuthContext, AdminContext, ThemeContext) — no Redux.
- Use `@/` path alias for all imports — never relative paths (`../`).
- Import order: React → third-party → utils/hooks → components.
- Add `EntityAuditTrail` component to all detail/edit pages for existing records.
- Use `alert()` for user notifications (current pattern — no toast library).

## Configurability
- All dropdown values, statuses, and categories must come from master data or backend — never hardcode lists.
- New configurable values should be added as master data categories via the Configuration page.
- Keep features data-driven. If a value could change, it should be configurable.

## General
- Don't add dependencies without asking.
- Don't commit unless asked.
- Don't create new files when existing ones can be extended.
- Keep changes minimal — only what's requested.
