import { Entity, PrimaryGeneratedColumn, Column, ManyToMany, JoinTable, ManyToOne, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('approval_domains')
export class ApprovalDomain {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  code: string;

  @Column()
  name: string;

  @Column({ default: true })
  isActive: boolean;
}

@Entity('permissions')
export class Permission {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  code: string;

  @Column()
  name: string;

  @Column()
  domainCode: string;

  @Column({ default: false })
  isApproval: boolean;

  @Column({ default: true })
  isActive: boolean;
}

@Entity('functional_roles')
export class FunctionalRole {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  code: string;

  @Column()
  name: string;

  @Column('simple-array')
  domainCodes: string[];

  @Column({ default: true })
  isActive: boolean;
}

@Entity('operational_roles')
export class OperationalRole {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column('simple-array')
  permissionCodes: string[];

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ unique: true })
  email: string;

  @Column({ unique: true, nullable: true })
  azureAdOid: string;

  @Column({ nullable: true })
  employeeId: number;

  @Column({ nullable: true })
  functionalRoleCode: string;

  @Column('simple-array', { nullable: true })
  operationalRoleIds: number[];

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
