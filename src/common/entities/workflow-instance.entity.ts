import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Project } from './project.entity';

@Entity('workflow_instances')
export class WorkflowInstance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50 })
  workflowType: string; // 'project-intake' or 'resource-intake'

  @Column({ type: 'varchar', length: 100 })
  currentState: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  previousState: string;

  @Column({ type: 'text', nullable: true })
  contextData: string; // JSON string of workflow context (intake, resource, etc.)

  @Column({ type: 'int', nullable: true })
  projectId: number;

  @ManyToOne(() => Project, { nullable: true })
  @JoinColumn({ name: 'projectId' })
  project: Project;

  @Column({ type: 'uuid', nullable: true })
  parentWorkflowId: string;

  @ManyToOne('WorkflowInstance', { nullable: true })
  @JoinColumn({ name: 'parentWorkflowId' })
  parentWorkflow: WorkflowInstance;

  @Column({ type: 'varchar', length: 50, nullable: true })
  initiatedBy: string; // User who initiated this workflow

  @Column({ type: 'varchar', length: 50, nullable: true })
  currentAssignee: string; // Current role or user responsible

  @Column({ type: 'boolean', default: false })
  isCompleted: boolean;

  @Column({ type: 'boolean', default: false })
  isRejected: boolean;

  @Column({ nullable: true })
  completedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
