import {Entity, Column, PrimaryGeneratedColumn, UpdateDateColumn, CreateDateColumn} from 'typeorm';

@Entity('cost_centres')
export class costCentre{

    @PrimaryGeneratedColumn()
    id:String;

    @Column({length: 50})
    code: string;

    @Column({length: 100})
    name: string;

    @Column({type: 'text', nullable:true})
    description? : string;

    @Column({type:'numeric', precision:15, scale:2, nullable:true})
    annualBudget: number;

     @Column({ length: 10, nullable: true })
  budgetCurrency?: string;

  @Column({ nullable: true })
  managerId?: number;

  @Column({ nullable: true })
  parentCostCentreId?: number;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: 0 })
  displayOrder: number;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;


}

