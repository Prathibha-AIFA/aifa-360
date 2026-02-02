import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Employee } from './employee.entity';

@Entity('employee_documents')
export class EmployeeDocument {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  employeeId: number;

  @ManyToOne(() => Employee)
  @JoinColumn({ name: 'employeeId' })
  employee: Employee;

  @Column()
  documentType: string;

  @Column()
  fileName: string;

  @Column()
  filePath: string;

  @Column({ type: 'int', default: 0 })
  fileSize: number;

  @CreateDateColumn()
  createdAt: Date;
}
