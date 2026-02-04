import { Serializer } from '@nestjs/microservices';
import * as protobuf from 'protobufjs';

/**
 * Protobuf Serializer for NATS transport
 * Handles serialization/deserialization of protobuf messages
 */
export class ProtobufSerializer implements Serializer {
  serialize(value: any): Buffer {
    // If value is already a protobuf message, serialize it
    if (value && typeof value.constructor.encode === 'function') {
      return Buffer.from(value.constructor.encode(value).finish());
    }
    // Otherwise, return JSON (fallback)
    return Buffer.from(JSON.stringify(value));
  }

  deserialize(value: Buffer | null): any {
    if (!value) return null;
    try {
      // Try to parse as JSON first
      return JSON.parse(value.toString());
    } catch {
      // If JSON fails, return raw buffer
      return value;
    }
  }
}
