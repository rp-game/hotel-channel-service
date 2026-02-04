#!/bin/bash

# Generate TypeScript types from Protocol Buffer definitions
# This script uses ts-proto to generate type-safe TypeScript interfaces and encode/decode functions

set -e  # Exit on error

echo "🔄 Generating TypeScript types from protobuf files..."

# Configuration
PROTO_PATH="src/cms/proto"
OUTPUT_PATH="src/cms/generated"
PLUGIN_PATH="node_modules/.bin/protoc-gen-ts_proto"

# Check if protoc is installed
if ! command -v protoc &> /dev/null; then
    echo "❌ Error: protoc is not installed"
    echo "Please install protoc: https://grpc.io/docs/protoc-installation/"
    exit 1
fi

# Check if ts-proto plugin exists
if [ ! -f "$PLUGIN_PATH" ]; then
    echo "❌ Error: ts-proto plugin not found"
    echo "Please install ts-proto: npm install ts-proto"
    exit 1
fi

# Clean old generated files
echo "🧹 Cleaning old generated files..."
rm -rf "$OUTPUT_PATH/v1"

# Generate TypeScript files
echo "⚙️  Running protoc with ts-proto plugin..."
protoc \
  --plugin="$PLUGIN_PATH" \
  --ts_proto_out="$OUTPUT_PATH" \
  --ts_proto_opt=esModuleInterop=true,outputServices=false,useSnakeTypeName=false \
  --proto_path="$PROTO_PATH" \
  "$PROTO_PATH"/v1/cms/*.proto

echo "✅ TypeScript types generated successfully in $OUTPUT_PATH"

# List generated files
echo ""
echo "📁 Generated files:"
find "$OUTPUT_PATH" -name "*.ts" -type f | sort
