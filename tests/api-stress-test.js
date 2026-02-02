/**
 * Simple API Stress Test (No external dependencies)
 * Tests API endpoints with various load levels
 *
 * Run with: node tests/api-stress-test.js
 *
 * Make sure the application is running first:
 *   npm run dev:backend
 */

const http = require('http');

const API_HOST = 'localhost';
const API_PORT = 3000;

// Test configuration
const TESTS = [
  {
    name: 'Light Load - Get Users',
    endpoint: '/api/roles/users',
    method: 'GET',
    concurrent: 10,
    requests: 100,
  },
  {
    name: 'Medium Load - Get Domains',
    endpoint: '/api/roles/domains',
    method: 'GET',
    concurrent: 25,
    requests: 250,
  },
  {
    name: 'Heavy Load - Get All Roles',
    endpoint: '/api/roles/operational',
    method: 'GET',
    concurrent: 50,
    requests: 500,
  },
  {
    name: 'Spike Test - Get Permissions',
    endpoint: '/api/roles/permissions',
    method: 'GET',
    concurrent: 100,
    requests: 1000,
  },
];

// Make a single HTTP request
function makeRequest(endpoint, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();

    const options = {
      hostname: API_HOST,
      port: API_PORT,
      path: endpoint,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let body = '';

      res.on('data', (chunk) => {
        body += chunk;
      });

      res.on('end', () => {
        const duration = Date.now() - startTime;
        resolve({
          statusCode: res.statusCode,
          duration,
          success: res.statusCode >= 200 && res.statusCode < 300,
        });
      });
    });

    req.on('error', (error) => {
      const duration = Date.now() - startTime;
      resolve({
        statusCode: 0,
        duration,
        success: false,
        error: error.message,
      });
    });

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

// Run a batch of concurrent requests
async function runBatch(endpoint, method, batchSize) {
  const promises = [];
  for (let i = 0; i < batchSize; i++) {
    promises.push(makeRequest(endpoint, method));
  }
  return Promise.all(promises);
}

// Calculate statistics
function calculateStats(results) {
  const durations = results.map(r => r.duration).sort((a, b) => a - b);
  const successCount = results.filter(r => r.success).length;
  const errorCount = results.length - successCount;

  const sum = durations.reduce((acc, val) => acc + val, 0);
  const mean = sum / durations.length;

  const p50Index = Math.floor(durations.length * 0.5);
  const p95Index = Math.floor(durations.length * 0.95);
  const p99Index = Math.floor(durations.length * 0.99);

  return {
    total: results.length,
    success: successCount,
    errors: errorCount,
    errorRate: ((errorCount / results.length) * 100).toFixed(2),
    min: durations[0],
    max: durations[durations.length - 1],
    mean: mean.toFixed(2),
    median: durations[p50Index],
    p95: durations[p95Index],
    p99: durations[p99Index],
  };
}

// Run a complete test
async function runTest(test) {
  console.log('\n' + '='.repeat(70));
  console.log(`TEST: ${test.name}`);
  console.log('='.repeat(70));
  console.log(`Endpoint: ${test.method} ${test.endpoint}`);
  console.log(`Total Requests: ${test.requests}`);
  console.log(`Concurrent Users: ${test.concurrent}`);
  console.log('');

  const startTime = Date.now();
  const allResults = [];

  // Calculate number of batches
  const batches = Math.ceil(test.requests / test.concurrent);

  console.log('Running batches...');
  for (let i = 0; i < batches; i++) {
    const batchSize = Math.min(test.concurrent, test.requests - (i * test.concurrent));
    const results = await runBatch(test.endpoint, test.method, batchSize);
    allResults.push(...results);

    // Progress indicator
    const progress = ((i + 1) / batches * 100).toFixed(0);
    process.stdout.write(`\rProgress: ${progress}% [${i + 1}/${batches} batches]`);
  }

  const totalDuration = Date.now() - startTime;
  console.log('\n');

  // Calculate stats
  const stats = calculateStats(allResults);
  const throughput = (stats.total / (totalDuration / 1000)).toFixed(2);

  // Display results
  console.log('RESULTS:');
  console.log('-'.repeat(70));
  console.log(`Total Requests:     ${stats.total}`);
  console.log(`Successful:         ${stats.success} (${(100 - parseFloat(stats.errorRate)).toFixed(2)}%)`);
  console.log(`Failed:             ${stats.errors} (${stats.errorRate}%)`);
  console.log(`Total Duration:     ${totalDuration}ms`);
  console.log(`Throughput:         ${throughput} req/sec`);
  console.log('');
  console.log('Response Times:');
  console.log(`  Min:              ${stats.min}ms`);
  console.log(`  Max:              ${stats.max}ms`);
  console.log(`  Mean:             ${stats.mean}ms`);
  console.log(`  Median (p50):     ${stats.median}ms`);
  console.log(`  95th percentile:  ${stats.p95}ms`);
  console.log(`  99th percentile:  ${stats.p99}ms`);
  console.log('');

  // Performance rating
  const rating = getRating(parseFloat(stats.mean), parseFloat(stats.errorRate));
  console.log(`Performance Rating: ${rating}`);

  return {
    test: test.name,
    stats,
    throughput,
    totalDuration,
    rating,
  };
}

// Get performance rating
function getRating(meanTime, errorRate) {
  if (errorRate > 1) return '❌ POOR - High error rate';
  if (meanTime > 200) return '⚠️  FAIR - Slow response time';
  if (meanTime > 100) return '✅ GOOD';
  return '🌟 EXCELLENT';
}

// Main test runner
async function main() {
  console.log('\n');
  console.log('╔════════════════════════════════════════════════════════════════════╗');
  console.log('║                    API STRESS TEST SUITE                           ║');
  console.log('╚════════════════════════════════════════════════════════════════════╝');
  console.log('');
  console.log(`Target: http://${API_HOST}:${API_PORT}`);
  console.log('');

  // Check if server is running
  console.log('Checking server availability...');
  try {
    await makeRequest('/api/roles/users');
    console.log('✅ Server is reachable\n');
  } catch (error) {
    console.error('❌ Server is not reachable. Make sure the application is running.');
    console.error('   Run: npm run dev:backend\n');
    process.exit(1);
  }

  // Run all tests
  const results = [];
  for (const test of TESTS) {
    const result = await runTest(test);
    results.push(result);

    // Small delay between tests
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  // Summary
  console.log('\n');
  console.log('╔════════════════════════════════════════════════════════════════════╗');
  console.log('║                        TEST SUMMARY                                ║');
  console.log('╚════════════════════════════════════════════════════════════════════╝');
  console.log('');

  results.forEach((result, index) => {
    console.log(`${index + 1}. ${result.test}`);
    console.log(`   Throughput: ${result.throughput} req/sec`);
    console.log(`   Mean Response: ${result.stats.mean}ms`);
    console.log(`   Error Rate: ${result.stats.errorRate}%`);
    console.log(`   Rating: ${result.rating}`);
    console.log('');
  });

  // Overall assessment
  const avgErrorRate = results.reduce((sum, r) => sum + parseFloat(r.stats.errorRate), 0) / results.length;
  const avgMeanTime = results.reduce((sum, r) => sum + parseFloat(r.stats.mean), 0) / results.length;

  console.log('OVERALL ASSESSMENT:');
  console.log('-'.repeat(70));
  console.log(`Average Error Rate:     ${avgErrorRate.toFixed(2)}%`);
  console.log(`Average Response Time:  ${avgMeanTime.toFixed(2)}ms`);
  console.log('');

  if (avgErrorRate > 1) {
    console.log('⚠️  WARNING: High error rate detected. Check server logs.');
  } else if (avgMeanTime > 200) {
    console.log('⚠️  WARNING: Slow response times. Consider optimization.');
  } else if (avgMeanTime > 100) {
    console.log('✅ Application performing well under load.');
  } else {
    console.log('🌟 Excellent performance! Application handles load very well.');
  }

  console.log('');
  console.log('╔════════════════════════════════════════════════════════════════════╗');
  console.log('║                    STRESS TEST COMPLETE                            ║');
  console.log('╚════════════════════════════════════════════════════════════════════╝');
  console.log('');
}

// Run the test suite
main().catch((error) => {
  console.error('\n❌ Error running stress tests:', error.message);
  process.exit(1);
});
