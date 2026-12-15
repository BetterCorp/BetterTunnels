import {
  type BSBServiceConstructor,
  type Observable,
  createConfigSchema,
  createEventSchemas
} from "@bsb/base";
import * as av from "anyvali";
import type { ConfigSchemaDescriptor } from "@betterportal/framework";
import { BPService, type BPServiceDefinition } from "@betterportal/plugin-bsb";
import { BetterPortalConfigSchema } from "./betterportal-config.js";
import { initializePrisma } from "../../prisma.js";

const PluginConfigSchema = av.object({
  host: av.string().minLength(1).default("0.0.0.0"),
  port: av.int().min(1).default(8083),
  database: av.object({
    connectionString: av.string().minLength(1).describe("PostgreSQL connection string")
  }).describe("Database configuration"),
  betterportal: BetterPortalConfigSchema
});

const Config = createConfigSchema(
  {
    name: "service-tunnels-admin",
    description: "BetterPortal public and management UI for BetterTunnels",
    image: "./betterportal-logo.png",
    tags: ["betterportal", "web", "management", "tunnels"]
  },
  PluginConfigSchema
);

const EventSchemas = createEventSchemas({
  emitEvents: {},
  onEvents: {},
  emitReturnableEvents: {},
  onReturnableEvents: {},
  emitBroadcast: {},
  onBroadcast: {}
});

const ConfigSchemas: ConfigSchemaDescriptor[] = [
  {
    id: "better-tunnels.tenant",
    title: "BetterTunnels",
    description: "Tenant-level BetterTunnels settings.",
    scope: "tenant",
    jsonSchema: {
      type: "object",
      properties: {
        mainAuthAppPublicUrl: { type: "string" },
        mainAuthAppId: { type: "string" }
      },
      required: ["mainAuthAppPublicUrl"]
    },
    groups: [
      {
        id: "cli-auth",
        title: "CLI authentication",
        description: "The BetterPortal app used for BetterTunnels CLI login.",
        order: 10
      }
    ],
    fields: [
      {
        key: "mainAuthAppPublicUrl",
        title: "Main auth app public URL",
        description: "Public BetterPortal app URL used to start CLI authentication.",
        scope: "tenant",
        visibility: "protected",
        ownership: "bp",
        sourceOfTruth: "bp",
        groupId: "cli-auth",
        order: 10,
        required: true,
        ui: {
          control: "url",
          placeholder: "https://my.betterportal.app"
        }
      },
      {
        key: "mainAuthAppId",
        title: "Main auth app id",
        description: "Optional BetterPortal app id to enforce on CLI verification.",
        scope: "tenant",
        visibility: "protected",
        ownership: "bp",
        sourceOfTruth: "bp",
        groupId: "cli-auth",
        order: 20,
        required: false,
        ui: {
          control: "text",
          placeholder: "app id"
        }
      }
    ]
  }
];

export interface BetterTunnelsServiceConfig {
  mainAuthAppPublicUrl: string;
  mainAuthAppId?: string;
}

export type ServiceConfig = BetterTunnelsServiceConfig;

export class Plugin extends BPService<InstanceType<typeof Config>, typeof EventSchemas> {
  static Config = Config;
  static EventSchemas = EventSchemas;

  constructor(cfg: BSBServiceConstructor<InstanceType<typeof Config>, typeof EventSchemas>) {
    super({ ...cfg, eventSchemas: EventSchemas });
  }

  async init(obs: Observable): Promise<void> {
    await initializePrisma(this.config.database.connectionString, obs);
    await super.init(obs);
  }

  protected definition(): BPServiceDefinition {
    return {
      manifest: {
        pluginId: "service.betterportal.tunnels",
        title: "BetterTunnels",
        description: "Public site and management surface for BetterTunnels.",
        category: "service",
        capabilities: [
          "tunnels.public-landing",
          "tunnels.management",
          "tunnels.observability",
          "tunnels.client-auth"
        ],
        configSchemas: ConfigSchemas
      }
    };
  }
}

export { Config, EventSchemas };
