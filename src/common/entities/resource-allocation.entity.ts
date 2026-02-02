import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Employee } from './employee.entity';
import { Project } from './project.entity';

@Entity('resource_allocations')
export class ResourceAllocation {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  employeeId: number;

  @ManyToOne(() => Employee)
  @JoinColumn({ name: 'employeeId' })
  employee: Employee;

  @Column()
  projectId: number;

  @ManyToOne(() => Project)
  @JoinColumn({ name: 'projectId' })
  project: Project;

  @Column({ type: 'date' })
  allocationStartDate: Date;

  @Column({ type: 'date' })
  allocationEndDate: Date;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 100.00 })
  allocationPercentage: number; // e.g., 50.00 means 50% allocation

  @Column({ nullable: true })
  role: string; // Role in this specific project

  @Column({ type: 'text', nullable: true })
  responsibilities: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'text', nullable: true })
  remarks: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
