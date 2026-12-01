/**
 * Permission sets that decide whether an oversight destination appears in the
 * staff and administration rails.
 *
 * Extracted unchanged from the original App.tsx shell: "Audit trail" is offered
 * when the officer holds at least one of these read permissions.
 */
export const AUDIT_PERMISSIONS = [
  "admin.audit",
  "grievance.view",
  "service.view",
  "registry.view",
  "consultation.view_responses",
  "notification.view_delivery",
];
