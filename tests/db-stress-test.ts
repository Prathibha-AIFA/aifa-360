import { DataSource } from 'typeorm';
import { User, OperationalRole, FunctionalRole } from '../src/entities/entities';

/**
 * Database Stress Test
 * Tests database performance under various load conditions
 * Run with: ts-node tests/db-stress-test.ts
 */

async function stressTest() {
  console.log('🔧 Initializing database connection...\n');

  const dataSource = new DataSource({
    type: 'sqlite',
    database: 'roles.db',
    entities: [User, OperationalRole, FunctionalRole],
    synchronize: false,
  });

  await dataSource.initialize();

  const userRepo = dataSource.getRepository(User);
  const operationalRoleRepo = dataSource.getRepository(OperationalRole);
  const functionalRoleRepo = dataSource.getRepository(FunctionalRole);

  console.log('✅ Database connected\n');
  console.log('=' .repeat(60));
  console.log('DATABASE STRESS TEST');
  console.log('=' .repeat(60) + '\n');

  // Test 1: Simple Read Performance
  console.log('📖 Test 1: Simple Read Performance');
  console.log('-'.repeat(60));
  const iterations = 1000;
  const startRead = Date.now();

  for (let i = 0; i < iterations; i++) {
    await userRepo.find();
  }

  const readDuration = Date.now() - startRead;
  console.log(`Total time: ${readDuration}ms`);
  console.log(`Average per query: ${(readDuration / iterations).toFixed(2)}ms`);
  console.log(`Queries per second: ${(iterations / (readDuration / 1000)).toFixed(2)}`);
  console.log('');

  // Test 2: Read Multiple Tables
  console.log('📖 Test 2: Read Multiple Tables');
  console.log('-'.repeat(60));
  const multiTableIterations = 500;
  const startMultiTable = Date.now();

  for (let i = 0; i < multiTableIterations; i++) {
    await userRepo.find();
    await operationalRoleRepo.find();
  }

  const multiTableDuration = Date.now() - startMultiTable;
  console.log(`Total time: ${multiTableDuration}ms`);
  console.log(`Average per query: ${(multiTableDuration / (multiTableIterations * 2)).toFixed(2)}ms`);
  console.log(`Queries per second: ${((multiTableIterations * 2) / (multiTableDuration / 1000)).toFixed(2)}`);
  console.log('');

  // Test 3: Concurrent Reads
  console.log('📖 Test 3: Concurrent Read Performance');
  console.log('-'.repeat(60));
  const concurrentBatch = 100;
  const startConcurrent = Date.now();

  const promises = [];
  for (let i = 0; i < concurrentBatch; i++) {
    promises.push(userRepo.find());
    promises.push(operationalRoleRepo.find());
    promises.push(functionalRoleRepo.find());
  }

  await Promise.all(promises);

  const concurrentDuration = Date.now() - startConcurrent;
  const totalQueries = concurrentBatch * 3;
  console.log(`Total queries: ${totalQueries}`);
  console.log(`Total time: ${concurrentDuration}ms`);
  console.log(`Average per query: ${(concurrentDuration / totalQueries).toFixed(2)}ms`);
  console.log(`Queries per second: ${(totalQueries / (concurrentDuration / 1000)).toFixed(2)}`);
  console.log('');

  // Test 4: Write Performance
  console.log('✏️ Test 4: Write Performance');
  console.log('-'.repeat(60));
  const writeIterations = 100;
  const startWrite = Date.now();

  for (let i = 0; i < writeIterations; i++) {
    const role = operationalRoleRepo.create({
      name: `Stress Test Role ${i}`,
      permissionCodes: ['VIEW_REPORTS'],
      isActive: true,
    });
    await operationalRoleRepo.save(role);
  }

  const writeDuration = Date.now() - startWrite;
  console.log(`Total writes: ${writeIterations}`);
  console.log(`Total time: ${writeDuration}ms`);
  console.log(`Average per write: ${(writeDuration / writeIterations).toFixed(2)}ms`);
  console.log(`Writes per second: ${(writeIterations / (writeDuration / 1000)).toFixed(2)}`);
  console.log('');

  // Test 5: Mixed Operations
  console.log('🔀 Test 5: Mixed Operations (Read/Write)');
  console.log('-'.repeat(60));
  const mixedIterations = 200;
  const startMixed = Date.now();

  for (let i = 0; i < mixedIterations; i++) {
    // Read operation
    await userRepo.find();

    // Write operation (every 5th iteration)
    if (i % 5 === 0) {
      const role = operationalRoleRepo.create({
        name: `Mixed Test Role ${i}`,
        permissionCodes: ['VIEW_REPORTS'],
        isActive: true,
      });
      await operationalRoleRepo.save(role);
    }

    // Update operation (every 10th iteration)
    if (i % 10 === 0) {
      const roles = await operationalRoleRepo.find({ take: 1 });
      if (roles.length > 0) {
        roles[0].name = `Updated Role at ${Date.now()}`;
        await operationalRoleRepo.save(roles[0]);
      }
    }
  }

  const mixedDuration = Date.now() - startMixed;
  console.log(`Total operations: ${mixedIterations}`);
  console.log(`Total time: ${mixedDuration}ms`);
  console.log(`Average per operation: ${(mixedDuration / mixedIterations).toFixed(2)}ms`);
  console.log(`Operations per second: ${(mixedIterations / (mixedDuration / 1000)).toFixed(2)}`);
  console.log('');

  // Cleanup test data
  console.log('🧹 Cleaning up test data...');
  await operationalRoleRepo
    .createQueryBuilder()
    .delete()
    .where("name LIKE 'Stress Test Role%' OR name LIKE 'Mixed Test Role%'")
    .execute();
  console.log('✅ Cleanup complete\n');

  // Summary
  console.log('=' .repeat(60));
  console.log('SUMMARY');
  console.log('=' .repeat(60));
  console.log('');
  console.log('Performance Ratings:');
  console.log('');

  const avgReadTime = readDuration / iterations;
  const readRating = avgReadTime < 10 ? '✅ Excellent' : avgReadTime < 50 ? '⚠️ Good' : '❌ Poor';
  console.log(`Simple Read: ${avgReadTime.toFixed(2)}ms avg - ${readRating}`);

  const avgMultiTableTime = multiTableDuration / (multiTableIterations * 2);
  const multiTableRating = avgMultiTableTime < 20 ? '✅ Excellent' : avgMultiTableTime < 100 ? '⚠️ Good' : '❌ Poor';
  console.log(`Multi-Table Read: ${avgMultiTableTime.toFixed(2)}ms avg - ${multiTableRating}`);

  const avgWriteTime = writeDuration / writeIterations;
  const writeRating = avgWriteTime < 20 ? '✅ Excellent' : avgWriteTime < 100 ? '⚠️ Good' : '❌ Poor';
  console.log(`Write: ${avgWriteTime.toFixed(2)}ms avg - ${writeRating}`);

  const avgMixedTime = mixedDuration / mixedIterations;
  const mixedRating = avgMixedTime < 30 ? '✅ Excellent' : avgMixedTime < 150 ? '⚠️ Good' : '❌ Poor';
  console.log(`Mixed Operations: ${avgMixedTime.toFixed(2)}ms avg - ${mixedRating}`);

  console.log('');
  console.log('=' .repeat(60));

  await dataSource.destroy();
  console.log('\n✅ Database connection closed');
  console.log('🎉 Stress test complete!\n');
}

// Run the test
stressTest().catch((error) => {
  console.error('❌ Error during stress test:', error);
  process.exit(1);
});
