import type { Farmer, Field, Inspection } from "./types";

export const farmers: Farmer[] = [
  { id: "FMR-1001", name: "Ramesh Gowda", phone: "+91 98765 43210", district: "Mandya", fields: 2, acres: 12, status: "Active" },
  { id: "FMR-1002", name: "Lakshmi Devi", phone: "+91 98450 12345", district: "Mysuru", fields: 3, acres: 18.5, status: "Active" },
  { id: "FMR-1003", name: "Shankarappa", phone: "+91 99001 22334", district: "Hassan", fields: 1, acres: 6, status: "Pending" },
  { id: "FMR-1004", name: "Ningamma", phone: "+91 98800 11223", district: "Tumakuru", fields: 2, acres: 9, status: "Active" }
];

export const fields: Field[] = [
  { id: "FLD-2001", name: "Green Valley North", farmer: "Ramesh Gowda", crop: "Rice", acres: 8, district: "Mandya", health: 91, risk: "Low", yield: 26.4, stage: "Flowering", lat: 12.52, lng: 76.89 },
  { id: "FLD-2002", name: "Riverbank Plot", farmer: "Ramesh Gowda", crop: "Sugarcane", acres: 4, district: "Mandya", health: 68, risk: "Moderate", yield: 31.2, stage: "Vegetative", lat: 12.55, lng: 76.91 },
  { id: "FLD-2003", name: "Lakshmi Farm A", farmer: "Lakshmi Devi", crop: "Maize", acres: 10, district: "Mysuru", health: 84, risk: "Low", yield: 22.8, stage: "Maturity", lat: 12.30, lng: 76.64 },
  { id: "FLD-2004", name: "East Ridge", farmer: "Shankarappa", crop: "Wheat", acres: 6, district: "Hassan", health: 43, risk: "High", yield: 15.1, stage: "Vegetative", lat: 13.01, lng: 76.10 },
  { id: "FLD-2005", name: "Mysuru Cotton Block", farmer: "Lakshmi Devi", crop: "Cotton", acres: 8.5, district: "Mysuru", health: 77, risk: "Moderate", yield: 12.6, stage: "Flowering", lat: 12.34, lng: 76.67 }
];

export const inspections: Inspection[] = [
  { id: "INS-5012", field: "Green Valley North", farmer: "Ramesh Gowda", crop: "Rice", date: "2026-11-24", stage: "Flowering", health: 91, yield: 26.4, status: "Completed" },
  { id: "INS-5011", field: "East Ridge", farmer: "Shankarappa", crop: "Wheat", date: "2026-11-23", stage: "Vegetative", health: 43, yield: 15.1, status: "Attention required" },
  { id: "INS-5010", field: "Lakshmi Farm A", farmer: "Lakshmi Devi", crop: "Maize", date: "2026-11-22", stage: "Maturity", health: 84, yield: 22.8, status: "Completed" },
  { id: "INS-5009", field: "Riverbank Plot", farmer: "Ramesh Gowda", crop: "Sugarcane", date: "2026-11-20", stage: "Vegetative", health: 68, yield: 31.2, status: "Review" }
];

export const production = [
  { month: "Jun", rice: 310, maize: 180, wheat: 120 },
  { month: "Jul", rice: 340, maize: 195, wheat: 135 },
  { month: "Aug", rice: 365, maize: 210, wheat: 145 },
  { month: "Sep", rice: 390, maize: 230, wheat: 155 },
  { month: "Oct", rice: 420, maize: 245, wheat: 170 },
  { month: "Nov", rice: 455, maize: 260, wheat: 185 }
];