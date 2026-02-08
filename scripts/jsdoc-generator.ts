#!/usr/bin/env ts-node

/**
 * API Gateway JSDoc Contract Generator
 *
 * This script analyzes controllers and generates JSDoc comments
 * with contract verification information.
 *
 * Usage:
 *   ts-node scripts/jsdoc-generator.ts <controller-name>
 *   ts-node scripts/jsdoc-generator.ts --all
 *   ts-node scripts/jsdoc-generator.ts --report
 */

import * as fs from 'fs';
import * as path from 'path';

interface EndpointInfo {
  method: string;
  path: string;
  summary: string;
  swaggerRequest: string;
  swaggerResponse: string;
  functionInput: string;
  functionOutput: string;
  natsPattern: string;
  natsRequest: string;
  natsResponse: string;
  lineNumber: number;
}

interface ControllerAnalysis {
  controllerName: string;
  filePath: string;
  serviceFile: string;
  endpoints: EndpointInfo[];
  hasJsDoc: boolean;
  totalEndpoints: number;
  documentedEndpoints: number;
}

class JsDocGenerator {
  private srcDir: string;
  private controllers: Map<string, ControllerAnalysis> = new Map();

  constructor() {
    this.srcDir = path.join(__dirname, '../src');
  }

  /**
   * Find all controller files
   */
  findControllers(): string[] {
    const controllers: string[] = [];

    const walk = (dir: string) => {
      const files = fs.readdirSync(dir);

      for (const file of files) {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);

        if (stat.isDirectory()) {
          walk(filePath);
        } else if (file.endsWith('.controller.ts')) {
          controllers.push(filePath);
        }
      }
    };

    walk(this.srcDir);
    return controllers.sort();
  }

  /**
   * Analyze a controller file
   */
  analyzeController(filePath: string): ControllerAnalysis {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n');
    const controllerName = path.basename(filePath, '.controller.ts');
    const serviceFile = filePath.replace('.controller.ts', '.service.ts');

    // Find endpoints
    const endpoints: EndpointInfo[] = [];
    const httpMethods = ['Get', 'Post', 'Put', 'Patch', 'Delete'];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Check for HTTP method decorator
      for (const method of httpMethods) {
        const regex = new RegExp(`@${method}\\((['"]?)([^'"]*)\\1\\)`);
        const match = line.match(regex);

        if (match) {
          const endpoint = this.extractEndpointInfo(lines, i, method, match[2] || '');
          if (endpoint) {
            endpoints.push(endpoint);
          }
        }
      }
    }

    // Check for existing JSDoc
    const hasJsDoc = content.includes('@endpoint');
    const documentedEndpoints = (content.match(/@endpoint/g) || []).length;

    return {
      controllerName,
      filePath,
      serviceFile: fs.existsSync(serviceFile) ? serviceFile : '',
      endpoints,
      hasJsDoc,
      totalEndpoints: endpoints.length,
      documentedEndpoints,
    };
  }

  /**
   * Extract detailed endpoint information
   */
  private extractEndpointInfo(
    lines: string[],
    startLine: number,
    method: string,
    routePath: string
  ): EndpointInfo | null {
    let summary = '';
    let swaggerRequest = 'none';
    let swaggerResponse = 'none';
    let functionName = '';

    // Look backwards for decorators
    for (let i = startLine - 1; i >= Math.max(0, startLine - 20); i--) {
      const line = lines[i].trim();

      // Extract @ApiOperation summary
      if (line.includes('@ApiOperation')) {
        const summaryMatch = line.match(/summary:\s*['"]([^'"]+)['"]/);
        if (summaryMatch) {
          summary = summaryMatch[1];
        }
      }

      // Extract @ApiBody
      if (line.includes('@ApiBody')) {
        const typeMatch = line.match(/type:\s*(\w+)/);
        if (typeMatch) {
          swaggerRequest = typeMatch[1];
        }
      }

      // Extract @ApiResponse
      if (line.includes('@ApiResponse')) {
        const typeMatch = line.match(/type:\s*(\[?\w+\]?)/);
        if (typeMatch) {
          swaggerResponse = typeMatch[1];
        }
      }
    }

    // Look forward for function definition
    for (let i = startLine; i < Math.min(lines.length, startLine + 5); i++) {
      const line = lines[i].trim();

      if (line.startsWith('async ') || line.includes('(') && line.includes(')')) {
        functionName = this.extractFunctionSignature(line);
        break;
      }
    }

    return {
      method: method.toUpperCase(),
      path: routePath,
      summary,
      swaggerRequest,
      swaggerResponse,
      functionInput: '',
      functionOutput: '',
      natsPattern: '',
      natsRequest: '',
      natsResponse: '',
      lineNumber: startLine,
    };
  }

  /**
   * Extract function signature
   */
  private extractFunctionSignature(line: string): string {
    const match = line.match(/(?:async\s+)?(\w+)\s*\(/);
    return match ? match[1] : '';
  }

  /**
   * Extract NATS patterns from service file
   */
  extractNatsPatterns(serviceFile: string): Map<string, string> {
    const patterns = new Map<string, string>();

    if (!fs.existsSync(serviceFile)) {
      return patterns;
    }

    const content = fs.readFileSync(serviceFile, 'utf-8');
    const lines = content.split('\n');

    for (const line of lines) {
      // Match .send<...>('pattern', ...)
      const match = line.match(/\.send<[^>]+>\(['"]([^'"]+)['"]/);
      if (match) {
        const pattern = match[1];
        patterns.set(pattern, pattern);
      }
    }

    return patterns;
  }

  /**
   * Generate JSDoc comment for an endpoint
   */
  generateJsDoc(endpoint: EndpointInfo, basePath: string = ''): string {
    const fullPath = basePath + (endpoint.path ? `/${endpoint.path}` : '');

    return `  /**
   * @endpoint ${endpoint.method} ${fullPath}
   * @summary ${endpoint.summary || 'No summary provided'}
   *
   * @swagger_request ${endpoint.swaggerRequest}
   * @swagger_response ${endpoint.swaggerResponse}
   *
   * @function_input TODO
   * @function_output TODO
   *
   * @nats_pattern ${endpoint.natsPattern || 'TODO'}
   * @nats_request ${endpoint.natsRequest || 'TODO'}
   * @nats_response ${endpoint.natsResponse || 'TODO'}
   *
   * @contract_match TODO
   * @mismatch_details TODO
   * @verified_date ${new Date().toISOString().split('T')[0]}
   */`;
  }

  /**
   * Generate progress report
   */
  generateReport(): string {
    let report = `# API Gateway Contract Verification Progress\n\n`;
    report += `**Generated:** ${new Date().toISOString()}\n\n`;

    const controllers = Array.from(this.controllers.values());
    const totalEndpoints = controllers.reduce((sum, c) => sum + c.totalEndpoints, 0);
    const documentedEndpoints = controllers.reduce((sum, c) => sum + c.documentedEndpoints, 0);

    report += `## Summary\n\n`;
    report += `- Total Controllers: ${controllers.length}\n`;
    report += `- Total Endpoints: ${totalEndpoints}\n`;
    report += `- Documented Endpoints: ${documentedEndpoints}\n`;
    report += `- Progress: ${((documentedEndpoints / totalEndpoints) * 100).toFixed(1)}%\n\n`;

    report += `## Controllers\n\n`;
    report += `| Controller | Endpoints | Documented | Progress | Service |\n`;
    report += `|------------|-----------|------------|----------|----------|\n`;

    for (const ctrl of controllers) {
      const progress = ctrl.totalEndpoints > 0
        ? ((ctrl.documentedEndpoints / ctrl.totalEndpoints) * 100).toFixed(0)
        : '0';
      const hasService = ctrl.serviceFile ? '✅' : '❌';
      const status = ctrl.documentedEndpoints === ctrl.totalEndpoints ? '✅' : '⏳';

      report += `| ${ctrl.controllerName} | ${ctrl.totalEndpoints} | ${ctrl.documentedEndpoints} | ${progress}% ${status} | ${hasService} |\n`;
    }

    return report;
  }

  /**
   * Main execution
   */
  async run(args: string[]): Promise<void> {
    const controllers = this.findControllers();

    console.log(`Found ${controllers.length} controllers\n`);

    // Analyze all controllers
    for (const ctrl of controllers) {
      const analysis = this.analyzeController(ctrl);
      this.controllers.set(analysis.controllerName, analysis);
    }

    if (args.includes('--report')) {
      // Generate report
      const report = this.generateReport();
      const reportPath = path.join(__dirname, '../CONTRACT_VERIFICATION_PROGRESS.md');
      fs.writeFileSync(reportPath, report);
      console.log(`✅ Report generated: ${reportPath}\n`);
      console.log(report);
    } else if (args.includes('--all')) {
      // List all controllers and their status
      console.log('Controllers Status:\n');
      for (const [name, analysis] of this.controllers) {
        const progress = analysis.totalEndpoints > 0
          ? ((analysis.documentedEndpoints / analysis.totalEndpoints) * 100).toFixed(0)
          : '0';
        const status = analysis.documentedEndpoints === analysis.totalEndpoints ? '✅' : '⏳';
        console.log(`${status} ${name}: ${analysis.documentedEndpoints}/${analysis.totalEndpoints} (${progress}%)`);
      }
    } else if (args.length > 0) {
      // Analyze specific controller
      const ctrlName = args[0];
      const analysis = this.controllers.get(ctrlName);

      if (!analysis) {
        console.error(`❌ Controller '${ctrlName}' not found`);
        return;
      }

      console.log(`Controller: ${analysis.controllerName}`);
      console.log(`File: ${analysis.filePath}`);
      console.log(`Service: ${analysis.serviceFile || 'Not found'}`);
      console.log(`Endpoints: ${analysis.totalEndpoints}`);
      console.log(`Documented: ${analysis.documentedEndpoints}\n`);

      if (analysis.serviceFile) {
        const patterns = this.extractNatsPatterns(analysis.serviceFile);
        console.log('NATS Patterns:');
        for (const pattern of patterns.keys()) {
          console.log(`  - ${pattern}`);
        }
        console.log('');
      }

      console.log('Endpoints:');
      for (const endpoint of analysis.endpoints) {
        console.log(`\n  ${endpoint.method} ${endpoint.path}`);
        console.log(`    Summary: ${endpoint.summary}`);
        console.log(`    Swagger Request: ${endpoint.swaggerRequest}`);
        console.log(`    Swagger Response: ${endpoint.swaggerResponse}`);
      }
    } else {
      console.log('Usage:');
      console.log('  ts-node scripts/jsdoc-generator.ts <controller-name>');
      console.log('  ts-node scripts/jsdoc-generator.ts --all');
      console.log('  ts-node scripts/jsdoc-generator.ts --report');
    }
  }
}

// Run if called directly
if (require.main === module) {
  const generator = new JsDocGenerator();
  const args = process.argv.slice(2);

  generator.run(args).catch(error => {
    console.error('Error:', error);
    process.exit(1);
  });
}

export default JsDocGenerator;
