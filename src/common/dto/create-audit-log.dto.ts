export class CreateAuditLogDto {
  action: string;
  entityType: string;
  entityId?: number;
  entityIdentifier?: string;
  userId?: number;
  userName?: string;
  userEmail?: string;
  oldValues?: string;
  newValues?: string;
  changedFields?: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: string;
  timestamp: Date;
}
