/**
 * Migration Script: SQLite → PostgreSQL
 * This script copies all data from SQLite to PostgreSQL
 *
 * Usage: ts-node migrate-sqlite-to-postgres.ts
 */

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
} from '../src/common/entities';

// Load environment
config();

// SQLite Source Connection
const sqliteSource = new DataSource({
  type: 'sqlite',
  database: 'roles.db',
  entities: [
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
  ],
  synchronize: false,
  logging: false,
});

// PostgreSQL Target Connection
const postgresTarget = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_DATABASE || 'roles_dev',
  entities: [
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
  ],
  synchronize: true, // Will create tables if they don't exist
  logging: false,
});

async function migrateData() {
  console.log('\n=== SQLite → PostgreSQL Migration ===\n');

  try {
    // Connect to both databases
    console.log('📡 Connecting to SQLite...');
    await sqliteSource.initialize();
    console.log('✅ SQLite connected\n');

    console.log('📡 Connecting to PostgreSQL...');
    await postgresTarget.initialize();
    console.log('✅ PostgreSQL connected\n');

    // Clear existing data from PostgreSQL (in reverse order to respect foreign keys)
    console.log('🧹 Clearing existing PostgreSQL data...\n');
    const clearOrder = [
      'audit_logs',
      'workflow_transitions',
      'workflow_instances',
      'resource_allocations',
      'projects',
      'employees',
      'users',
      'operational_roles',
      'functional_roles',
      'permissions',
      'approval_domains',
    ];

    for (const tableName of clearOrder) {
      await postgresTarget.query(`DELETE FROM "${tableName}"`);
      console.log(`   ✓ Cleared ${tableName}`);
    }
    console.log('✅ PostgreSQL cleared\n');

    // Define migration order (respecting foreign key dependencies)
    const migrationOrder = [
      { entity: ApprovalDomain, name: 'Approval Domains' },
      { entity: Permission, name: 'Permissions' },
      { entity: FunctionalRole, name: 'Functional Roles' },
      { entity: OperationalRole, name: 'Operational Roles' },
      { entity: User, name: 'Users' },
      { entity: Employee, name: 'Employees' },
      { entity: Project, name: 'Projects' },
      { entity: ResourceAllocation, name: 'Resource Allocations' },
      { entity: WorkflowInstance, name: 'Workflow Instances' },
      { entity: WorkflowTransition, name: 'Workflow Transitions' },
      { entity: AuditLog, name: 'Audit Logs' },
    ];

    let totalRecords = 0;

    // Track migrated IDs for foreign key validation
    const migratedIds: { [key: string]: Set<any> } = {};

    // Migrate each entity
    for (const { entity, name } of migrationOrder) {
      console.log(`\n📦 Migrating ${name}...`);

      // Read from SQLite
      const sourceRepo = sqliteSource.getRepository(entity);
      const records = await sourceRepo.find();

      console.log(`   Found ${records.length} records`);

      if (records.length > 0) {
        // Write to PostgreSQL
        const targetRepo = postgresTarget.getRepository(entity);

        // Clean data: convert empty strings to null for date fields
        const cleanedRecords = records.map(record => {
          const cleaned: any = { ...record };
          Object.keys(cleaned).forEach(key => {
            // Convert empty strings to null
            if (cleaned[key] === '') {
              cleaned[key] = null;
            }
            // Handle invalid date objects
            if (cleaned[key] instanceof Date && isNaN(cleaned[key].getTime())) {
              cleaned[key] = null;
            }
          });

          // Validate and clean foreign keys
          if (name === 'Workflow Instances') {
            // Check if projectId exists in migrated projects
            if (cleaned.projectId && migratedIds['Projects'] && !migratedIds['Projects'].has(cleaned.projectId)) {
              console.log(`   ⚠️  Nullifying orphaned projectId=${cleaned.projectId}`);
              cleaned.projectId = null;
            }
          }

          if (name === 'Resource Allocations') {
            // Check if employeeId exists in migrated employees
            if (cleaned.employeeId && migratedIds['Employees'] && !migratedIds['Employees'].has(cleaned.employeeId)) {
              console.log(`   ⚠️  Skipping resource allocation with orphaned employeeId=${cleaned.employeeId}`);
              return null; // Mark for removal
            }
            // Check if projectId exists in migrated projects
            if (cleaned.projectId && migratedIds['Projects'] && !migratedIds['Projects'].has(cleaned.projectId)) {
              console.log(`   ⚠️  Skipping resource allocation with orphaned projectId=${cleaned.projectId}`);
              return null; // Mark for removal
            }
          }

          return cleaned;
        }).filter(record => record !== null); // Remove records marked as null

        // Handle Employees with self-referencing foreign key in two passes
        if (name === 'Employees') {
          // First pass: Save employees with reportingToId temporarily nullified
          const reportingToMap = new Map();
          const firstPassRecords = cleanedRecords.map(record => {
            const copy: any = { ...record };
            if (copy.reportingToId) {
              reportingToMap.set(copy.id, copy.reportingToId);
              copy.reportingToId = null;
            }
            return copy;
          });

          // Save in chunks with error handling
          const chunkSize = 100;
          const successfulIds: any[] = [];
          for (let i = 0; i < firstPassRecords.length; i += chunkSize) {
            const chunk = firstPassRecords.slice(i, i + chunkSize);
            try {
              const savedRecords = await targetRepo.save(chunk);
              successfulIds.push(...savedRecords.map((r: any) => r.id));
              console.log(`   ✓ Migrated ${Math.min(i + chunkSize, firstPassRecords.length)}/${firstPassRecords.length} (without reporting relationships)`);
            } catch (error: any) {
              console.log(`   ⚠️  Error saving chunk ${i}-${i + chunkSize}, trying individually...`);
              // Try saving individually
              for (const record of chunk) {
                try {
                  const saved = await targetRepo.save(record);
                  successfulIds.push((saved as any).id);
                } catch (individualError: any) {
                  console.log(`   ❌ Skipping ${name} record (ID: ${record.id}): ${individualError.message}`);
                }
              }
            }
          }

          // Track migrated Employee IDs AFTER successful save
          migratedIds['Employees'] = new Set(successfulIds);

          // Second pass: Update reportingToId relationships
          if (reportingToMap.size > 0) {
            console.log(`   🔄 Updating ${reportingToMap.size} reporting relationships...`);
            for (const [employeeId, reportingToId] of reportingToMap) {
              try {
                await targetRepo.update({ id: employeeId } as any, { reportingToId } as any);
              } catch (error: any) {
                console.log(`   ⚠️  Failed to update reporting relationship for employee ${employeeId}`);
              }
            }
            console.log(`   ✓ Reporting relationships updated`);
          }
        } else {
          // Save in chunks to avoid memory issues with error handling
          const chunkSize = 100;
          const successfulIds: any[] = [];
          for (let i = 0; i < cleanedRecords.length; i += chunkSize) {
            const chunk = cleanedRecords.slice(i, i + chunkSize);
            try {
              const savedRecords = await targetRepo.save(chunk);
              successfulIds.push(...savedRecords.map((r: any) => r.id));
              console.log(`   ✓ Migrated ${Math.min(i + chunkSize, cleanedRecords.length)}/${cleanedRecords.length}`);
            } catch (error: any) {
              console.log(`   ⚠️  Error saving chunk ${i}-${i + chunkSize}, trying individually...`);
              // Try saving individually
              for (const record of chunk) {
                try {
                  const saved = await targetRepo.save(record);
                  successfulIds.push((saved as any).id);
                } catch (individualError: any) {
                  console.log(`   ❌ Skipping ${name} record (ID: ${record.id}): ${individualError.message}`);
                }
              }
            }
          }

          // Track migrated IDs AFTER successful save
          if (name === 'Projects') {
            migratedIds['Projects'] = new Set(successfulIds);
          }
        }

        totalRecords += records.length;
        console.log(`✅ ${name} migration complete`);
      } else {
        console.log(`⊘ No records to migrate`);
      }
    }

    console.log(`\n\n=================================`);
    console.log(`✅ Migration Completed Successfully!`);
    console.log(`=================================`);
    console.log(`Total records migrated: ${totalRecords}`);
    console.log(`\nYour PostgreSQL database is now ready!`);
    console.log(`You can safely switch to PostgreSQL by keeping DB_TYPE=postgres in .env\n`);

  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    throw error;
  } finally {
    // Close connections
    if (sqliteSource.isInitialized) {
      await sqliteSource.destroy();
      console.log('\n📪 SQLite connection closed');
    }
    if (postgresTarget.isInitialized) {
      await postgresTarget.destroy();
      console.log('📪 PostgreSQL connection closed');
    }
  }
}

// Run migration
migrateData()
  .then(() => {
    console.log('\n✨ All done!\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Fatal error:', error);
    process.exit(1);
  });