export type Farmer = { id: string; name: string; phone: string; district: string; fields: number; acres: number; status: "Active" | "Pending" };
export type Field = { id: string; name: string; farmer: string; crop: string; acres: number; district: string; health: number; risk: "Low" | "Moderate" | "High"; yield: number; stage: string; lat: number; lng: number };
export type Inspection = { id: string; field: string; farmer: string; crop: string; date: string; stage: string; health: number; yield: number; status: string };
