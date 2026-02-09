// scripts/seed-runner.ts - Updated version
import 'reflect-metadata';
import { config } from 'dotenv';
import { DataSource } from 'typeorm';
import {
  ApprovalDomain,
  Permission,
  FunctionalRole,
  OperationalRole,
  User,
  Employee,
  Project,
  ResourceAllocation,
  WorkflowInstance,
  WorkflowTransition,
  AuditLog,
  MasterDataCategory,
  MasterDataValue,
  EmployeeSkill,
  EmployeeCertification,
  EmployeeDocument,
} from '../src/common/entities';
import { seedDatabase } from './seed';
import { seedSampleData } from './seed-sample-data';

// Load environment variables
config();

const dbType = (process.env.DB_TYPE || 'sqlite') as 'postgres' | 'sqlite';
const includeSampleData = process.argv.includes('--sample');

const AppDataSource = new DataSource({
  type: dbType as any,
  
  // PostgreSQL config
  ...(dbType === 'postgres' && {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5432'),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_DATABASE || 'roles_dev',
  }),
  
  // SQLite config
  ...(dbType === 'sqlite' && {
    database: process.env.DB_DATABASE || 'roles.db',
  }),
  
  entities: [
    ApprovalDomain,
    Permission,
    FunctionalRole,
    OperationalRole,
    User,
    Employee,
    EmployeeSkill,
    EmployeeCertification,
    EmployeeDocument,
    Project,
    ResourceAllocation,
    WorkflowInstance,
    WorkflowTransition,
    AuditLog,
    MasterDataCategory,
    MasterDataValue,
  ],
  synchronize: true,
  logging: process.env.DB_LOGGING === 'true',
});

async function runSeed() {
  try {
    console.log(`\n🔧 Using database: ${dbType.toUpperCase()}`);
    if (dbType === 'postgres') {
      console.log(`📍 Connecting to: ${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_DATABASE}`);
    }
    
    console.log('Initializing database connection...');
    await AppDataSource.initialize();
    console.log('✅ Database connected successfully!\n');

    console.log('Running database seed...');
    await seedDatabase(AppDataSource);

    // Optional: seed sample/demo data (users, employees, projects, allocations)
    // Usage: npx ts-node scripts/seed-runner.ts --sample
    if (includeSampleData) {
      console.log('\nSeeding sample data (--sample flag detected)...');
      await seedSampleData(AppDataSource);
    }

    console.log('\n✅ Seed completed successfully!');
    console.log(seedSampleData, 'Sample data seeded:', includeSampleData);
    await AppDataSource.destroy();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
    process.exit(1);
  }
}

runSeed();
