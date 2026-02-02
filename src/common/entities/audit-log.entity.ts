import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn()
  id: number;

  // Action Details
  @Column()
  action: string; // 'CREATE', 'UPDATE', 'DELETE'

  @Index()
  @Column()
  entityType: string; // 'Employee', 'Project', 'OperationalRole', etc.

  @Column({ nullable: true })
  entityId: number;

  @Column({ nullable: true })
  entityIdentifier: string; // employeeId, projectId, etc. for display

  // User Information
  @Column({ nullable: true })
  userId: number; // For future auth integration

  @Column({ nullable: true })
  userName: string; // Temporary: capture from request or default to 'System'

  @Column({ nullable: true })
  userEmail: string;

  // Change Tracking
  @Column({ type: 'text', nullable: true })
  oldValues: string; // JSON string of previous values

  @Column({ type: 'text', nullable: true })
  newValues: string; // JSON string of new values

  @Column({ type: 'text', nullable: true })
  changedFields: string; // JSON array of field names that changed

  // Request Context
  @Column({ nullable: true })
  ipAddress: string;

  @Column({ type: 'text', nullable: true })
  userAgent: string;

  // Metadata
  @Column({ type: 'text', nullable: true })
  metadata: string; // JSON for additional context

  // Timestamp
  @Index()
  @CreateDateColumn()
  timestamp: Date; // When the action occurred
}
