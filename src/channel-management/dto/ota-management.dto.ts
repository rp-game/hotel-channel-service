/**
 * OTA Management DTOs - Re-exported from contracts
 *
 * All OTA DTOs are now centralized in @hotel/contracts/channel
 * for use in both REST API and NATS messages.
 *
 * This file provides backward-compatible re-exports.
 */

export {
  OTAName,
  OTACredentialsDto,
  OTAAccountConfigurationDto,
  ConfigureOTAAccountDto,
  TestOTAConnectionDto,
  OTAConnectionTestDto,
} from '@hotel/contracts/channel';
