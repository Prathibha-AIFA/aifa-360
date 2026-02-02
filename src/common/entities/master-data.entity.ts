import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';

@Entity('master_data_categories')
export class MasterDataCategory {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 50 })
  code: string;

  @Column({ length: 100 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ default: true })
  isActive: boolean;

  @OneToMany(() => MasterDataValue, (value) => value.category)
  values: MasterDataValue[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('master_data_values')
@Unique(['categoryCode', 'code'])
export class MasterDataValue {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 50 })
  categoryCode: string;

  @Column({ length: 50 })
  code: string;

  @Column({ length: 200 })
  value: string;

  @Column({ type: 'int', default: 0 })
  displayOrder: number;

  @Column({ type: 'text', nullable: true })
  metadata: string;

  @Column({ default: true })
  isActive: boolean;

  @ManyToOne(() => MasterDataCategory, (category) => category.values)
  @JoinColumn({ name: 'categoryCode', referencedColumnName: 'code' })
  category: MasterDataCategory;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}