#!/usr/bin/env node

/**
 * OpenAPI Validation Script
 * Validates consistency between openapi.json and actual controller implementations
 */

const fs = require('fs');
const path = require('path');
const { glob } = require('glob');

console.log('🔍 Starting OpenAPI Validation...\n');

// Read OpenAPI specification
const openApiPath = path.join(__dirname, '../openapi.json');
if (!fs.existsSync(openApiPath)) {
  console.error('❌ openapi.json not found at:', openApiPath);
  process.exit(1);
}

const openApiSpec = JSON.parse(fs.readFileSync(openApiPath, 'utf8'));
const openApiPaths = Object.keys(openApiSpec.paths || {});

console.log(`📋 OpenAPI Specification loaded:`);
console.log(`   - Total documented paths: ${openApiPaths.length}`);
console.log(`   - Total documented operations: ${countOperations(openApiSpec.paths)}`);
console.log('');

// Find all controller files
const controllerPattern = path.join(__dirname, '../src/**/*.controller.ts');
const controllerFiles = glob.sync(controllerPattern);

console.log(`🎯 Found ${controllerFiles.length} controller files:`);
controllerFiles.forEach(file => {
  console.log(`   - ${path.relative(__dirname, file)}`);
});
console.log('');

// Extract endpoints from controllers
const actualEndpoints = [];
const missingEndpoints = [];
const extraEndpoints = [];

console.log('🔄 Analyzing controller implementations...\n');

controllerFiles.forEach(controllerFile => {
  const content = fs.readFileSync(controllerFile, 'utf8');
  const controllerName = path.basename(controllerFile, '.controller.ts');
  
  // Extract controller base path
  const controllerMatch = content.match(/@Controller\(['"`]([^'"`]*)['"`]\)/);
  const basePath = controllerMatch ? controllerMatch[1] : '';
  
  // Extract HTTP method decorators
  const methodRegex = /@(Get|Post|Put|Delete|Patch)\((?:['"`]([^'"`]*)['"`])?\)/g;
  let match;
  
  const controllerEndpoints = [];
  while ((match = methodRegex.exec(content)) !== null) {
    const method = match[1].toLowerCase();
    const routePath = match[2] || '';
    const fullPath = basePath ? `/${basePath}${routePath ? '/' + routePath : ''}` : routePath;
    
    controllerEndpoints.push({
      method,
      path: fullPath.replace(/\/+/g, '/').replace(/\/$/, '') || '/',
      controller: controllerName,
      file: controllerFile
    });
  }
  
  actualEndpoints.push(...controllerEndpoints);
  
  console.log(`📁 ${controllerName}:`);
  console.log(`   - Base path: /${basePath}`);
  console.log(`   - Endpoints found: ${controllerEndpoints.length}`);
  
  if (controllerEndpoints.length > 0) {
    controllerEndpoints.slice(0, 3).forEach(endpoint => {
      console.log(`     • ${endpoint.method.toUpperCase()} ${endpoint.path}`);
    });
    if (controllerEndpoints.length > 3) {
      console.log(`     ... and ${controllerEndpoints.length - 3} more`);
    }
  }
  console.log('');
});

console.log(`📊 Analysis Summary:`);
console.log(`   - Total actual endpoints found: ${actualEndpoints.length}`);
console.log(`   - Total documented in OpenAPI: ${openApiPaths.length}`);
console.log('');

// Compare actual vs documented endpoints
console.log('🔍 Checking for missing endpoints in OpenAPI...\n');

actualEndpoints.forEach(endpoint => {
  const openApiPath = findMatchingOpenApiPath(endpoint.path, openApiPaths);
  if (!openApiPath) {
    missingEndpoints.push(endpoint);
  } else {
    // Check if method exists
    const pathSpec = openApiSpec.paths[openApiPath];
    if (!pathSpec[endpoint.method]) {
      missingEndpoints.push({
        ...endpoint,
        issue: `Method ${endpoint.method.toUpperCase()} not documented for path ${openApiPath}`
      });
    }
  }
});

console.log('🚫 Missing endpoints in OpenAPI:');
if (missingEndpoints.length === 0) {
  console.log('   ✅ All controller endpoints are documented!');
} else {
  const groupedMissing = groupByController(missingEndpoints);
  Object.keys(groupedMissing).forEach(controller => {
    console.log(`   📁 ${controller}:`);
    groupedMissing[controller].forEach(endpoint => {
      console.log(`     ❌ ${endpoint.method.toUpperCase()} ${endpoint.path}`);
      if (endpoint.issue) {
        console.log(`        Issue: ${endpoint.issue}`);
      }
    });
  });
}
console.log(`   Total missing: ${missingEndpoints.length}\n`);

// Check for extra endpoints in OpenAPI that don't exist in controllers
console.log('🔍 Checking for extra endpoints in OpenAPI...\n');

openApiPaths.forEach(apiPath => {
  const pathMethods = Object.keys(openApiSpec.paths[apiPath]);
  pathMethods.forEach(method => {
    if (['get', 'post', 'put', 'delete', 'patch'].includes(method)) {
      const found = actualEndpoints.some(endpoint => 
        pathMatches(endpoint.path, apiPath) && endpoint.method === method
      );
      
      if (!found) {
        extraEndpoints.push({
          method: method.toUpperCase(),
          path: apiPath,
          issue: 'Documented in OpenAPI but not found in controllers'
        });
      }
    }
  });
});

console.log('🔍 Extra endpoints in OpenAPI:');
if (extraEndpoints.length === 0) {
  console.log('   ✅ No orphaned documentation found!');
} else {
  extraEndpoints.forEach(endpoint => {
    console.log(`   ⚠️ ${endpoint.method} ${endpoint.path}`);
    console.log(`      Issue: ${endpoint.issue}`);
  });
}
console.log(`   Total extra: ${extraEndpoints.length}\n`);

// Generate final report
console.log('📋 VALIDATION REPORT SUMMARY:');
console.log('=' * 50);
console.log(`✅ Correctly documented endpoints: ${actualEndpoints.length - missingEndpoints.length}`);
console.log(`❌ Missing from OpenAPI: ${missingEndpoints.length}`);
console.log(`⚠️ Extra in OpenAPI: ${extraEndpoints.length}`);
console.log(`📊 Coverage percentage: ${Math.round(((actualEndpoints.length - missingEndpoints.length) / actualEndpoints.length) * 100)}%`);
console.log('');

if (missingEndpoints.length > 0 || extraEndpoints.length > 0) {
  console.log('🎯 RECOMMENDATIONS:');
  
  if (missingEndpoints.length > 0) {
    console.log(`1. Add ${missingEndpoints.length} missing endpoints to OpenAPI specification`);
    
    // Find most problematic controllers
    const controllerCounts = {};
    missingEndpoints.forEach(endpoint => {
      controllerCounts[endpoint.controller] = (controllerCounts[endpoint.controller] || 0) + 1;
    });
    
    const sortedControllers = Object.entries(controllerCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3);
    
    console.log(`   Priority controllers to fix:`);
    sortedControllers.forEach(([controller, count]) => {
      console.log(`   - ${controller}: ${count} missing endpoints`);
    });
  }
  
  if (extraEndpoints.length > 0) {
    console.log(`2. Review and remove/fix ${extraEndpoints.length} orphaned OpenAPI entries`);
  }
  
  console.log('\n💡 Consider running this validation script in CI/CD to prevent drift');
}

console.log('\n🏁 Validation completed!');

// Helper functions
function countOperations(paths) {
  let count = 0;
  Object.values(paths).forEach(pathSpec => {
    count += Object.keys(pathSpec).filter(key => 
      ['get', 'post', 'put', 'delete', 'patch'].includes(key)
    ).length;
  });
  return count;
}

function findMatchingOpenApiPath(actualPath, openApiPaths) {
  // Direct match
  if (openApiPaths.includes(actualPath)) {
    return actualPath;
  }
  
  // Parameter matching (convert :id to {id})
  const parameterizedPath = actualPath.replace(/:(\w+)/g, '{$1}');
  if (openApiPaths.includes(parameterizedPath)) {
    return parameterizedPath;
  }
  
  // Fuzzy matching for similar paths
  return openApiPaths.find(apiPath => pathMatches(actualPath, apiPath));
}

function pathMatches(actualPath, apiPath) {
  // Convert parameter formats
  const normalizedActual = actualPath.replace(/:(\w+)/g, '{$1}');
  const normalizedApi = apiPath.replace(/\{(\w+)\}/g, ':$1');
  
  return normalizedActual === apiPath || actualPath === normalizedApi;
}

function groupByController(endpoints) {
  return endpoints.reduce((groups, endpoint) => {
    const controller = endpoint.controller;
    if (!groups[controller]) {
      groups[controller] = [];
    }
    groups[controller].push(endpoint);
    return groups;
  }, {});
}