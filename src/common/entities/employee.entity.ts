import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

@Entity('employees')
export class Employee {
  @PrimaryGeneratedColumn()
  id: number;

  // Employee Identification
  @Column({ unique: true })
  employeeId: string;

  // Personal Details
  @Column()
  firstName: string;

  @Column({ nullable: true })
  lastName: string;

  @Column({ type: 'date' })
  dateOfBirth: Date;

  @Column()
  gender: string;

  @Column()
  contactNumber: string;

  @Column({ type: 'text' })
  presentAddress: string;

  @Column({ type: 'text' })
  permanentAddress: string;

  @Column()
  personalEmail: string;

  @Column()
  education: string;

  @Column()
  bloodGroup: string;

  @Column({ nullable: true })
  photoPath: string;

  // Professional Details
  @Column({ type: 'text' })
  coreSkills: string;

  @Column()
  primaryTechnology: string;

  @Column({ type: 'int' })
  experienceYears: number;

  @Column({ type: 'int' })
  experienceMonths: number;

  // Employment Details
  @Column({ type: 'date' })
  dateOfJoining: Date;

  @Column()
  designation: string;

  @Column()
  department: string;

  @Column({ unique: true })
  companyEmail: string;

  @Column({ nullable: true })
  reportingToId: number;

  @ManyToOne(() => Employee, { nullable: true })
  @JoinColumn({ name: 'reportingToId' })
  reportingTo: Employee;

  @Column({ nullable: true })
  throughOtherPartner: string;

  @Column()
  employeeLocation: string;

  @Column({ nullable: true })
  resumePath: string;

  @Column({ default: false })
  isOffshore: boolean;

  @Column()
  region: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
