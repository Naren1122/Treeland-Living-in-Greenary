import type { components } from "@/types/api";

export type User = components["schemas"]["User"];
export type Address = components["schemas"]["Address"];
export type AddressInput = Omit<Address, "id" | "created_at" | "updated_at">;
