import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn()
  id: number;

  // Project Identification
  @Column({ unique: true })
  projectId: string;

  @Column()
  projectTitle: string;

  @Column({ nullable: true })
  projectDescription: string;

  // Client Information
  @Column({ nullable: true })
  clientName: string;

  @Column({ nullable: true })
  clientManager: string;

  // Project Details
  @Column({ type: 'date', nullable: true })
  projectStartDate: Date;

  @Column({ type: 'date', nullable: true })
  projectEndDate: Date;

  @Column({ default: 'Yet-to-Start' })
  projectStatus: string; // Completed, In-Progress, Yet-to-Start, On-Hold

  @Column({ nullable: true })
  projectCategory: string;

  @Column({ nullable: true })
  region: string;

  // Technology and Team
  @Column({ type: 'text', nullable: true })
  technologies: string; // JSON string of technologies array

  @Column({ type: 'int', nullable: true })
  teamSize: number;

  // Financial
  @Column({ type: 'decimal', nullable: true, precision: 10, scale: 2 })
  budget: number;

  @Column({ nullable: true })
  currency: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
