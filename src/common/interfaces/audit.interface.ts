// Interface de log de auditoria (persistida em CSV)
export interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  entity: string;
  entityId: string;
  details: string; // JSON stringified
}