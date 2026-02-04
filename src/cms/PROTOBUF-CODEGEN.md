# CMS Protobuf TypeScript Code Generation

## Overview

The CMS module uses Protocol Buffers for communication with the CMS microservice via NATS. To ensure type safety and prevent field name errors, we generate TypeScript types and encode/decode functions from `.proto` files using [ts-proto](https://github.com/stephenh/ts-proto).

## Why Type-Safe Protobuf?

**Problem:** Manual protobuf encoding/decoding with `any` types led to field name errors:
```typescript
// ❌ Wrong - field name mismatch (organizerId vs organizer_id)
const request = { organizerId: 1009 };
RequestType.create(request);  // Creates {organizer_id: "0"} - WRONG!
```

**Solution:** Use ts-proto generated types:
```typescript
// ✅ Correct - TypeScript enforces field names at compile time
const request: CreateTagRequest = {
  organizerId: 1009,  // TypeScript interface uses camelCase
  slug: 'test',
  name: { en: 'Test' },
  status: 'active'
};
CreateTagRequest.encode(request);  // ts-proto handles snake_case conversion
```

## Architecture

### 1. Proto Files → TypeScript Types
- **Input:** `.proto` files in `src/cms/proto/v1/cms/`
- **Output:** TypeScript files in `src/cms/generated/v1/cms/`
- **Tool:** ts-proto

### 2. Field Name Convention
- **Proto files:** Use `snake_case` (protobuf standard)
  ```protobuf
  message CreateTagRequest {
    int64 organizer_id = 1;
    string slug = 2;
  }
  ```
- **TypeScript:** Use `camelCase` (TypeScript standard)
  ```typescript
  interface CreateTagRequest {
    organizerId: number;
    slug: string;
  }
  ```
- **Wire format:** Uses field numbers (not names), so conversion is handled automatically by ts-proto

### 3. Encode/Decode Pattern
```typescript
// Old approach (unsafe)
const RequestType = protoRoot.lookupType('CreateTagRequest');
const message = RequestType.create(data);  // ❌ No type safety
const buffer = RequestType.encode(message).finish();

// New approach (type-safe)
import { CreateTagRequest } from './generated/v1/cms/tag';
const writer = new BinaryWriter();
CreateTagRequest.encode(data, writer);  // ✅ TypeScript validates types
const buffer = writer.finish();
```

## Generating TypeScript Types

### Method 1: NPM Scripts (Recommended)

```bash
# Generate TypeScript types from all proto files
npm run proto:generate

# Clean old generated files
npm run proto:clean

# Clean and regenerate
npm run proto:rebuild
```

### Method 2: Shell Script

```bash
# Run the generation script directly
./scripts/generate-proto-types.sh
```

### Method 3: Manual Command

```bash
protoc \
  --plugin=node_modules/.bin/protoc-gen-ts_proto \
  --ts_proto_out=src/cms/generated \
  --ts_proto_opt=esModuleInterop=true,outputServices=false,useSnakeTypeName=false \
  --proto_path=src/cms/proto \
  src/cms/proto/v1/cms/*.proto
```

## When to Regenerate

Regenerate TypeScript types whenever:
1. ✅ Proto files are updated (new fields, messages, or services)
2. ✅ New proto files are added
3. ✅ Field types are changed
4. ✅ After pulling proto updates from CMS service repo

## ts-proto Options Explained

| Option | Value | Purpose |
|--------|-------|---------|
| `esModuleInterop` | `true` | Enable ES module compatibility |
| `outputServices` | `false` | Don't generate gRPC service definitions (we use NATS) |
| `useSnakeTypeName` | `false` | Use camelCase for TypeScript (standard convention) |

## Migration Status

### ✅ Migrated to Type-Safe (ts-proto)
- Tag operations (createTag, updateTag, listTags, getTag, deleteTag)

### 🔄 Pending Migration
- Article operations (still using old protobuf.js Type.create)
- Page operations
- Image operations
- Collection operations

## Example: Type-Safe Tag Creation

### Controller (cms.controller.ts)
```typescript
async createTag(@Body() dto: any) {
  const organizerId = await this.resolveHotelCode(hotelSlug);

  // Use camelCase - matches TypeScript interface
  const request: TagProto.CreateTagRequest = {
    organizerId,           // ✅ TypeScript enforces this
    slug: dto.slug,
    name: { en: dto.name },
    description: { en: dto.description },
    status: dto.status || 'active'
  };

  return this.cmsService.createTag(request);
}
```

### Service (cms-protobuf.service.ts)
```typescript
async createTag(data: TagProto.CreateTagRequest): Promise<TagProto.CreateTagResponse> {
  return this.sendProtobufTyped<TagProto.CreateTagRequest, TagProto.CreateTagResponse>(
    'content.tags.create.proto',
    TagProto.CreateTagRequest,  // Codec with encode method
    TagProto.CreateTagResponse, // Codec with decode method
    data
  );
}
```

## Benefits

1. **Type Safety:** Compiler catches field name errors
2. **Auto-completion:** IDE suggests correct field names
3. **Documentation:** Generated types serve as API documentation
4. **Consistency:** Same types across API Gateway and CMS service
5. **Maintainability:** Changes to proto files propagate to TypeScript automatically

## Troubleshooting

### Error: `protoc: command not found`
**Solution:** Install Protocol Buffer Compiler
```bash
# macOS
brew install protobuf

# Ubuntu/Debian
sudo apt-get install protobuf-compiler

# Or download from: https://github.com/protocolbuffers/protobuf/releases
```

### Error: `Cannot find module '@bufbuild/protobuf/wire'`
**Solution:** Install required dependency
```bash
npm install @bufbuild/protobuf
```

### Error: Field name mismatch
**Solution:** Use camelCase in TypeScript (matches generated interfaces)
```typescript
// ❌ Wrong - snake_case
{ organizer_id: 1009 }

// ✅ Correct - camelCase
{ organizerId: 1009 }
```

## References

- [ts-proto GitHub](https://github.com/stephenh/ts-proto)
- [Protocol Buffers](https://developers.google.com/protocol-buffers)
- [Protobuf Style Guide](https://developers.google.com/protocol-buffers/docs/style)
