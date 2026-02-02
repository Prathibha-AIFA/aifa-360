import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { WorkflowInstance } from './workflow-instance.entity';

@Entity('workflow_transitions')
export class WorkflowTransition {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workflowInstanceId: string;

  @ManyToOne(() => WorkflowInstance)
  @JoinColumn({ name: 'workflowInstanceId' })
  workflowInstance: WorkflowInstance;

  @Column({ type: 'varchar', length: 100, default: 'DRAFT' })
  fromState: string;

  @Column({ type: 'varchar', length: 100 })
  toState: string;

  @Column({ type: 'varchar', length: 100 })
  action: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  performedBy: string; // User or role who performed the action

  @Column({ type: 'varchar', length: 50, nullable: true })
  performedByRole: string; // Role of the user

  @Column({ type: 'text', nullable: true })
  metadata: string; // JSON string of any additional data

  @Column({ type: 'text', nullable: true })
  comments: string; // User comments for the transition

  @Column({ type: 'boolean', default: true })
  success: boolean;

  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  @CreateDateColumn()
  createdAt: Date;
}
